import { createProgressStore, type LessonStatus, type ProgressStore } from './progressStore';

export interface ReactiveProgress {
  readonly completedIds: Set<string>;
  readonly assistedIds: Set<string>;
  readonly totalDone: number;
  readonly draftCount: number;
  getDraft(lessonKey: string, starterCode: string): string;
  saveDraft(lessonKey: string, code: string): void;
  resetDraft(lessonKey: string): void;
  markCompleted(lessonKey: string): void;
  markAssisted(lessonKey: string): void;
  getStatus(lessonKey: string): LessonStatus;
  exportJson(): string;
  importJson(raw: string): boolean;
  resetAll(): void;
}

/**
 * Svelte 5 reactive facade over ProgressStore.
 * Separates completion status updates from draft writes, and keeps getDraft()
 * non-reactive so editor keystrokes never re-trigger lesson-load effects.
 */
export function createReactiveProgress(storageKey?: string): ReactiveProgress {
  const store: ProgressStore = createProgressStore(storageKey);
  let statusVersion = $state(0);
  let draftVersion = $state(0);

  return {
    get completedIds(): Set<string> {
      void statusVersion;
      return store.getCompletedSet();
    },
    get assistedIds(): Set<string> {
      void statusVersion;
      return store.getAssistedSet();
    },
    get totalDone(): number {
      void statusVersion;
      return store.getCompletedSet().size + store.getAssistedSet().size;
    },
    get draftCount(): number {
      void draftVersion;
      return store.getDraftCount();
    },
    getDraft(lessonKey: string, starterCode: string): string {
      return store.getDraft(lessonKey, starterCode);
    },
    saveDraft(lessonKey: string, code: string): void {
      store.saveDraft(lessonKey, code);
      draftVersion++;
    },
    resetDraft(lessonKey: string): void {
      store.resetDraft(lessonKey);
      draftVersion++;
    },
    markCompleted(lessonKey: string): void {
      store.markCompleted(lessonKey);
      statusVersion++;
    },
    markAssisted(lessonKey: string): void {
      store.markAssisted(lessonKey);
      statusVersion++;
    },
    getStatus(lessonKey: string): LessonStatus {
      void statusVersion;
      return store.getStatus(lessonKey);
    },
    exportJson(): string {
      void statusVersion;
      void draftVersion;
      return store.exportJson();
    },
    importJson(raw: string): boolean {
      const ok = store.importJson(raw);
      if (ok) {
        statusVersion++;
        draftVersion++;
      }
      return ok;
    },
    resetAll(): void {
      store.resetAll();
      statusVersion++;
      draftVersion++;
    },
  };
}
