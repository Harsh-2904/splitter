# CLAUDE.md — Project Context for Agentic Coding

> Read this first. It is the source of truth for how this project is built.
> Read by Claude Code AND Antigravity. Keep it lean — update when decisions change, delete what's stale.

## What this is
A free, browser-based audio source separator. Two modes:
1. **Stem splitter** — split a song into 4 stems: vocals, drums, bass, other. ALWAYS htdemucs.
2. **Vocal remover** — split a song into vocals vs instrumental, with a user-chosen quality tier:
   - **Best** — htdemucs (the same heavy SOTA model as stem split). Default.
   - **Faster** — a lightweight 2-stem model: ~3–8× faster, medium quality. The user opts in.

Stem split is always htdemucs. Vocal-remove defaults to htdemucs (Best) and offers a faster
lightweight model as an explicit, transparent speed/quality choice — NOT a silent swap.
(History: originally "one model, two modes, no second model." That changed 2026-06-10 — the
lightweight tier was added so the common vocal/BGM job can be fast, the way the reference tool is.)
Reference product (for feel, not code): vocalremover.org/splitter-ai.

## Core constraint: everything runs in the user's browser
No backend. No server. No database. No file uploads anywhere. The audio never leaves the
user's device. This is a deliberate product + legal + cost decision, NOT a limitation to "fix."
Do not add a backend, auth, or storage in v1. If a task seems to need a server, STOP and flag it
instead of building one.

## Stack
- Vite + React + TypeScript
- Tailwind CSS
- onnxruntime-web for model inference
- Web Audio API for decode / resample / encode
- Models (both pre-exported to ONNX — do NOT convert from PyTorch yourself):
  - **htdemucs** (Demucs v4), MIT-licensed. Stem split + vocal "Best". Via npm `demucs-web`
    (`htdemucs_embedded.onnx`, ~172MB, hosted on Hugging Face).
  - **lightweight 2-stem** (vocal "Faster"). TBD — Phase 3. Target: MDX-Net-class, permissive
    license, existing ONNX export, ~30–80MB.

## Locked architecture decisions
- Inference: ONNX Runtime Web with the **WebGPU** execution provider, falling back to **WASM**
  when `navigator.gpu` is unavailable. Detect and choose at runtime.
- Cross-origin isolation headers (dev AND prod) — needed for SharedArrayBuffer / WASM threads:
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Cross-Origin-Embedder-Policy: credentialless` (we use credentialless, not require-corp)
  Set in vite.config for dev, in host config for prod.
- **ORT wasm assets** are served from `/ort-v2/` by a Vite middleware that streams them straight
  from `node_modules/onnxruntime-web/dist` (Vite refuses to serve `.mjs` from `public/`). Those
  responses MUST carry `Cross-Origin-Resource-Policy: cross-origin` + `Access-Control-Allow-Origin: *`.
  On build, the same files are copied into `dist/ort-v2/`. Set `ort.env.wasm.wasmPaths = '/ort-v2/'`.
- **`numThreads = 1` (single-threaded WASM), forced.** Threaded WASM spawns a Blob-URL worker that
  re-imports `ort-wasm-*.mjs`; Chrome blocks that cross-origin module import from a Blob origin
  under COEP, no matter the CORP/CORS headers. Symptom: separation hangs at ~1.7%. Re-enabling
  threads is parked in PLAN.md "Later". WebGPU is unaffected (JSEP runs on the main thread).
- **Inference runs in our own Web Worker** (`src/audio/separator.worker.ts`). Decode stays on the
  main thread (AudioContext isn't available in workers); the decoded Float32Arrays are transferred
  to the worker, which loads/caches the model and runs separation, posting progress back. This is
  what keeps the UI from freezing.
- Model is ~172MB (htdemucs). Load once, cache aggressively (Cache Storage / long cache headers).
  Never re-download per session.
- Audio pipeline: `decodeAudioData` → resample to 44.1kHz stereo → (transfer to worker) → chunk →
  run model per chunk → stitch → encode to WAV → download. htdemucs is FIXED at 44.1kHz stereo.
- Study / borrow from (do not reinvent): timcsy/demucs-web (npm), gianlourbano/demucs-onnx,
  sevagh/demucs.onnx, and the moseca web app.

## v1 scope (ship this, nothing more)
- Input: MP3 (add WAV if free).
- Output: 4 stems (htdemucs) OR a vocals/instrumental split. The vocal-remove mode has a
  **Best (htdemucs) / Faster (lightweight)** quality toggle, default Best. WAV download.
- Desktop-only. Detect mobile → show a "best on desktop" notice. Do not fight mobile RAM in v1.
- WebGPU with WASM fallback.
- Waveform preview + per-stem download.

## Out of scope for v1 (do NOT build)
- Backend, accounts, saved files, history.
- MP3 export, FLAC/M4A input, batch processing.
- Mobile optimization.
- 6-stem (guitar/piano) model.
If these come up, add them to PLAN.md under "Later." Don't sneak them in.

## Conventions
- TypeScript strict. No `any` without a comment justifying it.
- Small, single-purpose modules. Audio logic separated from UI.
- Heavy work (inference, resampling) runs in a Web Worker so the UI never freezes.
- Function components + hooks only. No class components.
- Styling via Tailwind; design tokens per DESIGN.md.

## Guardrails for the agent
- Follow Explore → Plan → Implement → Commit. Use plan mode before non-trivial changes.
- One concrete change at a time. Small, reviewable diffs.
- Don't add dependencies without saying why. Prefer the platform (Web Audio API, Cache Storage)
  over libraries.
- Don't over-engineer: no needless abstraction, defensive code, or tests for impossible cases.
- If unsure about an architecture decision, ASK — don't guess and build.

## Commands
<!-- Fill in after scaffolding -->
- Install: `npm install`
- Dev: `npm run dev`
- Build: `npm run build`
- Lint: `npm run lint`

## Companion files
- DESIGN.md — visual / aesthetic system
- PRODUCT.md — audience, voice, positioning
- PLAN.md — current build plan and status (check work against this)
