import { beforeEach, describe, expect, it } from 'vitest';
import { createProgressStore } from '@/curriculum/progressStore';

describe('progressStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('preserves per-lesson drafts independently so navigating back never overwrites earlier lessons', () => {
    const store = createProgressStore('pylove_test_progress');
    store.saveDraft('py_fundamentals:hello_world', 'print("Hello World!")');
    store.saveDraft('py_fundamentals:comments', '# my comment\nprint("ok")');

    expect(store.getDraft('py_fundamentals:hello_world', 'starter')).toBe('print("Hello World!")');
    expect(store.getDraft('py_fundamentals:comments', 'starter')).toBe('# my comment\nprint("ok")');
    expect(store.getDraft('py_fundamentals:numbers', 'x = 1')).toBe('x = 1');
  });

  it('tracks independent completion separately from assisted completion', () => {
    const store = createProgressStore('pylove_test_progress');
    store.markCompleted('py_fundamentals:hello_world');
    expect(store.getStatus('py_fundamentals:hello_world')).toBe('completed');

    store.markAssisted('py_fundamentals:comments');
    expect(store.getStatus('py_fundamentals:comments')).toBe('assisted');

    // Completing independently later upgrades assisted -> completed
    store.markCompleted('py_fundamentals:comments');
    expect(store.getStatus('py_fundamentals:comments')).toBe('completed');
  });

  it('resets a lesson draft back to starter code and persists across reload', () => {
    const store = createProgressStore('pylove_test_progress');
    store.saveDraft('py_fundamentals:hello_world', 'print("draft")');
    store.resetDraft('py_fundamentals:hello_world');
    expect(store.getDraft('py_fundamentals:hello_world', 'print("")')).toBe('print("")');

    store.markCompleted('py_fundamentals:hello_world');
    const reloaded = createProgressStore('pylove_test_progress');
    expect(reloaded.getStatus('py_fundamentals:hello_world')).toBe('completed');
  });

  it('enforces disjoint completed and assisted sets even when persisted data overlaps', () => {
    localStorage.setItem(
      'pylove_test_overlap',
      JSON.stringify({
        completedIds: ['py_fundamentals:a'],
        assistedIds: ['py_fundamentals:a', 'py_fundamentals:b'],
        drafts: {},
      }),
    );
    const store = createProgressStore('pylove_test_overlap');
    expect(store.getCompletedSet().has('py_fundamentals:a')).toBe(true);
    expect(store.getAssistedSet().has('py_fundamentals:a')).toBe(false);
    expect(store.getAssistedSet().has('py_fundamentals:b')).toBe(true);
  });

  it('exports, imports, and resets progress cleanly via JSON backup helpers', () => {
    const store = createProgressStore('pylove_test_backup');
    store.markCompleted('py_fundamentals:hello_world');
    store.markAssisted('py_fundamentals:comments');
    store.saveDraft('py_fundamentals:numbers', 'x = 42');
    expect(store.getDraftCount()).toBe(1);

    const exported = store.exportJson();
    store.resetAll();
    expect(store.getCompletedSet().size).toBe(0);
    expect(store.getAssistedSet().size).toBe(0);
    expect(store.getDraftCount()).toBe(0);

    expect(store.importJson('not json')).toBe(false);
    expect(store.importJson('{}')).toBe(false);
    expect(store.importJson(exported)).toBe(true);
    expect(store.getStatus('py_fundamentals:hello_world')).toBe('completed');
    expect(store.getStatus('py_fundamentals:comments')).toBe('assisted');
    expect(store.getDraft('py_fundamentals:numbers', 'x = 0')).toBe('x = 42');
  });
});
