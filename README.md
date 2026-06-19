# splitter

A free, browser-based audio source separator. Drop in a song and split it into
**4 stems** (vocals, drums, bass, other) or **remove the vocals** — entirely in your
browser. No upload, no account, no server. The audio never leaves your device.

- **Stem split** runs [htdemucs](https://github.com/facebookresearch/demucs) (Demucs v4) — the
  same SOTA model the paid tools use.
- **Vocal remove** offers a quality choice: **Best** (htdemucs) or **Faster**
  ([Spleeter](https://github.com/deezer/spleeter) 2-stem — ~3–8× faster, a little more bleed).

Inference runs via [onnxruntime-web](https://onnxruntime.ai/) on **WebGPU**, falling back to
**WebAssembly**, inside a Web Worker so the UI never freezes.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # → dist/
npm run preview  # serve the built site locally
```

Desktop only. Drop an MP3 or WAV in the tool.

## How it works

`decodeAudioData` → resample to 44.1 kHz stereo → (transfer to worker) → run the model per chunk
→ stitch → encode to WAV → download. Models are fetched once from Hugging Face and cached in
Cache Storage. See `md files/CLAUDE.md` for the full architecture and the hard-won quirks
(COEP + threaded-WASM, the `/ort-v2/` asset serving, single-threaded forcing).

## Deploying (read this — it will silently break otherwise)

The app needs cross-origin isolation headers in **production**, not just dev. They are configured
for you:

- **Netlify / Cloudflare Pages** — `public/_headers` (copied to `dist/_headers` on build).
- **Vercel** — `vercel.json`.

Both set, for all routes:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: credentialless
```

and for `/ort-v2/*`:

```
Cross-Origin-Resource-Policy: cross-origin
Access-Control-Allow-Origin: *
```

Deploy the static `dist/` to any of those hosts. Without these headers the model/worker fail to
load and separation hangs.

## Models & licenses

| Use | Model | License | Size |
|-----|-------|---------|------|
| Stems + vocal "Best" | htdemucs (via npm `demucs-web`) | MIT | ~172 MB |
| Vocal "Faster" | Spleeter 2-stems ([csukuangfj/sherpa-onnx-spleeter-2stems](https://huggingface.co/csukuangfj/sherpa-onnx-spleeter-2stems)) | MIT | ~78 MB |

## Stack

Vite · React 19 · TypeScript · Tailwind 4 · onnxruntime-web · Web Audio API · Web Workers.

Built under H&M Works.
