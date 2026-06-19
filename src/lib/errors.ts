// Map a thrown error to a plain, actionable message for the ErrorPanel.
export function friendlyError(e: unknown): string {
  const name = e instanceof Error ? e.name : '';
  const raw = e instanceof Error ? e.message : String(e);
  const low = raw.toLowerCase();

  // Audio decode failures: wrong file type, corrupt file, unsupported codec.
  if (
    name === 'EncodingError' ||
    low.includes('decodeaudiodata') ||
    low.includes('decode') ||
    low.includes('unable to decode')
  ) {
    return "That file couldn't be read as audio. Drop an MP3 or WAV exported from your music app.";
  }

  // Out of memory — usually a very long track on a memory-limited device.
  if (
    name === 'RangeError' ||
    low.includes('out of memory') ||
    low.includes('allocation failed') ||
    low.includes('array buffer allocation') ||
    low.includes('invalid array length')
  ) {
    return "This track is likely too long for this device's memory. Try a shorter clip (a few minutes).";
  }

  // WebGPU device loss mid-run.
  if (low.includes('device lost') || low.includes('webgpu') || low.includes('gpu')) {
    return 'The GPU backend stopped mid-run. Reload the page and try again — it can fall back to CPU.';
  }

  // Worker crashed (often OOM on a big track).
  if (low.includes('worker') || raw === 'worker error') {
    return 'Processing stopped unexpectedly — the track may be too large for this device. Try a shorter clip.';
  }

  return `Something went wrong: ${raw}`;
}
