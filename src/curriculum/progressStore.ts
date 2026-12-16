export type LessonStatus = 'not_started' | 'assisted' | 'completed';

export interface PersistedProgress {
  completedIds: string[];
  assistedIds: string[];
  drafts: Record<string, string>;
}

export interface ProgressStore {
  getDraft(lessonKey: string, starterCode: string): string;
  saveDraft(lessonKey: string, code: string): void;
  resetDraft(lessonKey: string): void;
  markCompleted(lessonKey: string): void;
  markAssisted(lessonKey: string): void;
  getStatus(lessonKey: string): LessonStatus;
  getCompletedSet(): Set<string>;
  getAssistedSet(): Set<string>;
  getDraftCount(): number;
  exportJson(): string;
  importJson(raw: string): boolean;
  resetAll(): void;
}

const DEFAULT_STORAGE_KEY = 'pylove_progress_v1';

function readPersisted(storageKey: string): PersistedProgress {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { completedIds: [], assistedIds: [], drafts: {} };
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      assistedIds: Array.isArray(parsed.assistedIds) ? parsed.assistedIds : [],
      drafts: parsed.drafts && typeof parsed.drafts === 'object' ? parsed.drafts : {},
    };
  } catch {
    return { completedIds: [], assistedIds: [], drafts: {} };
  }
}

export function createProgressStore(storageKey: string = DEFAULT_STORAGE_KEY): ProgressStore {
  const initial = readPersisted(storageKey);
  const completed = new Set<string>(initial.completedIds);
  const assisted = new Set<string>(initial.assistedIds);
  // Enforce invariant: completed and assisted sets are always disjoint
  for (const id of completed) {
    assisted.delete(id);
  }
  const drafts: Record<string, string> = { ...initial.drafts };

  function persist(): void {
    try {
      const payload: PersistedProgress = {
        completedIds: Array.from(completed),
        assistedIds: Array.from(assisted),
        drafts,
      };
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }

  return {
    getDraft(lessonKey: string, starterCode: string): string {
      return Object.prototype.hasOwnProperty.call(drafts, lessonKey)
        ? drafts[lessonKey]
        : starterCode;
    },

    saveDraft(lessonKey: string, code: string): void {
      drafts[lessonKey] = code;
      persist();
    },

    resetDraft(lessonKey: string): void {
      delete drafts[lessonKey];
      persist();
    },

    markCompleted(lessonKey: string): void {
      assisted.delete(lessonKey);
      completed.add(lessonKey);
      persist();
    },

    markAssisted(lessonKey: string): void {
      if (!completed.has(lessonKey)) {
        assisted.add(lessonKey);
        persist();
      }
    },

    getStatus(lessonKey: string): LessonStatus {
      if (completed.has(lessonKey)) return 'completed';
      if (assisted.has(lessonKey)) return 'assisted';
      return 'not_started';
    },

    getCompletedSet(): Set<string> {
      return new Set(completed);
    },

    getAssistedSet(): Set<string> {
      return new Set(assisted);
    },

    getDraftCount(): number {
      return Object.keys(drafts).length;
    },

    exportJson(): string {
      const payload: PersistedProgress = {
        completedIds: Array.from(completed),
        assistedIds: Array.from(assisted),
        drafts: { ...drafts },
      };
      return JSON.stringify(payload, null, 2);
    },

    importJson(raw: string): boolean {
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
        const obj = parsed as Partial<PersistedProgress>;
        if (
          !Array.isArray(obj.completedIds) &&
          !Array.isArray(obj.assistedIds) &&
          (!obj.drafts || typeof obj.drafts !== 'object' || Array.isArray(obj.drafts))
        ) {
          return false;
        }

        const nextCompleted = Array.isArray(obj.completedIds)
          ? obj.completedIds.filter((id): id is string => typeof id === 'string')
          : [];
        const nextAssisted = Array.isArray(obj.assistedIds)
          ? obj.assistedIds.filter((id): id is string => typeof id === 'string')
          : [];
        const nextDrafts: Record<string, string> = {};
        if (obj.drafts && typeof obj.drafts === 'object' && !Array.isArray(obj.drafts)) {
          for (const [k, v] of Object.entries(obj.drafts)) {
            if (typeof v === 'string') nextDrafts[k] = v;
          }
        }

        completed.clear();
        assisted.clear();
        for (const k of Object.keys(drafts)) delete drafts[k];

        for (const id of nextCompleted) completed.add(id);
        for (const id of nextAssisted) {
          if (!completed.has(id)) assisted.add(id);
        }
        Object.assign(drafts, nextDrafts);

        persist();
        return true;
      } catch {
        return false;
      }
    },

    resetAll(): void {
      completed.clear();
      assisted.clear();
      for (const k of Object.keys(drafts)) delete drafts[k];
      persist();
    },
  };
}
