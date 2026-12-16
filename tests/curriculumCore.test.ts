import { describe, expect, it } from 'vitest';
import {
  getCoreLevels,
  getOptionalBranches,
  getLevelProgress,
  countTrackDone,
  arePrerequisitesMet,
  findTrackMeta,
  getMasterCurriculum,
  getEditorDraftKey,
  loadTrackDocument,
  type Lesson,
} from '@/curriculum/core';

describe('curriculumCore', () => {
  it('separates 4 core levels and 7 optional/capstone branches from master_curriculum.json', () => {
    const master = getMasterCurriculum();
    expect(master.platform).toBe('PyLove');
    expect(getCoreLevels()).toHaveLength(4);
    expect(getOptionalBranches()).toHaveLength(7);
  });

  it('computes honest level progress from real lesson IDs without rounding drift', () => {
    const empty = getLevelProgress('level_1_python_fundamentals', new Set(), new Set());
    expect(empty.total).toBeGreaterThan(80);
    expect(empty.completed).toBe(0);
    expect(empty.assisted).toBe(0);
    expect(empty.percent).toBe(0);

    const withOne = getLevelProgress(
      'level_1_python_fundamentals',
      new Set(['py_fundamentals:the_language']),
      new Set(['py_fundamentals:hello_world']),
    );
    expect(withOne.completed).toBe(1);
    expect(withOne.assisted).toBe(1);
    expect(withOne.done).toBe(2);
    expect(withOne.percent).toBe(Math.round((2 / withOne.total) * 100));
  });

  it('checks prerequisite readiness while keeping branches non-compulsory', () => {
    const l1 = getCoreLevels()[0];
    expect(arePrerequisitesMet(l1, new Set())).toBe(true);

    const branchA = getOptionalBranches().find((b) => b.id === 'branch_a_projects')!;
    expect(arePrerequisitesMet(branchA, new Set())).toBe(false);
  });

  it('finds track metadata and parent level by track id', () => {
    const hit = findTrackMeta('py_stdlib_essentials');
    expect(hit).not.toBeNull();
    expect(hit?.level.id).toBe('level_4_everyday_essentials');
    expect(hit?.track.lessonCount).toBe(15);
  });

  it('indexes completed and assisted counts per track in a single pass without double counting', () => {
    const counts = countTrackDone(
      new Set(['py_fundamentals:a', 'py_fundamentals:b', 'py_stdlib_essentials:x']),
      new Set(['py_fundamentals:b', 'py_fundamentals:c']),
    );
    expect(counts.get('py_fundamentals')).toBe(3);
    expect(counts.get('py_stdlib_essentials')).toBe(1);
    expect(counts.get('unknown_track')).toBeUndefined();
  });

  it('uses lesson-specific draft keys for standalone lessons and shared keys for multi-lesson project series', () => {
    const baseLesson: Lesson = {
      id: 'step_1',
      sectionId: 's1',
      chapterIndex: 1,
      chapterTitle: 'Chapter 1',
      title: 'Step 1',
      body: '',
      task: '',
      hints: [],
      starterCodes: { python: '' },
      solutionCodes: { python: '' },
      tests: [],
      questions: [],
    };

    expect(getEditorDraftKey('py_fundamentals', baseLesson)).toBe('py_fundamentals:step_1');
    expect(getEditorDraftKey('py_fundamentals', { ...baseLesson, projectType: 'single' })).toBe(
      'py_fundamentals:step_1',
    );
    expect(getEditorDraftKey('py_fundamentals', { ...baseLesson, projectType: 'capstone' })).toBe(
      'py_fundamentals:step_1',
    );

    const seriesStep1: Lesson = {
      ...baseLesson,
      id: 'step_1',
      projectType: 'series',
      projectGroupId: 'expense_tracker',
    };
    const seriesStep2: Lesson = {
      ...baseLesson,
      id: 'step_2',
      projectType: 'series',
      projectGroupId: 'expense_tracker',
    };
    expect(getEditorDraftKey('py_fundamentals', seriesStep1)).toBe(
      'py_fundamentals:project:expense_tracker',
    );
    expect(getEditorDraftKey('py_fundamentals', seriesStep2)).toBe(
      getEditorDraftKey('py_fundamentals', seriesStep1),
    );
  });

  it('contains zero generic Recap/Challenge/Problem/Practice titles and gives every module at least one project', async () => {
    const master = getMasterCurriculum();
    let singleCount = 0;
    let seriesCount = 0;
    let capstoneCount = 0;

    for (const lv of master.levels) {
      for (const tr of lv.tracks) {
        const doc = await loadTrackDocument(tr.source);
        let trackProjects = 0;
        for (const ch of doc.chapters) {
          expect(ch.title.toLowerCase()).not.toContain('recap');
          expect(ch.lessonCount).toBe(ch.lessonIds.length);
          const seenTitles = new Set<string>();
          for (const lid of ch.lessonIds) {
            const title = doc.lessons[lid].title;
            expect(seenTitles.has(title)).toBe(false);
            seenTitles.add(title);
          }
        }
        for (const les of Object.values(doc.lessons)) {
          expect(les.title).not.toMatch(/\b(recap|challenge|problem|practice)\b/i);
          if (!les.projectType) {
            expect(les.title).not.toMatch(/\b(project overview|game overview|everything together|display menu)\b/i);
          }
          if (les.projectType === 'single') {
            singleCount++;
            trackProjects++;
          } else if (les.projectType === 'series') {
            expect(les.projectGroupId).toBeTruthy();
            expect(les.projectStep).toBeGreaterThan(0);
            expect(les.projectTotalSteps).toBeGreaterThan(1);
            seriesCount++;
            trackProjects++;
          } else if (les.projectType === 'capstone') {
            capstoneCount++;
            trackProjects++;
          }
        }
        expect(trackProjects).toBeGreaterThan(0);
      }
    }

    expect(singleCount).toBeGreaterThanOrEqual(50);
    expect(seriesCount).toBeGreaterThanOrEqual(120);
    expect(capstoneCount).toBeGreaterThanOrEqual(30);
  });
});
