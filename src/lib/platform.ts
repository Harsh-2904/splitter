// Device + browser capability checks. Used to warn before a run that the device
// can't realistically finish (mobile RAM) or the browser is missing primitives.

export function isMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua);
  const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const small = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 760px)').matches;
  // UA is decisive; otherwise require BOTH a coarse pointer and a small screen,
  // so a touchscreen laptop isn't mistaken for a phone.
  return uaMobile || (coarse && small);
}

export type SupportIssue = 'no-worker' | 'no-wasm' | 'no-webaudio' | null;

// Returns the first missing primitive, or null if the browser can run the app.
export function checkSupport(): SupportIssue {
  if (typeof Worker === 'undefined') return 'no-worker';
  if (typeof WebAssembly === 'undefined') return 'no-wasm';
  const hasAudioCtx =
    typeof AudioContext !== 'undefined' ||
    typeof (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext !== 'undefined';
  if (!hasAudioCtx || typeof OfflineAudioContext === 'undefined') return 'no-webaudio';
  return null;
}

export function supportMessage(issue: Exclude<SupportIssue, null>): string {
  switch (issue) {
    case 'no-worker':
      return 'This browser does not support Web Workers, which splitter needs to run the model. Try a current version of Chrome, Edge, or Firefox on desktop.';
    case 'no-wasm':
      return 'This browser does not support WebAssembly, which splitter needs. Try a current desktop browser.';
    case 'no-webaudio':
      return 'This browser does not support the Web Audio API, which splitter needs to read and resample audio. Try a current desktop browser.';
  }
}
