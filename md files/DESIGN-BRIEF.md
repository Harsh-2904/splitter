# Design brief — splitter (Phase 2 UI)

> Paste this to start the design session. It is self-contained: you do not need to read
> the rest of the repo to begin, but if you want deeper context, the files referenced at
> the bottom are in `md files/` at the repo root.

## What you're designing

A free, browser-based audio source separator. Drop in a song → get 4 stems (vocals, drums,
bass, other) OR a vocal/instrumental toggle. All processing happens client-side via ONNX
Runtime Web running htdemucs. No backend, no upload, no account.

Reference site for **feel only** (not layout): vocalremover.org/splitter-ai. We are explicitly
NOT trying to look like a generated AI app — see anti-references below.

## What is already built (do not change)

A working end-to-end pipeline lives in `src/audio/` and `src/App.tsx`:

- Drop file → decode → resample to 44.1kHz stereo → htdemucs inference → 4 stems → WAV download
- WebGPU detection with WASM fallback
- Progress callbacks, error states, all wired

Your job is to replace the UI. **Do not touch `src/audio/*`** — those modules are the contract
between the UI and the engine. If you think you need to, stop and ask first.

## The state machine your UI binds to

```ts
type Phase = 'idle' | 'decoding' | 'loading-model' | 'separating' | 'done' | 'error';
type ExecutionBackend = 'webgpu' | 'wasm';

type Stem = { left: Float32Array; right: Float32Array };  // 44100Hz stereo
type Stems = { vocals: Stem; drums: Stem; bass: Stem; other: Stem };

// What the UI knows at any moment:
phase: Phase
backend: ExecutionBackend | null            // shown once detected
filename: string                            // input file name w/o extension
progress: number                            // 0..1, only during 'separating'
segmentInfo: string                         // e.g. "7/12"
downloadProgress: string                    // e.g. "84.2 / 172.0 MB", only during model load
timings: { decode: number; total: number } | null  // ms, populated when done
stems: Stems | null                         // populated when done
error: string | null                        // populated on failure
logs: string[]                              // timestamped lines, for the "details" panel
```

## Actions the UI triggers

```ts
handleFile(file: File): Promise<void>       // kicks off the whole pipeline
downloadStem(name: 'vocals'|'drums'|'bass'|'other'): void
downloadInstrumental(): void                // = drums + bass + other, summed
reset(): void                                // back to 'idle' for a new file
```

Existing implementation of all of this is in [src/App.tsx](src/App.tsx). Read it, then
rewrite — keep the imports from `./audio/*` exactly as they are.

## What you're delivering

1. A landing/hero (BRAND register) above the tool, OR a single-page tool that is its own brand.
   Your call — argue it.
2. The PRODUCT register: dropzone, processing state, results.
3. A vocal-remover toggle on the results screen (vocals vs instrumental — same audio data,
   different bundling).
4. Per-stem download buttons + "download all" (zips not required — multiple `<a download>`
   triggers is fine for v1).
5. **Waveform preview per stem.** You'll get a `Float32Array` per channel; downsample to
   ~1–2k peaks and render in canvas or SVG. Use the existing accent color, no fills, no
   gradients.

## Hard constraints

- **Stack:** Vite + React 19 + TypeScript + Tailwind 4. Function components + hooks only.
- **No new deps without justifying in a comment.** Prefer the platform (Canvas API, CSS,
  Web Audio for any preview playback).
- TS strict — no `any` without a one-line comment justifying it.
- Tailwind 4: configured via `@import "tailwindcss"` in `src/index.css`. If you need design
  tokens, use Tailwind 4's `@theme` directive in that CSS file, not a JS config.
- File layout: components in `src/components/`. Audio engine stays in `src/audio/`.
  One concern per file. Audio logic NEVER imports from UI.

## Design direction (from DESIGN.md, in one screen)

- Editorial, typography-led, restrained. The opposite of templated AI UI.
- Two registers: **BRAND** (landing, hero, footer) is generous and slow; **PRODUCT** (the tool)
  is dense, fast, functional. Same palette + type, different rhythm.
- Background: near-black `#0A0A0A` OR warm off-white `#F7F5F0`. Pick one and commit.
- One accent color, used only for active states + the primary action.
- Type: display = strong serif OR grotesque sans (pick one); UI/body = one clean sans.
  Two families max.
- 8px spacing scale (8 / 16 / 24 / 32 / 48 / 64).
- Motion: state transitions only, 150–300ms ease-out. No loops, no parallax.

## Tone (from PRODUCT.md)

Calm, technical, honest. Talks to a smart user who already knows what stems are.
**"Separate vocals"** — not "Magically extract vocals with AI! ✨".

The core differentiator to lead with: **Your audio never leaves your device.** Quality is
identical to the paid tools (same htdemucs model). What's slower is processing, not output.

## Anti-references (will be rejected on review)

- Purple/blue gradients, gradient text
- Glassmorphism / frosted-blur cards
- Emoji in headings (or anywhere in UI copy)
- Generic "AI-palette" rainbow accents
- Side-stripe-border cards, drop-shadow overload
- Hype copy ("Boost your productivity!", "Supercharge…")
- Exclamation marks anywhere

## How to run it locally

```
npm install
npm run dev    # http://localhost:5173
```

A test MP3 is in `music/` for end-to-end testing (yes, drop it in the dropzone — it works).

## Files you can read for context

- `md files/CLAUDE.md` — architecture decisions, conventions, guardrails
- `md files/DESIGN.md` — the full design system
- `md files/PRODUCT.md` — audience, voice, positioning
- `md files/PLAN.md` — phase plan (you are doing Phase 2)
- `src/App.tsx` — current minimal UI to replace
- `src/audio/separator.ts` — the engine contract (read, do not modify)

## Out of scope for this pass

Do not design for any of these — they will be cut from the review:
- Accounts, history, saved files
- MP3/FLAC export
- Mobile layouts (desktop only in v1 — a single "best on desktop" notice for mobile is enough)
- 6-stem (guitar/piano) model
- Any backend/auth/storage UI

If something feels like it needs one of these, stop and flag it.
