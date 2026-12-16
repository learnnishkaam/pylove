import { describe, expect, it } from 'vitest';
import {
  stripPythonComments,
  decodeExpectedValue,
  evaluatePythonTests,
  runAndEvaluateLessonTests,
} from '@/python/validator/validator';
import { getLessonEnvironment, type Lesson, type LessonTest } from '@/curriculum/core';

describe('pythonValidator', () => {
  it('strips Python # comments while keeping # characters inside string literals', () => {
    const code = [
      '# top comment',
      'tag = "#python"  # inline comment',
      "color = '#FFD43B'",
      'print(tag, color)',
    ].join('\n');

    const stripped = stripPythonComments(code);
    expect(stripped).not.toContain('top comment');
    expect(stripped).not.toContain('inline comment');
    expect(stripped).toContain('"#python"');
    expect(stripped).toContain("'#FFD43B'");
  });

  it('decodes base64, boolean, and float expected test values cleanly', () => {
    const b64 = Buffer.from('50005000\n50005000', 'utf-8').toString('base64');
    expect(decodeExpectedValue({ type: 'base64', value: b64, inverse: false })).toBe('50005000\n50005000');
    expect(decodeExpectedValue({ type: 'boolean', value: true, inverse: false })).toBe('True');
    expect(decodeExpectedValue({ type: 'boolean', value: false, inverse: false })).toBe('False');
    expect(decodeExpectedValue({ type: 'float', value: 10, inverse: false })).toBe('10.0');
  });

  it('evaluates string, inverse non-empty, and rejects comment-only submissions', () => {
    const tests: LessonTest[] = [
      {
        expected: { type: 'string', value: 'Hello World!\n', inverse: false },
        properties: {},
        description: 'Prints Hello World!',
      },
    ];

    const commentOnly = evaluatePythonTests(tests, 'Hello World!\n', '# print("Hello World!")');
    expect(commentOnly.passed).toBe(false);
    expect(commentOnly.results[0].error).toContain('executable Python code');

    const realRun = evaluatePythonTests(tests, 'Hello World!\n', 'print("Hello World!")');
    expect(realRun.passed).toBe(true);
    expect(realRun.results[0].passed).toBe(true);

    const inverseTests: LessonTest[] = [
      {
        expected: { type: 'string', value: '', inverse: true },
        properties: {},
        description: 'Prints non-empty output',
      },
    ];
    expect(evaluatePythonTests(inverseTests, 'Hello Python!\n', 'print("Hello Python!")').passed).toBe(true);
    const inverseFail = evaluatePythonTests(inverseTests, '', 'x = 1');
    expect(inverseFail.passed).toBe(false);
    expect(inverseFail.results[0].error).toContain('non-empty output');
  });

  it('never falsely passes timeout-skipped tests even when allowRuntimeError is true', async () => {
    const tests: LessonTest[] = [
      {
        expected: { type: 'string', value: 'ok', inverse: false },
        properties: {},
        description: 'test 1',
      },
      {
        expected: { type: 'string', value: '', inverse: false },
        properties: { allowRuntimeError: true },
        description: 'test 2',
      },
    ];

    const fakeTimeoutRunner = async () => ({
      stdout: '',
      stderr: 'Infinite loop detected',
      error: 'Infinite loop detected',
      runtime: 'pyodide' as const,
      durationMs: 4000,
      timedOut: true,
    });

    const { summary } = await runAndEvaluateLessonTests(tests, 'while True: pass', fakeTimeoutRunner);
    expect(summary.passed).toBe(false);
    expect(summary.passedCount).toBe(0);
    expect(summary.results.every((r) => !r.passed)).toBe(true);
  });

  it('executes multi-case tests with distinct stdin, setupCode, callCode, and matchMode in Pyodide', async () => {
    const tests: LessonTest[] = [
      {
        expected: { type: 'string', value: 'status = Calm', inverse: false },
        properties: { setupCode: 'wind = 5' },
        description: 'wind = 5 -> Calm',
      },
      {
        expected: { type: 'string', value: 'status = Gale', inverse: false },
        properties: { setupCode: 'wind = 45' },
        description: 'wind = 45 -> Gale',
      },
    ];

    const goodCode = [
      'if wind < 8:',
      '    status = "Calm"',
      'else:',
      '    status = "Gale"',
      'print(f"status = {status}")',
    ].join('\n');

    const goodRes = await runAndEvaluateLessonTests(tests, goodCode);
    expect(goodRes.summary.passed).toBe(true);
    expect(goodRes.summary.passedCount).toBe(2);

    const cheatRes = await runAndEvaluateLessonTests(tests, 'print("status = Calm")');
    expect(cheatRes.summary.passed).toBe(false);
    expect(cheatRes.summary.passedCount).toBe(1);
  }, 20000);

  it('extracts canonical lesson environment metadata in a single pass', () => {
    const lesson: Lesson = {
      id: 'sample',
      sectionId: 's1',
      chapterIndex: 1,
      chapterTitle: 'Ch 1',
      title: 'Sample',
      body: '',
      task: '',
      hints: [],
      starterCodes: { python: '' },
      solutionCodes: { python: 'x = input()' },
      questions: [],
      tests: [
        {
          expected: { type: 'string', value: 'ok', inverse: false },
          properties: {
            setupCode: 'n1 = 10\nn2 = 20\nop = "+"',
            stdin: 'Alice\n',
            files: { 'notes.txt': 'hello' },
          },
          description: 'sample',
        },
      ],
    };

    const env = getLessonEnvironment(lesson);
    expect(env.knownGlobals).toEqual(['n1', 'n2', 'op']);
    expect(env.fixtureFiles).toEqual(['notes.txt']);
    expect(env.sampleStdin).toBe('Alice\n');
    expect(env.usesStdin).toBe(true);
    expect(env.defaultSetupCode).toBe('n1 = 10\nn2 = 20\nop = "+"');
    expect(env.defaultFiles).toEqual({ 'notes.txt': 'hello' });
  });

  it('allows multiple valid alternative approaches when a lesson has no construct restrictions', async () => {
    const sigmaTests: LessonTest[] = [
      {
        expected: { type: 'integer', value: 0, inverse: false },
        properties: { callCode: 'print(sigma(0))' },
        description: 'sigma(0) == 0',
      },
      {
        expected: { type: 'integer', value: 15, inverse: false },
        properties: { callCode: 'print(sigma(5))' },
        description: 'sigma(5) == 15',
      },
    ];

    const approaches = [
      'def sigma(n):\n    total = 0\n    for i in range(1, n + 1):\n        total += i\n    return total',
      'def sigma(n):\n    total, i = 0, 1\n    while i <= n:\n        total += i\n        i += 1\n    return total',
      'def sigma(n):\n    return sum(range(1, n + 1))',
      'def sigma(n):\n    return n * (n + 1) // 2',
    ];

    for (const code of approaches) {
      const res = await runAndEvaluateLessonTests(sigmaTests, code);
      expect(res.summary.passed).toBe(true);
    }
  }, 20000);

  it('enforces AST constraints against comment cheats, string cheats, and dead-code cheats', async () => {
    const forTests: LessonTest[] = [
      {
        expected: { type: 'string', value: '0\n1\n2', inverse: false },
        properties: { constraints: { requireAst: ['For'] } },
        description: 'Prints 0..2 using a for loop',
      },
    ];

    expect(
      (await runAndEvaluateLessonTests(forTests, 'for i in range(3):\n    print(i)')).summary.passed,
    ).toBe(true);

    const commentCheat = await runAndEvaluateLessonTests(
      forTests,
      '# for i in range(3): print(i)\nprint("0\\n1\\n2")',
    );
    expect(commentCheat.summary.passed).toBe(false);
    expect(commentCheat.summary.results[0].error).toContain('for loop');

    const stringCheat = await runAndEvaluateLessonTests(
      forTests,
      'x = "for i in range(3):"\nprint("0\\n1\\n2")',
    );
    expect(stringCheat.summary.passed).toBe(false);

    const deadCodeCheat = await runAndEvaluateLessonTests(
      forTests,
      'if False:\n    for i in range(3):\n        pass\nprint("0\\n1\\n2")',
    );
    expect(deadCodeCheat.summary.passed).toBe(false);

    const noReverseTests: LessonTest[] = [
      {
        expected: { type: 'string', value: '[3, 2, 1]', inverse: false },
        properties: {
          callCode: 'print(rev([1, 2, 3]))',
          constraints: { forbidCalls: ['reverse', 'reversed'] },
        },
        description: 'Reverses list without reverse/reversed',
      },
    ];

    expect(
      (await runAndEvaluateLessonTests(noReverseTests, 'def rev(lst):\n    return list(reversed(lst))')).summary.passed,
    ).toBe(false);
    expect(
      (await runAndEvaluateLessonTests(noReverseTests, 'def rev(lst):\n    if False: reversed(lst)\n    return lst[::-1]')).summary.passed,
    ).toBe(false);
    expect(
      (
        await runAndEvaluateLessonTests(
          noReverseTests,
          '# Solving without reversed() or .reverse()\ndef rev(lst):\n    return lst[::-1]',
        )
      ).summary.passed,
    ).toBe(true);

    const recTests: LessonTest[] = [
      {
        expected: { type: 'integer', value: 15, inverse: false },
        properties: {
          callCode: 'print(rec_sum(5))',
          constraints: { requireRecursion: true },
        },
        description: 'Sums 1..5 recursively',
      },
    ];

    expect(
      (
        await runAndEvaluateLessonTests(
          recTests,
          'def rec_sum(n):\n    # return n + rec_sum(n - 1)\n    return sum(range(1, n + 1))',
        )
      ).summary.passed,
    ).toBe(false);

    expect(
      (
        await runAndEvaluateLessonTests(
          recTests,
          'def rec_sum(n):\n    return 0 if n <= 0 else n + rec_sum(n - 1)',
        )
      ).summary.passed,
    ).toBe(true);
  }, 20000);
});
