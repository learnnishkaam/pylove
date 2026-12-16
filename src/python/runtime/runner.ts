import type { LessonCodeConstraints } from '@/curriculum/core';
import {
  bootstrapPyodide,
  executeInPyodide,
  type BootstrappedPyodide,
  type PythonExecutionOptions,
  type PythonExecutionResult,
  type PythonRuntimeState,
  type RawPyodideApi,
  type WorkerRequest,
  type WorkerResponse,
} from './pyodideBridge';

export type {
  PythonExecutionOptions,
  PythonExecutionResult,
  PythonRuntimeState,
} from './pyodideBridge';

interface PyodideGlobal {
  loadPyodide?: (opts?: { indexURL?: string }) => Promise<RawPyodideApi>;
}

const DEFAULT_TIMEOUT_MS = 4000;
const INFINITE_LOOP_MESSAGE =
  'Infinite loop detected: execution exceeded time limit. Check your loop exit conditions.';

let runtimeState: PythonRuntimeState = {
  status: 'idle',
  pythonVersion: null,
  error: null,
};

const listeners = new Set<(state: PythonRuntimeState) => void>();

function setRuntimeState(next: PythonRuntimeState): void {
  runtimeState = next;
  for (const fn of listeners) {
    fn(runtimeState);
  }
}

export function getPythonRuntimeState(): PythonRuntimeState {
  return runtimeState;
}

export function subscribePythonRuntimeState(
  listener: (state: PythonRuntimeState) => void,
): () => void {
  listeners.add(listener);
  listener(runtimeState);
  return () => listeners.delete(listener);
}

/**
 * Unwraps Svelte 5 reactive proxies into plain structured-cloneable values
 * before posting to the Web Worker.
 */
function toPlainClone<T>(value: T | undefined): T | undefined {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value)) as T;
}

// ============================================================================
// Browser Web Worker Pyodide Bridge (Isolated + Timeout-Protected)
// ============================================================================

let workerInstance: Worker | null = null;
let workerReadyPromise: Promise<string> | null = null;
let requestSeq = 0;

interface PendingJob {
  resolve: (res: PythonExecutionResult) => void;
  timer: ReturnType<typeof setTimeout>;
  startedAt: number;
}

const pendingJobs = new Map<number, PendingJob>();

function isBrowserWithWorker(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof Worker !== 'undefined' &&
    typeof location !== 'undefined' &&
    /^(?:https?|tauri):$/i.test(location.protocol)
  );
}

function isBrowserProtocol(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof location !== 'undefined' &&
    /^(?:https?|tauri):$/i.test(location.protocol)
  );
}

function resolveBrowserPyodideUrls(): { moduleUrl: string; indexURL: string } {
  const rawBase = import.meta.env?.BASE_URL || '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return {
    moduleUrl: new URL(`${base}pyodide/pyodide.mjs`, location.href).href,
    indexURL: new URL(`${base}pyodide/`, location.href).href,
  };
}

function teardownWorker(reason: string, timedOut: boolean): void {
  if (workerInstance) {
    workerInstance.terminate();
    workerInstance = null;
  }
  workerReadyPromise = null;

  for (const [id, job] of pendingJobs.entries()) {
    clearTimeout(job.timer);
    pendingJobs.delete(id);
    job.resolve({
      stdout: '',
      stderr: reason,
      error: reason,
      runtime: 'pyodide',
      durationMs: Math.max(1, Math.round(performance.now() - job.startedAt)),
      timedOut,
    });
  }
}

function ensureWorker(): { worker: Worker; ready: Promise<string> } {
  if (workerInstance && workerReadyPromise) {
    return { worker: workerInstance, ready: workerReadyPromise };
  }

  setRuntimeState({ status: 'loading', pythonVersion: null, error: null });
  const worker = new Worker(new URL('./pyodide.worker.ts', import.meta.url), {
    type: 'module',
  });
  workerInstance = worker;

  const initId = ++requestSeq;
  workerReadyPromise = new Promise<string>((resolve, reject) => {
    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data;
      if (!data) return;

      if (data.type === 'ready' && data.id === initId) {
        setRuntimeState({ status: 'ready', pythonVersion: data.pythonVersion, error: null });
        resolve(data.pythonVersion);
        return;
      }

      if (data.type === 'error' && data.id === initId) {
        setRuntimeState({ status: 'error', pythonVersion: null, error: data.error });
        teardownWorker(data.error, false);
        reject(new Error(data.error));
        return;
      }

      if (data.type === 'result') {
        const job = pendingJobs.get(data.id);
        if (job) {
          clearTimeout(job.timer);
          pendingJobs.delete(data.id);
          if (data.result.pythonVersion) {
            setRuntimeState({
              status: 'ready',
              pythonVersion: data.result.pythonVersion,
              error: null,
            });
          }
          job.resolve(data.result);
        }
      }
    };

    const handleError = (err: ErrorEvent) => {
      const msg = err.message || 'Pyodide worker crashed';
      setRuntimeState({ status: 'error', pythonVersion: null, error: msg });
      teardownWorker(msg, false);
      reject(new Error(msg));
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    const initMsg: WorkerRequest = { type: 'init', id: initId };
    worker.postMessage(initMsg);
  });

  return { worker, ready: workerReadyPromise };
}

let workerInitFailed = false;

export async function warmUpPythonRuntime(): Promise<string | null> {
  if (isBrowserWithWorker() && !workerInitFailed) {
    try {
      const { ready } = ensureWorker();
      return await ready;
    } catch {
      workerInitFailed = true;
    }
  }

  if (isBrowserProtocol()) {
    try {
      const handle = await getDirectPyodide();
      if (handle) {
        setRuntimeState({ status: 'ready', pythonVersion: handle.pythonVersion, error: null });
        return handle.pythonVersion;
      }
    } catch (err) {
      setRuntimeState({ status: 'error', pythonVersion: null, error: String(err) });
    }
  }

  return null;
}

async function runInBrowserWorker(
  code: string,
  options: PythonExecutionOptions,
): Promise<PythonExecutionResult> {
  const { worker, ready } = ensureWorker();
  await ready;

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const id = ++requestSeq;
  const startedAt = performance.now();

  return new Promise<PythonExecutionResult>((resolve) => {
    const timer = setTimeout(() => {
      pendingJobs.delete(id);
      teardownWorker(INFINITE_LOOP_MESSAGE, true);
      if (isBrowserWithWorker()) {
        void warmUpPythonRuntime();
      }
      resolve({
        stdout: '',
        stderr: INFINITE_LOOP_MESSAGE,
        error: INFINITE_LOOP_MESSAGE,
        runtime: 'pyodide',
        durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
        timedOut: true,
        pythonVersion: runtimeState.pythonVersion ?? undefined,
      });
    }, timeoutMs);

    pendingJobs.set(id, { resolve, timer, startedAt });
    try {
      const runMsg: WorkerRequest = {
        type: 'run',
        id,
        code: String(code),
        stdin: String(options.stdin ?? ''),
        setupCode: String(options.setupCode ?? ''),
        callCode: String(options.callCode ?? ''),
        files: toPlainClone<Record<string, string>>(options.files),
        constraints: toPlainClone<LessonCodeConstraints>(options.constraints),
      };
      worker.postMessage(runMsg);
    } catch (err) {
      clearTimeout(timer);
      pendingJobs.delete(id);
      resolve({
        stdout: '',
        stderr: String(err),
        error: String(err),
        runtime: 'pyodide',
        durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
        pythonVersion: runtimeState.pythonVersion ?? undefined,
      });
    }
  });
}

// ============================================================================
// Direct Pyodide Execution (Node / Vitest or globalThis.loadPyodide)
// ============================================================================

let directHandlePromise: Promise<BootstrappedPyodide> | null = null;

async function getDirectPyodide(): Promise<BootstrappedPyodide | null> {
  const g = globalThis as unknown as PyodideGlobal;
  if (typeof g.loadPyodide === 'function') {
    if (!directHandlePromise) {
      directHandlePromise = g
        .loadPyodide()
        .then((py) => bootstrapPyodide(py))
        .catch((err) => {
          directHandlePromise = null;
          throw err;
        });
    }
    return directHandlePromise;
  }

  const isNode = typeof process !== 'undefined' && Boolean(process.versions?.node);
  if (isNode) {
    if (!directHandlePromise) {
      directHandlePromise = Promise.all([
        import('pyodide'),
        import(/* @vite-ignore */ 'node:path'),
      ])
        .then(([mod, pathMod]) =>
          mod.loadPyodide({
            indexURL: pathMod.resolve(process.cwd(), 'node_modules/pyodide') + '/',
          }),
        )
        .then((rawPy) => bootstrapPyodide(rawPy as unknown as RawPyodideApi))
        .catch((err) => {
          directHandlePromise = null;
          throw err;
        });
    }
    return directHandlePromise;
  }

  if (isBrowserProtocol()) {
    if (!directHandlePromise) {
      setRuntimeState({ status: 'loading', pythonVersion: null, error: null });
      const { moduleUrl, indexURL } = resolveBrowserPyodideUrls();
      directHandlePromise = (
        import(/* @vite-ignore */ moduleUrl) as Promise<{
          loadPyodide: (opts: { indexURL: string }) => Promise<RawPyodideApi>;
        }>
      )
        .then((mod) => mod.loadPyodide({ indexURL }))
        .then((rawPy) => {
          const bootstrapped = bootstrapPyodide(rawPy);
          setRuntimeState({
            status: 'ready',
            pythonVersion: bootstrapped.pythonVersion,
            error: null,
          });
          return bootstrapped;
        })
        .catch((err) => {
          directHandlePromise = null;
          setRuntimeState({ status: 'error', pythonVersion: null, error: String(err) });
          throw err;
        });
    }
    return directHandlePromise;
  }

  return null;
}

export async function runPythonCode(
  code: string,
  options: PythonExecutionOptions = {},
): Promise<PythonExecutionResult> {
  if (isBrowserWithWorker() && !workerInitFailed) {
    try {
      return await runInBrowserWorker(code, options);
    } catch {
      workerInitFailed = true;
    }
  }

  const t0 = performance.now();
  try {
    const handle = await getDirectPyodide();
    if (handle) {
      return executeInPyodide(handle, code, options);
    }
  } catch (err) {
    return {
      stdout: '',
      stderr: String(err),
      error: String(err),
      runtime: 'pyodide',
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
    };
  }

  const unavailable = 'Python runtime is unavailable in this environment.';
  return {
    stdout: '',
    stderr: unavailable,
    error: unavailable,
    runtime: 'pyodide',
    durationMs: Math.max(1, Math.round(performance.now() - t0)),
  };
}
