# PLAN.md — Build Plan & Status

> The living plan. Check work against this. Update status as you go.
> One source of truth across Claude Code and Antigravity.

## Status: Phase 5 prep complete. Remaining: the deploy itself (needs the user's host + git push).

## Definition of done for v1
A deployed static site where a user drops in an MP3, gets 4 stems OR a vocal/instrumental split
(with a Best/Faster quality choice on the vocal mode), previews waveforms, and downloads WAVs —
all client-side, desktop, with WebGPU→WASM fallback. Nothing more.

## Phase 0 — Spike ✅ DONE
Goal: prove htdemucs runs acceptably in YOUR browser.
- [x] Scaffold Vite + React + TS + Tailwind
- [x] Set COOP/COEP headers in vite.config (dev)
- [x] Get timcsy/demucs-web loading the model (npm `demucs-web` + `htdemucs_embedded.onnx`, ~172MB on HF)
- [x] Separate ONE test song end-to-end; download the 4 stems
- [x] **DECISION GATE passed** — WebGPU works; speed acceptable, slow on WASM fallback.

## Phase 1 — Core pipeline ✅ DONE
- [x] Dropzone → `decodeAudioData`
- [x] Resample to 44.1kHz stereo (OfflineAudioContext)
- [x] Chunk → inference (in a Web Worker) → stitch
- [x] WebGPU detection + WASM fallback
- [x] Encode stems to WAV + download
- [x] Model caching (Cache Storage, download once)

## Phase 2 — UI ✅ DONE (Claude Design output integrated)
- [x] Landing / hero (BRAND register)
- [x] Tool UI (PRODUCT register): dropzone, progress, stem list
- [x] Mode toggle (Stems vs Vocals+instrumental) — at the dropzone AND in results
- [x] Waveform preview per stem (real downsampled peaks) + per-stem playback
- [x] Per-stem + "download all" buttons
- [x] BONUS: dark/light register toggle (localStorage + prefers-color-scheme)

## Phase 3 — Vocal quality tiers ✅ DONE (Spleeter "Faster" tier)
Stem split is UNCHANGED (always htdemucs). Vocal-remove mode has a Best/Faster choice.
- [x] **Sourced lightweight 2-stem ONNX** — Spleeter (MIT), csukuangfj/sherpa-onnx-spleeter-2stems
      (vocals.onnx + accompaniment.onnx, ~39MB each).
- [x] Spleeter DSP pipeline (`spleeter.ts`): STFT → ratio-mask → iSTFT. Verified offline on the
      real song (~9× realtime, −29.7 dB reconstruction, no NaN).
- [x] Second inference path in the worker (engine='spleeter' → 2-stem result)
- [x] "Best (htdemucs) / Faster (Spleeter)" toggle — vocal-remove mode only, default Best
- [x] Lazy-load only the chosen model (Faster pulls ~78MB Spleeter, skips the 172MB htdemucs)
- [x] Honest copy: Faster caption states the lighter-model tradeoff
- [x] Verified in-browser end-to-end: Faster run reaches done, Spleeter models cached/used,
      2-stem Results renders, playback works, no errors.
- Note: minor cosmetic left — the tool-header "model" chip still reads "172 MB" regardless of
  tier (doesn't reflect Spleeter). Low priority; parked.

## Phase 4 — Hardening ✅ DONE
- [x] Mobile detection → "best on desktop" notice (`lib/platform.ts` isMobile; non-blocking
      banner above the tool. Verified rendering.)
- [x] Capability detection → unsupported-browser notice (no Worker / WASM / Web Audio)
- [x] Error states → friendly messages (`lib/errors.ts` friendlyError): bad/undecodable file
      (verified live), out of memory, WebGPU device lost, worker crash.
- [x] COOP/COEP (+ CORP/CORS for /ort-v2) in production host config — `public/_headers`
      (Netlify/Cloudflare Pages, copied to dist on build) + `vercel.json`. `npm run build` green;
      dist/_headers + dist/ort-v2 present, worker bundles cleanly.
- [~] Accurate progress: htdemucs has per-segment progress; Spleeter reports a coarse 2-pass
      (25% / 70% / 100%). Acceptable — honestly reflects the two model passes. Not refined further.

## Phase 5 — Ship (prep DONE; deploy needs the user's accounts)
Prep (done by agent):
- [x] Removed test track `public/sample.mp3`
- [x] Tier-aware "model" chip (172 MB htdemucs / ~78 MB Spleeter) — verified
- [x] Terms line in footer (client-side, no upload/track, as-is, ©)
- [x] README.md (incl. the production-headers deploy gotcha)
- [x] Host configs ready: `public/_headers` (Netlify/Cloudflare Pages) + `vercel.json`
- [x] Models already CDN-hosted (Hugging Face) + cached locally (Cache Storage)
- [x] `npm run build` green; worker bundles; dist has _headers + ort-v2, no sample.mp3
Deploy (needs the user):
- [ ] `git init` + push to GitHub (no repo yet)
- [ ] Connect to Cloudflare Pages / Netlify / Vercel and deploy `dist/`
- [ ] (Optional) custom domain — can ship on the free host subdomain first
- [ ] After deploy: confirm COOP/COEP + /ort-v2 CORP/CORS headers are live (curl -I)

## Later (NOT v1 — park here, don't build)
- MP3 export, more input formats
- Mobile optimization
- 6-stem (guitar/piano) model
- Accounts / saved history (would need a backend)
- Re-enable multi-threaded WASM (blocked today by a Chrome COEP + Blob-worker-import quirk;
  see CLAUDE.md. Single-threaded for now.)

## Working log
<!-- Append dated one-liners as you go, so the next session (or Antigravity) knows where you left off -->
- 2026-06-10: Phases 0–2 complete. Engine = npm `demucs-web` (htdemucs) via onnxruntime-web,
  WebGPU with WASM fallback. Model cached in Cache Storage. ORT wasm served from `/ort-v2/` via a
  Vite middleware (CORP: cross-origin + ACAO:* + COEP credentialless). `numThreads=1` forced —
  threaded WASM spawns a Blob-URL worker whose module import Chrome blocks under COEP.
- 2026-06-10: Inference moved into our own Web Worker (`separator.worker.ts`) — UI no longer
  freezes during separation.
- 2026-06-10: Decided the "third option" — vocal-remove offers Best (htdemucs) / Faster
  (lightweight 2-stem) as an explicit user choice. Stem split stays htdemucs-only. → Phase 3.
- 2026-06-19: Phase 5 prep done — removed sample.mp3, tier-aware model chip, footer terms line,
  README, host header configs (_headers + vercel.json). Final build green. Only the deploy
  (git push + connect a host) is left, which needs the user's accounts.
- 2026-06-19: Phase 4 (Hardening) done. Added lib/platform.ts (mobile + capability detection),
  lib/errors.ts (friendly messages), Notice component, public/_headers + vercel.json for prod
  headers. Production build verified green. Bad-file + mobile-notice verified in browser.
  Still open before ship: rm public/sample.mp3; optional "model" chip cosmetic.
- 2026-06-19: Phase 3 done. "Faster" tier = Spleeter 2-stem (MIT). New files: spleeter.ts (DSP),
  modelUrls.ts; worker gained a spleeter path; SeparationResult is now stems4 | vocal2; added
  QualityToggle. Verified offline (node + ffmpeg) AND in-browser end-to-end. Spleeter ~78MB total,
  much faster inference than htdemucs. Reminder still open: rm public/sample.mp3 before ship.
