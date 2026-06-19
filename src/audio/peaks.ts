// Real-stem peak downsampler — turns Float32Array L/R into ~600 normalized peaks
// for the canvas waveform renderer. Mirrors what synthPeaks did in the design,
// but with the actual signal.

export const WAVE_PEAKS = 600;

export function downsampleToPeaks(
  left: Float32Array,
  right: Float32Array,
  buckets: number = WAVE_PEAKS,
): Float32Array {
  const n = Math.min(left.length, right.length);
  const out = new Float32Array(buckets);
  if (n === 0) return out;

  const step = n / buckets;
  let max = 0;

  for (let b = 0; b < buckets; b++) {
    const start = Math.floor(b * step);
    const end = Math.min(n, Math.floor((b + 1) * step));
    let peak = 0;
    for (let i = start; i < end; i++) {
      const al = Math.abs(left[i]);
      const ar = Math.abs(right[i]);
      const a = al > ar ? al : ar;
      if (a > peak) peak = a;
    }
    out[b] = peak;
    if (peak > max) max = peak;
  }

  if (max > 0) {
    for (let b = 0; b < buckets; b++) out[b] = out[b] / max;
  }
  return out;
}
