// Shared types + worker message protocol. No side effects — safe to import from
// both the main thread and the worker without re-running module code.

export type StemName = 'drums' | 'bass' | 'other' | 'vocals';
export type Stem = { left: Float32Array; right: Float32Array };
export type Stems = Record<StemName, Stem>;
export type ExecutionBackend = 'webgpu' | 'wasm';

// Which model runs. htdemucs = 4-stem SOTA (stem split + vocal "Best").
// spleeter = lightweight 2-stem (vocal "Faster").
export type Engine = 'htdemucs' | 'spleeter';

// htdemucs yields 4 stems; spleeter yields vocals + instrumental only.
export type SeparationResult =
  | { kind: 'stems4'; stems: Stems }
  | { kind: 'vocal2'; vocals: Stem; instrumental: Stem };

export type WorkerRequest = {
  type: 'separate';
  left: Float32Array;
  right: Float32Array;
  backend: ExecutionBackend;
  engine: Engine;
};

export type WorkerResponse =
  | { type: 'load-progress'; loadedMB: number; totalMB: number }
  | { type: 'separate-start' }
  | { type: 'progress'; progress: number; segment: number; totalSegments: number }
  | { type: 'log'; phase: string; message: string }
  | { type: 'done'; result: SeparationResult }
  | { type: 'error'; message: string };
