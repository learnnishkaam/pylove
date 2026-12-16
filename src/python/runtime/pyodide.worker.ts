import {
  bootstrapPyodide,
  executeInPyodide,
  type BootstrappedPyodide,
  type RawPyodideApi,
  type WorkerRequest,
  type WorkerResponse,
} from './pyodideBridge';

let handlePromise: Promise<BootstrappedPyodide> | null = null;

function post(response: WorkerResponse): void {
  self.postMessage(response);
}

async function getHandle(): Promise<BootstrappedPyodide> {
  if (!handlePromise) {
    handlePromise = (async () => {
      const rawBase = import.meta.env.BASE_URL || '/';
      const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
      const pyodideUrl = new URL(`${base}pyodide/pyodide.mjs`, self.location.href).href;
      const pyodideMod = (await import(/* @vite-ignore */ pyodideUrl)) as {
        loadPyodide: (opts: { indexURL: string }) => Promise<RawPyodideApi>;
      };
      const py = await pyodideMod.loadPyodide({
        indexURL: new URL(`${base}pyodide/`, self.location.href).href,
      });
      return bootstrapPyodide(py);
    })().catch((err) => {
      handlePromise = null;
      throw err;
    });
  }
  return handlePromise;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'init') {
    try {
      const handle = await getHandle();
      post({ type: 'ready', id: msg.id, pythonVersion: handle.pythonVersion });
    } catch (err) {
      post({ type: 'error', id: msg.id, error: String(err) });
    }
    return;
  }

  if (msg.type === 'run') {
    try {
      const handle = await getHandle();
      const result = executeInPyodide(handle, msg.code, {
        stdin: msg.stdin,
        setupCode: msg.setupCode,
        callCode: msg.callCode,
        files: msg.files,
        constraints: msg.constraints,
      });
      post({ type: 'result', id: msg.id, result });
    } catch (err) {
      post({
        type: 'result',
        id: msg.id,
        result: {
          stdout: '',
          stderr: String(err),
          error: String(err),
          runtime: 'pyodide',
          durationMs: 1,
        },
      });
    }
  }
};
