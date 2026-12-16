import type { LessonCodeConstraints } from '@/curriculum/core';
import { buildSandboxBootstrapScript } from './sandbox';

export interface PythonExecutionOptions {
  stdin?: string;
  setupCode?: string;
  callCode?: string;
  files?: Record<string, string>;
  constraints?: LessonCodeConstraints;
  timeoutMs?: number;
}

export interface PythonExecutionResult {
  stdout: string;
  stderr: string;
  error: string | null;
  runtime: 'pyodide';
  durationMs: number;
  timedOut?: boolean;
  pythonVersion?: string;
}

export type PythonRuntimeState =
  | { status: 'idle'; pythonVersion: null; error: null }
  | { status: 'loading'; pythonVersion: null; error: null }
  | { status: 'ready'; pythonVersion: string; error: null }
  | { status: 'error'; pythonVersion: null; error: string };

export type WorkerRequest =
  | { type: 'init'; id: number }
  | {
      type: 'run';
      id: number;
      code: string;
      stdin: string;
      setupCode: string;
      callCode: string;
      files?: Record<string, string>;
      constraints?: LessonCodeConstraints;
    };

export type WorkerResponse =
  | { type: 'ready'; id: number; pythonVersion: string }
  | { type: 'error'; id: number; error: string }
  | { type: 'result'; id: number; result: PythonExecutionResult };

export interface RawPyodideApi {
  runPython: (code: string) => unknown;
}

type SandboxExecuteFn = (
  code: string,
  stdinText: string,
  setupCode: string,
  callCode: string,
  filesJson: string,
  constraintsJson: string,
) => string;

interface PyTupleProxy {
  get: (index: number) => unknown;
  destroy?: () => void;
}

export interface BootstrappedPyodide {
  pythonVersion: string;
  executeFn: SandboxExecuteFn;
}

/**
 * Installs the private `_pylove_sandbox` package once per Pyodide instance,
 * caches the `execute` callable (avoiding per-run PyProxy leaks), and frees
 * the temporary tuple proxy immediately.
 */
export function bootstrapPyodide(py: RawPyodideApi): BootstrappedPyodide {
  const tupleProxy = py.runPython(buildSandboxBootstrapScript()) as PyTupleProxy;
  try {
    const versionRaw = tupleProxy.get(0);
    const executeFn = tupleProxy.get(1) as SandboxExecuteFn;
    const pythonVersion = typeof versionRaw === 'string' && versionRaw ? versionRaw : '3';
    return { pythonVersion, executeFn };
  } finally {
    tupleProxy.destroy?.();
  }
}

export function executeInPyodide(
  handle: BootstrappedPyodide,
  code: string,
  options: PythonExecutionOptions = {},
): PythonExecutionResult {
  const t0 = performance.now();
  try {
    const rawJson = handle.executeFn(
      code,
      options.stdin ?? '',
      options.setupCode ?? '',
      options.callCode ?? '',
      JSON.stringify(options.files ?? null),
      JSON.stringify(options.constraints ?? null),
    );
    const parsed = JSON.parse(rawJson) as {
      stdout?: string;
      stderr?: string;
      error?: string | null;
    };
    return {
      stdout: parsed.stdout ?? '',
      stderr: parsed.stderr ?? '',
      error: parsed.error ?? null,
      runtime: 'pyodide',
      pythonVersion: handle.pythonVersion,
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
    };
  } catch (err) {
    return {
      stdout: '',
      stderr: String(err),
      error: String(err),
      runtime: 'pyodide',
      pythonVersion: handle.pythonVersion,
      durationMs: Math.max(1, Math.round(performance.now() - t0)),
    };
  }
}
