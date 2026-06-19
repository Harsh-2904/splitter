import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const crossOriginHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
  // Chrome enforces CORP on subresources loaded by workers even under
  // credentialless. Same-origin is the safe default for everything we serve.
  'Cross-Origin-Resource-Policy': 'same-origin',
};

const ortDist = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  'node_modules/onnxruntime-web/dist',
);

function contentTypeFor(ext: string): string {
  if (ext === '.wasm') return 'application/wasm';
  if (ext === '.mjs' || ext === '.js') return 'text/javascript';
  return 'application/octet-stream';
}

function ortAssets(): Plugin {
  return {
    name: 'ort-assets',
    configureServer(server) {
      server.middlewares.use('/ort-v2', (req, res, next) => {
        const reqUrl = (req.url || '').split('?')[0];
        const file = path.join(ortDist, reqUrl);
        if (!file.startsWith(ortDist) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
          return next();
        }
        res.setHeader('Content-Type', contentTypeFor(path.extname(file)));
        // ORT spawns a threaded WASM module worker from a Blob URL (opaque origin).
        // For cross-origin ES module imports, browsers require CORS — not just CORP.
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('Access-Control-Allow-Origin', '*');
        // Dev: don't cache so a stale CORP-less response can't keep a failure pinned.
        res.setHeader('Cache-Control', 'no-store');
        fs.createReadStream(file).pipe(res);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use('/ort-v2', (req, res, next) => {
        const reqUrl = (req.url || '').split('?')[0];
        const file = path.join(ortDist, reqUrl);
        if (!file.startsWith(ortDist) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
          return next();
        }
        res.setHeader('Content-Type', contentTypeFor(path.extname(file)));
        // ORT spawns a threaded WASM module worker from a Blob URL (opaque origin).
        // For cross-origin ES module imports, browsers require CORS — not just CORP.
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('Access-Control-Allow-Origin', '*');
        fs.createReadStream(file).pipe(res);
      });
    },
    writeBundle(options) {
      const outDir = options.dir || 'dist';
      const dest = path.join(outDir, 'ort-v2');
      fs.mkdirSync(dest, { recursive: true });
      let copied = 0;
      for (const f of fs.readdirSync(ortDist)) {
        if (/\.(wasm|mjs|js)$/.test(f)) {
          fs.copyFileSync(path.join(ortDist, f), path.join(dest, f));
          copied++;
        }
      }
      console.log(`[ort-assets] copied ${copied} files → ${dest}`);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), ortAssets()],
  server: { headers: crossOriginHeaders },
  preview: { headers: crossOriginHeaders },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
});
