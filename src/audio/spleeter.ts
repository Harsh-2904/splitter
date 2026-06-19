// Spleeter 2-stems inference pipeline (vocals / accompaniment).
// The ONNX models (csukuangfj/sherpa-onnx-spleeter-2stems) take a magnitude
// spectrogram and predict a per-source magnitude; the STFT/iSTFT and the
// Wiener-style ratio masking live here. Pure DSP — no DOM, no ORT — so it runs
// in the worker AND in a Node test harness. Ported from sherpa-onnx's
// scripts/spleeter/separate_onnx.py.
//
// STFT: n_fft=4096, hop=1024, Hann (periodic), center=False.
// Model keeps the lowest F_KEEP=1024 bins (Spleeter's ~11kHz band); higher bins
// are zeroed on reconstruction. Frames are grouped into splits of T=512.

export const SPLEETER_SR = 44100;
const N_FFT = 4096;
const HOP = 1024;
const F_KEEP = 1024;
const T = 512;

// Run one ONNX model. Receives x of shape [2, numSplits, T, F_KEEP] (channel-major,
// flat Float32Array) and must resolve y of the same shape.
export type RunSpleeterModel = (
  which: 'vocals' | 'accompaniment',
  x: Float32Array,
  numSplits: number,
) => Promise<Float32Array>;

export type SpleeterStem = { left: Float32Array; right: Float32Array };
export type SpleeterOutput = { vocals: SpleeterStem; accompaniment: SpleeterStem };

// ---- FFT (iterative radix-2 Cooley-Tukey, in place) ----
function fftInPlace(re: Float32Array, im: Float32Array, inverse: boolean): void {
  const n = re.length;
  // bit-reversal permutation
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (inverse ? 2 : -2) * Math.PI / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len >> 1; k++) {
        const a = i + k;
        const b = a + (len >> 1);
        const xr = re[b] * cr - im[b] * ci;
        const xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
}

function hann(n: number): Float32Array {
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  return w;
}
const WINDOW = hann(N_FFT);

type ChannelStft = { re: Float32Array; im: Float32Array; numFrames: number };

// STFT keeping only the lowest F_KEEP bins of re/im (higher bins are zeroed on
// reconstruction anyway). Returns flat [numFrames * F_KEEP] real/imag arrays.
function stftKeep(signal: Float32Array): ChannelStft {
  const L = signal.length;
  const numFrames = Math.max(1, Math.ceil((L - N_FFT) / HOP) + 1);
  const re = new Float32Array(numFrames * F_KEEP);
  const im = new Float32Array(numFrames * F_KEEP);
  const fr = new Float32Array(N_FFT);
  const fi = new Float32Array(N_FFT);
  for (let f = 0; f < numFrames; f++) {
    const start = f * HOP;
    for (let i = 0; i < N_FFT; i++) {
      const idx = start + i;
      fr[i] = idx < L ? signal[idx] * WINDOW[i] : 0;
      fi[i] = 0;
    }
    fftInPlace(fr, fi, false);
    const o = f * F_KEEP;
    for (let k = 0; k < F_KEEP; k++) {
      re[o + k] = fr[k];
      im[o + k] = fi[k];
    }
  }
  return { re, im, numFrames };
}

// Build the model input magnitude tensor [2, numSplits, T, F_KEEP].
function buildMagnitudeTensor(l: ChannelStft, r: ChannelStft, numSplits: number): Float32Array {
  const frames = numSplits * T;
  const perChan = frames * F_KEEP;
  const x = new Float32Array(2 * perChan);
  const chans = [l, r];
  for (let c = 0; c < 2; c++) {
    const ch = chans[c];
    const base = c * perChan;
    const valid = ch.numFrames;
    for (let f = 0; f < valid; f++) {
      const src = f * F_KEEP;
      const dst = base + f * F_KEEP;
      for (let k = 0; k < F_KEEP; k++) {
        const rev = ch.re[src + k];
        const imv = ch.im[src + k];
        x[dst + k] = Math.sqrt(rev * rev + imv * imv);
      }
    }
    // frames [valid, frames) stay zero (padding)
  }
  return x;
}

// Apply ratio mask to the original complex spectrum and inverse-STFT one channel.
function maskAndIstft(
  ch: ChannelStft,
  predSelf: Float32Array, // predicted magnitude for THIS source, this channel: [frames*F_KEEP]
  predOther: Float32Array,
  outLen: number,
): Float32Array {
  const numFrames = ch.numFrames;
  const out = new Float32Array(outLen);
  const winSum = new Float32Array(outLen);
  const fr = new Float32Array(N_FFT);
  const fi = new Float32Array(N_FFT);

  for (let f = 0; f < numFrames; f++) {
    const o = f * F_KEEP;
    fr.fill(0);
    fi.fill(0);
    for (let k = 0; k < F_KEEP; k++) {
      const s = predSelf[o + k];
      const ot = predOther[o + k];
      const s2 = s * s;
      const sum = s2 + ot * ot + 1e-10;
      const mask = (s2 + 0.5e-10) / sum;
      const reM = ch.re[o + k] * mask;
      const imM = ch.im[o + k] * mask;
      fr[k] = reM;
      fi[k] = imM;
      if (k > 0 && k < F_KEEP) {
        // hermitian mirror so the inverse FFT is real
        fr[N_FFT - k] = reM;
        fi[N_FFT - k] = -imM;
      }
    }
    fftInPlace(fr, fi, true);
    const start = f * HOP;
    for (let i = 0; i < N_FFT; i++) {
      const idx = start + i;
      if (idx >= outLen) break;
      const w = WINDOW[i];
      out[idx] += fr[i] * w;
      winSum[idx] += w * w;
    }
  }
  for (let i = 0; i < outLen; i++) {
    if (winSum[i] > 1e-8) out[i] /= winSum[i];
  }
  return out;
}

export async function separateSpleeter(
  left: Float32Array,
  right: Float32Array,
  run: RunSpleeterModel,
): Promise<SpleeterOutput> {
  const L = Math.min(left.length, right.length);
  const sl = stftKeep(left.subarray(0, L));
  const sr = stftKeep(right.subarray(0, L));
  const numFrames = Math.max(sl.numFrames, sr.numFrames);
  const numSplits = Math.max(1, Math.ceil(numFrames / T));

  const x = buildMagnitudeTensor(sl, sr, numSplits);
  const yVocals = await run('vocals', x, numSplits);
  const yAccomp = await run('accompaniment', x, numSplits);

  const perChan = numSplits * T * F_KEEP;
  const vL = sliceChannelPred(yVocals, 0, perChan, sl.numFrames);
  const vR = sliceChannelPred(yVocals, perChan, perChan, sr.numFrames);
  const aL = sliceChannelPred(yAccomp, 0, perChan, sl.numFrames);
  const aR = sliceChannelPred(yAccomp, perChan, perChan, sr.numFrames);

  return {
    vocals: {
      left: maskAndIstft(sl, vL, aL, L),
      right: maskAndIstft(sr, vR, aR, L),
    },
    accompaniment: {
      left: maskAndIstft(sl, aL, vL, L),
      right: maskAndIstft(sr, aR, vR, L),
    },
  };
}

// Extract the [numFrames*F_KEEP] valid region for one channel from a model output.
function sliceChannelPred(
  y: Float32Array,
  offset: number,
  perChan: number,
  numFrames: number,
): Float32Array {
  return y.subarray(offset, offset + numFrames * F_KEEP);
}
