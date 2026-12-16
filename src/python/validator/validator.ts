import type {
  LessonTest,
  LessonTestExpected,
  LessonTestProperties,
} from '@/curriculum/core';
import {
  runPythonCode,
  type PythonExecutionOptions,
  type PythonExecutionResult,
} from '@/python/runtime/runner';

export interface SingleTestResult {
  index: number;
  description: string;
  passed: boolean;
  expected: string;
  actual: string;
  error?: string;
}

export interface EvaluationSummary {
  passed: boolean;
  passedCount: number;
  totalCount: number;
  results: SingleTestResult[];
}

export function stripPythonComments(code: string): string {
  let out = '';
  let i = 0;
  let quote: string | null = null;

  while (i < code.length) {
    const ch = code[i];

    if (quote) {
      if (ch === '\\' && i + 1 < code.length) {
        out += ch + code[i + 1];
        i += 2;
        continue;
      }
      if (code.startsWith(quote, i)) {
        out += quote;
        i += quote.length;
        quote = null;
        continue;
      }
      out += ch;
      i++;
      continue;
    }

    if (code.startsWith('"""', i) || code.startsWith("'''", i)) {
      quote = code.slice(i, i + 3);
      out += quote;
      i += 3;
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i++;
      continue;
    }

    if (ch === '#') {
      while (i < code.length && code[i] !== '\n') {
        i++;
      }
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

export function decodeExpectedValue(expected: LessonTestExpected): string {
  if (
    expected.type === 'base64' &&
    typeof expected.value === 'string' &&
    expected.value.length > 0
  ) {
    try {
      const binary = atob(expected.value);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return new TextDecoder('utf-8').decode(bytes).replace(/\r\n/g, '\n');
    } catch {
      return expected.value.replace(/\r\n/g, '\n');
    }
  }
  if (expected.type === 'boolean' && typeof expected.value === 'boolean') {
    return expected.value ? 'True' : 'False';
  }
  if (expected.type === 'float' && typeof expected.value === 'number') {
    return Number.isInteger(expected.value)
      ? expected.value.toFixed(1)
      : String(expected.value);
  }
  return String(expected.value ?? '').replace(/\r\n/g, '\n');
}

function normalizeOutput(text: string): string {
  return text.replace(/\r\n/g, '\n').trim();
}

function formatExpectedLabel(normalizedExpected: string, inverse: boolean): string {
  return inverse && normalizedExpected === '' ? '(non-empty output)' : normalizedExpected;
}

function compareOutputs(
  normalizedActual: string,
  normalizedExpected: string,
  inverse: boolean,
  matchMode: LessonTestProperties['matchMode'] = 'exact',
): boolean {
  let matched: boolean;
  if (matchMode === 'contains') {
    matched = normalizedActual.includes(normalizedExpected);
  } else if (matchMode === 'unordered_lines') {
    const aLines = normalizedActual
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .sort();
    const eLines = normalizedExpected
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .sort();
    matched =
      aLines.length === eLines.length &&
      aLines.every((line, i) => line === eLines[i]);
  } else {
    matched = normalizedActual === normalizedExpected;
  }
  return inverse ? !matched : matched;
}

function makeForcedFailure(
  test: LessonTest,
  idx: number,
  actual: string,
  error: string,
): SingleTestResult {
  const normalizedExpected = normalizeOutput(decodeExpectedValue(test.expected));
  return {
    index: idx + 1,
    description: test.description,
    passed: false,
    expected: formatExpectedLabel(normalizedExpected, Boolean(test.expected.inverse)),
    actual,
    error,
  };
}

function evaluateSingleAssertion(
  test: LessonTest,
  idx: number,
  actualStdout: string,
  runtimeError: string | null,
): SingleTestResult {
  const props = test.properties ?? {};
  const normalizedExpected = normalizeOutput(decodeExpectedValue(test.expected));
  const normalizedActual = normalizeOutput(actualStdout);
  const inverse = Boolean(test.expected.inverse);
  const matchMode = props.matchMode ?? 'exact';

  if (runtimeError && !props.allowRuntimeError) {
    const shortErr = runtimeError.split('\n').pop() ?? runtimeError;
    return {
      index: idx + 1,
      description: test.description,
      passed: false,
      expected: formatExpectedLabel(normalizedExpected, inverse),
      actual: normalizedActual,
      error: shortErr,
    };
  }

  const passed = compareOutputs(normalizedActual, normalizedExpected, inverse, matchMode);

  let failureMessage: string | undefined;
  if (!passed) {
    if (inverse) {
      failureMessage =
        normalizedExpected === ''
          ? 'Expected non-empty output, got empty output.'
          : `Expected output different from "${normalizedExpected}".`;
    } else if (matchMode === 'contains') {
      failureMessage = `Expected output to contain "${normalizedExpected}", got "${normalizedActual || '(empty output)'}".`;
    } else {
      failureMessage = `Expected "${normalizedExpected}", got "${normalizedActual || '(empty output)'}".`;
    }
  }

  return {
    index: idx + 1,
    description: test.description,
    passed,
    expected: formatExpectedLabel(normalizedExpected, inverse),
    actual: normalizedActual,
    error: failureMessage,
  };
}

function summarize(results: SingleTestResult[]): EvaluationSummary {
  const passedCount = results.filter((r) => r.passed).length;
  return {
    passed: results.length > 0 && passedCount === results.length,
    passedCount,
    totalCount: results.length,
    results,
  };
}

export function evaluatePythonTests(
  tests: LessonTest[],
  actualStdout: string,
  submittedCode: string,
  runtimeError: string | null = null,
): EvaluationSummary {
  const executableCode = stripPythonComments(submittedCode).trim();
  if (!executableCode) {
    const normalizedActual = normalizeOutput(actualStdout);
    return summarize(
      tests.map((test, idx) =>
        makeForcedFailure(
          test,
          idx,
          normalizedActual,
          'Write executable Python code (comments alone do not satisfy tests).',
        ),
      ),
    );
  }

  return summarize(
    tests.map((test, idx) => evaluateSingleAssertion(test, idx, actualStdout, runtimeError)),
  );
}

function executionKey(props: LessonTestProperties): string {
  return JSON.stringify({
    stdin: props.stdin ?? '',
    setupCode: props.setupCode ?? '',
    callCode: props.callCode ?? '',
    files: props.files ?? null,
    constraints: props.constraints ?? null,
    timeoutMs: props.timeoutMs ?? null,
  });
}

export async function runAndEvaluateLessonTests(
  tests: LessonTest[],
  submittedCode: string,
  runner: (code: string, opts?: PythonExecutionOptions) => Promise<PythonExecutionResult> = runPythonCode,
): Promise<{ summary: EvaluationSummary; primaryExecution: PythonExecutionResult }> {
  const executableCode = stripPythonComments(submittedCode).trim();

  if (tests.length === 0) {
    const exec = await runner(submittedCode);
    return {
      summary: { passed: !exec.error, passedCount: 0, totalCount: 0, results: [] },
      primaryExecution: exec,
    };
  }

  if (!executableCode) {
    return {
      summary: evaluatePythonTests(tests, '', submittedCode, null),
      primaryExecution: {
        stdout: '',
        stderr: '',
        error: null,
        runtime: 'pyodide',
        durationMs: 1,
      },
    };
  }

  const cache = new Map<string, PythonExecutionResult>();
  const results: SingleTestResult[] = [];
  let firstExec!: PythonExecutionResult;
  let firstFailureExec: PythonExecutionResult | null = null;

  for (let i = 0; i < tests.length; i++) {
    const test = tests[i];
    const props = test.properties ?? {};
    const key = executionKey(props);

    let exec = cache.get(key);
    if (!exec) {
      exec = await runner(submittedCode, {
        stdin: props.stdin,
        setupCode: props.setupCode,
        callCode: props.callCode,
        files: props.files,
        constraints: props.constraints,
        timeoutMs: props.timeoutMs,
      });
      cache.set(key, exec);
    }

    if (i === 0) firstExec = exec;

    const single = exec.timedOut
      ? makeForcedFailure(test, i, '', exec.error ?? 'Execution timed out.')
      : evaluateSingleAssertion(test, i, exec.stdout, exec.error);

    if (!single.passed && !firstFailureExec) {
      firstFailureExec = exec;
    }
    results.push(single);

    if (exec.timedOut) {
      const timeoutMsg = exec.error ?? 'Execution timed out.';
      for (let j = i + 1; j < tests.length; j++) {
        results.push(makeForcedFailure(tests[j], j, '', timeoutMsg));
      }
      break;
    }
  }

  return {
    summary: summarize(results),
    primaryExecution: firstFailureExec ?? firstExec,
  };
}
