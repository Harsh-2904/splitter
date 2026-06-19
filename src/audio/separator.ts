// Main-thread API for separation. Spawns the inference worker, forwards its
// progress messages to callbacks, and resolves with the stems. Decode stays on
// the main thread; we transfer the decoded buffers into the worker.
import { CONSTANTS } from 'demucs-web';
import { isModelCached } from './modelCache';
import type {
  ExecutionBackend,
  Engine,
  SeparationResult,
  WorkerRequest,
  WorkerResponse,
} from './separatorTypes';

export type {
  StemName,
  Stem,
  Stems,
  ExecutionBackend,
  Engine,
  SeparationResult,
} from './separatorTypes';
export { isModelCached };
export { SPLEETER_VOCALS_URL, SPLEETER_ACCOMP_URL } from './modelUrls';
export const MODEL_URL: string = CONSTANTS.DEFAULT_MODEL_URL;

export type SeparateCallbacks = {
  onLoadProgress?: (loadedMB: number, totalMB: number) => void;
  onSeparateStart?: () => void;
  onProgress?: (progress: number, segment: number, totalSegments: number) => void;
  onLog?: (phase: string, message: string) => void;
};

export async function detectBackend(): Promise<ExecutionBackend> {
  if ('gpu' in navigator) {
    try {
      const adapter = await (
        navigator as Navigator & { gpu: { requestAdapter(): Promise<unknown> } }
      ).gpu.requestAdapter();
      if (adapter) return 'webgpu';
    } catch {
      // fall through to wasm
    }
  }
  return 'wasm';
}

let worker: Worker | null = null;
function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./separator.worker.ts', import.meta.url), {
      type: 'module',
    });
  }
  return worker;
}

export function separate(
  left: Float32Array,
  right: Float32Array,
  backend: ExecutionBackend,
  engine: Engine,
  cb: SeparateCallbacks,
): Promise<SeparationResult> {
  return new Promise<SeparationResult>((resolve, reject) => {
    const w = getWorker();

    const onMessage = (e: MessageEvent<WorkerResponse>) => {
      const m = e.data;
      switch (m.type) {
        case 'load-progress':
          cb.onLoadProgress?.(m.loadedMB, m.totalMB);
          break;
        case 'separate-start':
          cb.onSeparateStart?.();
          break;
        case 'progress':
          cb.onProgress?.(m.progress, m.segment, m.totalSegments);
          break;
        case 'log':
          cb.onLog?.(m.phase, m.message);
          break;
        case 'done':
          cleanup();
          resolve(m.result);
          break;
        case 'error':
          cleanup();
          reject(new Error(m.message));
          break;
      }
    };

    const onError = (e: ErrorEvent) => {
      cleanup();
      reject(new Error(e.message || 'worker error'));
    };

    const cleanup = () => {
      w.removeEventListener('message', onMessage);
      w.removeEventListener('error', onError);
    };

    w.addEventListener('message', onMessage);
    w.addEventListener('error', onError);

    const req: WorkerRequest = { type: 'separate', left, right, backend, engine };
    // Transfer the input buffers — the caller doesn't reuse them after this.
    w.postMessage(req, [left.buffer as ArrayBuffer, right.buffer as ArrayBuffer]);
  });
}
