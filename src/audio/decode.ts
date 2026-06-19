const TARGET_SAMPLE_RATE = 44100;

export type DecodedAudio = {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
  durationSec: number;
};

export async function decodeFileTo44100Stereo(file: File): Promise<DecodedAudio> {
  const arrayBuffer = await file.arrayBuffer();
  const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  const decoded = await ctx.decodeAudioData(arrayBuffer);
  ctx.close();

  let buf = decoded;
  if (decoded.sampleRate !== TARGET_SAMPLE_RATE || decoded.numberOfChannels !== 2) {
    const offline = new OfflineAudioContext(
      2,
      Math.ceil(decoded.duration * TARGET_SAMPLE_RATE),
      TARGET_SAMPLE_RATE,
    );
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start();
    buf = await offline.startRendering();
  }

  const left = new Float32Array(buf.getChannelData(0));
  const right = buf.numberOfChannels > 1
    ? new Float32Array(buf.getChannelData(1))
    : new Float32Array(left);

  return { left, right, sampleRate: buf.sampleRate, durationSec: buf.duration };
}
