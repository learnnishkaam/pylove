import { defineConfig, type Plugin, type ResolvedConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import path from 'node:path';
import fs from 'node:fs';

const PYODIDE_RUNTIME_FILES = [
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
];

const MIME_BY_EXT: Record<string, string> = {
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
  '.zip': 'application/zip',
};

function pyodideAssetsPlugin(): Plugin {
  const pyodideDir = path.resolve(__dirname, 'node_modules/pyodide');
  const pyodidePrefix = pyodideDir + path.sep;
  let resolvedOutDir = path.resolve(__dirname, 'dist');

  return {
    name: 'pylove-pyodide-assets',
    configResolved(config: ResolvedConfig) {
      resolvedOutDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use('/pyodide', (req, res, next) => {
        const cleanUrl = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\/+/, '');
        if (!cleanUrl) {
          next();
          return;
        }
        const filePath = path.resolve(pyodideDir, cleanUrl);
        if (!filePath.startsWith(pyodidePrefix) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          next();
          return;
        }
        const ext = path.extname(filePath);
        res.setHeader('Content-Type', MIME_BY_EXT[ext] ?? 'application/octet-stream');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        fs.createReadStream(filePath).pipe(res);
      });
    },
    closeBundle() {
      const outDir = path.join(resolvedOutDir, 'pyodide');
      if (!fs.existsSync(pyodideDir)) return;
      fs.mkdirSync(outDir, { recursive: true });
      for (const file of PYODIDE_RUNTIME_FILES) {
        const src = path.join(pyodideDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(outDir, file));
        }
      }
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [svelte(), pyodideAssetsPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@curriculum': path.resolve(__dirname, 'curriculum'),
    },
  },
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    exclude: ['@astral-sh/ruff-wasm-web', 'pyodide'],
  },
  server: {
    port: 5174,
    fs: {
      allow: ['.'],
    },
  },
});
