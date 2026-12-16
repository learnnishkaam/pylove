import { describe, expect, it } from 'vitest';
import {
  getMasterCurriculum,
  getLevelLessonKeys,
  getLessonEnvironment,
  loadTrackDocument,
} from '@/curriculum/core';
import { runAndEvaluateLessonTests } from '@/python/validator/validator';

const PROSE_RULES: Array<[string, RegExp]> = [
  ['em_or_en_dash', /[—–]| -- /],
  ['curly_quotes', /[“”‘’]/],
  ['decorative_emoji', /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u],
  ['todo_in_prose', /\b(?:TODO|FIXME|qwerty12345)\b/],
  ['not_only_or_serves_as', /\b(?:not only\b.{1,80}\bbut also|serves as)\b/i],
];

function stripCodeBlocks(html: string): string {
  return html
    .replace(/<pre[^>]*>[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<code[^>]*>[\s\S]*?<\/code>/gi, ' ');
}

describe('full curriculum production verification (Pyodide WASM)', () => {
  it('executes every tested lesson solution across all 33 tracks in Pyodide with 100% pass rate and 0 starter false-passes', async () => {
    const master = getMasterCurriculum();
    let totalLessons = 0;
    let testedLessons = 0;
    let totalTests = 0;
    const solutionFailures: string[] = [];
    const starterFalsePasses: string[] = [];
    const metadataIssues: string[] = [];
    const proseIssues: string[] = [];
    const stubIssues: string[] = [];

    for (const lv of master.levels) {
      const expectedKeys: string[] = [];

      for (const tr of lv.tracks) {
        const doc = await loadTrackDocument(tr.source);
        const orderedIds = doc.chapters.flatMap((ch) => ch.lessonIds);

        if (orderedIds.length !== tr.lessonCount) {
          metadataIssues.push(`${tr.id}: lessonCount=${tr.lessonCount} != actual=${orderedIds.length}`);
        }

        let trackTests = 0;
        for (const lid of orderedIds) {
          expectedKeys.push(`${tr.id}:${lid}`);
          const les = doc.lessons[lid];
          totalLessons++;

          if (!les) {
            metadataIssues.push(`${tr.id}:${lid} missing from lessons map`);
            continue;
          }

          const sol = les.solutionCodes?.python ?? '';
          const starter = les.starterCodes?.python ?? '';

          if (sol.includes('self.ready = True')) {
            stubIssues.push(`${tr.id}:${lid}`);
          }

          for (const [fname, raw] of [
            ['title', les.title],
            ['body', les.body],
            ['task', les.task],
          ] as const) {
            const plain = stripCodeBlocks(raw ?? '');
            for (const [ruleName, rx] of PROSE_RULES) {
              if (rx.test(plain)) {
                proseIssues.push(`${tr.id}:${lid}.${fname} [${ruleName}]`);
              }
            }
          }

          const tests = les.tests ?? [];
          trackTests += tests.length;
          totalTests += tests.length;

          if (tests.length === 0) continue;
          testedLessons++;

          // Verify solution passes 100% of lesson tests in real Pyodide WASM
          const solResult = await runAndEvaluateLessonTests(tests, sol);
          if (!solResult.summary.passed) {
            const firstFail = solResult.summary.results.find((r) => !r.passed);
            solutionFailures.push(
              `${tr.id}:${lid} (${solResult.summary.passedCount}/${solResult.summary.totalCount}) -> ${firstFail?.error ?? 'failed'}`,
            );
          }

          // Verify untouched starter code does not trivially pass all tests
          if (starter.trim().length > 0) {
            const starterResult = await runAndEvaluateLessonTests(tests, starter);
            if (starterResult.summary.passed) {
              starterFalsePasses.push(`${tr.id}:${lid}`);
            }
          }

          // Verify lesson environment extraction is deterministic and non-throwing
          const env = getLessonEnvironment(les);
          expect(Array.isArray(env.knownGlobals)).toBe(true);
        }

        if (trackTests !== tr.testCount) {
          metadataIssues.push(`${tr.id}: testCount=${tr.testCount} != actual=${trackTests}`);
        }
      }

      const mappedKeys = getLevelLessonKeys(lv.id);
      if (mappedKeys.length !== expectedKeys.length) {
        metadataIssues.push(`level_lesson_map[${lv.id}] length=${mappedKeys.length} != ${expectedKeys.length}`);
      }
    }

    expect(metadataIssues).toEqual([]);
    expect(stubIssues).toEqual([]);
    expect(proseIssues).toEqual([]);
    expect(solutionFailures).toEqual([]);
    expect(starterFalsePasses).toEqual([]);
    expect(totalLessons).toBe(master.lessonsCount);
    expect(totalTests).toBe(master.testsCount);
    expect(testedLessons).toBe(596);
    expect(totalTests).toBeGreaterThanOrEqual(2000);
  }, 60000);
});
