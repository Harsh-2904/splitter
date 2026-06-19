// Inference worker. Owns ORT + both engines (htdemucs via demucs-web, and the
// lightweight Spleeter 2-stem path) + model caching. Keeps the heavy separation
// off the main thread so the UI never freezes. Decode stays on the main thread
// (AudioContext isn't available here) — we receive the decoded Float32Arrays.
import * as ort from 'onnxruntime-web';
import { DemucsProcessor, CONSTANTS } from 'demucs-web';
import { loadModelBuffer } from './modelCache';
import { separateSpleeter, type RunSpleeterModel } from './spleeter';
import { SPLEETER_VOCALS_URL, SPLEETER_ACCOMP_URL } from './modelUrls';
import type {
  Stems,
  ExecutionBackend,
  WorkerRequest,
  WorkerResponse,
} from './separatorTypes';

const ctx = self as unknown as DedicatedWorkerGlobalScope;

ort.env.wasm.wasmPaths = '/ort-v2/';

function post(msg: WorkerResponse, transfer?: Transferable[]) {
  ctx.postMessage(msg, transfer ?? []);
}

function executionProviders(backend: ExecutionBackend): string[] {
  return backend === 'webgpu' ? ['webgpu', 'wasm'] : ['wasm'];
}

// ---- htdemucs (demucs-web) ----
// demucs-web ships no types; the processor is structurally `any`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let demucs: any = null;
let demucsBackend: ExecutionBackend | null = null;

async function getDemucs(backend: ExecutionBackend) {
  if (demucs && demucsBackend === backend) return demucs;
  ort.env.wasm.numThreads = 1; // see CLAUDE.md (COEP blocks threaded WASM workers)
  if (backend === 'webgpu') {
    (ort.env as unknown as { webgpu: { powerPreference: string } }).webgpu = {
      powerPreference: 'high-performance',
    };
  }
  const p = new DemucsProcessor({
    ort,
    sessionOptions: {
      enableCpuMemArena: false,
      enableMemPattern: false,
      executionProviders: executionProviders(backend),
    },
    onProgress: ({
      progress,
      currentSegment,
      totalSegments,
    }: {
      progress: number;
      currentSegment: number;
      totalSegments: number;
    }) => post({ type: 'progress', progress, segment: currentSegment, totalSegments }),
    onLog: (phase: string, message: string) => post({ type: 'log', phase, message }),
  });
  const buffer = await loadModelBuffer(CONSTANTS.DEFAULT_MODEL_URL, (loaded, total) =>
    post({ type: 'load-progress', loadedMB: loaded / 1024 / 1024, totalMB: total / 1024 / 1024 }),
  );
  await p.loadModel(buffer);
  demucs = p;
  demucsBackend = backend;
  return p;
}

// ---- spleeter (2-stem) ----
let spleeterSessions: { vocals: ort.InferenceSession; accompaniment: ort.InferenceSession } | null = null;
let spleeterBackend: ExecutionBackend | null = null;

async function getSpleeter(backend: ExecutionBackend) {
  if (spleeterSessions && spleeterBackend === backend) return spleeterSessions;
  ort.env.wasm.numThreads = 1;
  const opts = { executionProviders: executionProviders(backend) };

  // Two models (~39MB each). Report combined download progress.
  const total = 2;
  let done = 0;
  const load = async (url: string) => {
    const buf = await loadModelBuffer(url, (loaded, t) => {
      const mb = (done * t + loaded) / 1024 / 1024;
      post({ type: 'load-progress', loadedMB: mb, totalMB: (t * total) / 1024 / 1024 });
    });
    done++;
    return ort.InferenceSession.create(new Uint8Array(buf), opts);
  };

  const vocals = await load(SPLEETER_VOCALS_URL);
  const accompaniment = await load(SPLEETER_ACCOMP_URL);
  spleeterSessions = { vocals, accompaniment };
  spleeterBackend = backend;
  return spleeterSessions;
}

ctx.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  if (msg.type !== 'separate') return;
  try {
    if (msg.engine === 'spleeter') {
      const sessions = await getSpleeter(msg.backend);
      post({ type: 'separate-start' });
      post({ type: 'log', message: 'spleeter: building spectrogram', phase: 'separate' });

      const run: RunSpleeterModel = async (which, x, numSplits) => {
        const t = new ort.Tensor('float32', x, [2, numSplits, 512, 1024]);
        const seg = which === 'vocals' ? 1 : 2;
        post({ type: 'progress', progress: which === 'vocals' ? 0.25 : 0.7, segment: seg, totalSegments: 2 });
        const out = await sessions[which].run({ x: t });
        post({ type: 'log', message: `spleeter: ${which} pass done`, phase: 'separate' });
        return out.y.data as Float32Array;
      };

      const r = await separateSpleeter(msg.left, msg.right, run);
      post({ type: 'progress', progress: 1, segment: 2, totalSegments: 2 });

      const transfer: Transferable[] = [
        r.vocals.left.buffer as ArrayBuffer,
        r.vocals.right.buffer as ArrayBuffer,
        r.accompaniment.left.buffer as ArrayBuffer,
        r.accompaniment.right.buffer as ArrayBuffer,
      ];
      post(
        {
          type: 'done',
          result: { kind: 'vocal2', vocals: r.vocals, instrumental: r.accompaniment },
        },
        transfer,
      );
      return;
    }

    // htdemucs
    const p = await getDemucs(msg.backend);
    post({ type: 'separate-start' });
    const stems: Stems = await p.separate(msg.left, msg.right);
    const transfer: Transferable[] = [];
    for (const k of ['drums', 'bass', 'other', 'vocals'] as const) {
      transfer.push(stems[k].left.buffer as ArrayBuffer, stems[k].right.buffer as ArrayBuffer);
    }
    post({ type: 'done', result: { kind: 'stems4', stems } }, transfer);
  } catch (err) {
    post({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
};
