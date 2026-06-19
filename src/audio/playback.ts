// Single-voice stem playback. Plays one stem at a time. Recreates the source
// node per play (AudioBufferSourceNodes are single-use). Calls onTick with a
// 0..1 progress value every animation frame, and onEnd when natural end is reached.

const SAMPLE_RATE = 44100;

type Listener = {
  onTick: (progress: number) => void;
  onEnd: () => void;
};

let ctx: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let currentKey: string | null = null;
let currentRaf = 0;
let currentListener: Listener | null = null;

function getCtx(): AudioContext {
  if (!ctx) {
    ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  return ctx;
}

function stopInternal() {
  if (currentRaf) cancelAnimationFrame(currentRaf);
  currentRaf = 0;
  if (currentSource) {
    try { currentSource.onended = null; currentSource.stop(); } catch {}
    try { currentSource.disconnect(); } catch {}
    currentSource = null;
  }
  currentKey = null;
  currentListener = null;
}

export function stopStem() {
  const cb = currentListener;
  stopInternal();
  cb?.onEnd();
}

export function isPlaying(key: string): boolean {
  return currentKey === key;
}

export async function playStem(
  key: string,
  left: Float32Array,
  right: Float32Array,
  listener: Listener,
): Promise<void> {
  const audioCtx = getCtx();
  if (audioCtx.state === 'suspended') await audioCtx.resume();

  // toggle off: same stem clicked again
  if (currentKey === key) {
    stopStem();
    return;
  }
  stopInternal();

  const n = Math.min(left.length, right.length);
  const buffer = audioCtx.createBuffer(2, n, SAMPLE_RATE);
  buffer.getChannelData(0).set(left.subarray(0, n));
  buffer.getChannelData(1).set(right.subarray(0, n));

  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  src.connect(audioCtx.destination);

  const startedAt = audioCtx.currentTime;
  const duration = buffer.duration;

  currentSource = src;
  currentKey = key;
  currentListener = listener;

  src.onended = () => {
    if (currentSource === src) {
      const cb = currentListener;
      stopInternal();
      cb?.onEnd();
    }
  };

  const tick = () => {
    if (currentSource !== src) return;
    const elapsed = audioCtx.currentTime - startedAt;
    const p = Math.min(1, Math.max(0, elapsed / duration));
    listener.onTick(p);
    if (p < 1) currentRaf = requestAnimationFrame(tick);
  };
  currentRaf = requestAnimationFrame(tick);

  src.start();
}
