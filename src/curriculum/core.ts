import masterData from '@curriculum/master_curriculum.json';
import levelLessonMapData from '@curriculum/level_lesson_map.json';

export interface TrackMeta {
  id: string;
  title: string;
  source: string;
  lessonCount: number;
  testCount: number;
}

export interface LevelMeta {
  id: string;
  folder: string;
  title: string;
  tagline: string;
  type: 'core' | 'optional_branch' | 'capstone';
  optional: boolean;
  prerequisites: string[];
  recommendedFor: string;
  tracks: TrackMeta[];
}

export interface MasterCurriculum {
  platform: string;
  track: string;
  levelsCount: number;
  coreLevelsCount: number;
  optionalBranchesCount: number;
  tracksCount: number;
  lessonsCount: number;
  testsCount: number;
  levels: LevelMeta[];
}

export type LessonTestExpectedType =
  | 'string'
  | 'base64'
  | 'integer'
  | 'float'
  | 'boolean'
  | 'mixed-array'
  | 'integer-array'
  | 'string-array'
  | 'mixed-dict'
  | 'mixed-tuple';

export interface LessonTestExpected {
  type: LessonTestExpectedType;
  value: string | number | boolean;
  inverse: boolean;
}

export interface LessonCodeConstraints {
  requireAst?: string[];
  requireAnyAst?: string[];
  forbidAst?: string[];
  requireCalls?: string[];
  forbidCalls?: string[];
  requireRecursion?: boolean;
  requireDecorator?: boolean;
  requireTupleSwap?: boolean;
}

export interface LessonTestProperties {
  stdin?: string;
  setupCode?: string;
  callCode?: string;
  files?: Record<string, string>;
  constraints?: LessonCodeConstraints;
  matchMode?: 'exact' | 'contains' | 'unordered_lines';
  allowRuntimeError?: boolean;
  timeoutMs?: number;
  knownGlobals?: string[];
}

export interface LessonTest {
  expected: LessonTestExpected;
  properties?: LessonTestProperties;
  description: string;
}

export interface LessonQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type ProjectType = 'single' | 'series' | 'capstone';
export type ChapterKind = 'lessons' | 'project_series' | 'capstone';

export interface Lesson {
  id: string;
  sectionId: string;
  chapterIndex: number;
  chapterTitle: string;
  title: string;
  body: string;
  task: string;
  hints: string[];
  starterCodes: { python: string };
  solutionCodes: { python: string };
  tests: LessonTest[];
  questions: LessonQuestion[];
  projectType?: ProjectType;
  projectGroupId?: string;
  projectTitle?: string;
  projectStep?: number;
  projectTotalSteps?: number;
}

export interface LessonEnvironment {
  knownGlobals: string[];
  fixtureFiles: string[];
  sampleStdin: string;
  usesStdin: boolean;
  defaultSetupCode?: string;
  defaultFiles?: Record<string, string>;
  defaultTimeoutMs?: number;
}

export interface Chapter {
  index: number;
  title: string;
  lessonCount: number;
  lessonIds: string[];
  chapterKind?: ChapterKind;
  projectGroupId?: string;
  projectTitle?: string;
}

export interface TrackDocument {
  id: string;
  title: string;
  description: string;
  chapters: Chapter[];
  lessons: Record<string, Lesson>;
}

export interface LevelProgress {
  completed: number;
  assisted: number;
  done: number;
  total: number;
  percent: number;
}

const master = masterData as MasterCurriculum;
const levelMap = levelLessonMapData as Record<string, string[]>;

const trackLoaders = import.meta.glob<TrackDocument>('../../curriculum/*/*.json', {
  import: 'default',
});

export function getMasterCurriculum(): MasterCurriculum {
  return master;
}

export function getCoreLevels(): LevelMeta[] {
  return master.levels.filter((lv) => !lv.optional);
}

export function getOptionalBranches(): LevelMeta[] {
  return master.levels.filter((lv) => lv.optional);
}

export function getLevelLessonKeys(levelId: string): string[] {
  return levelMap[levelId] ?? [];
}

export function getLevelProgress(
  levelId: string,
  completedIds: Set<string>,
  assistedIds: Set<string>,
): LevelProgress {
  const keys = getLevelLessonKeys(levelId);
  const total = keys.length;
  let completed = 0;
  let assisted = 0;

  for (const key of keys) {
    if (completedIds.has(key)) {
      completed++;
    } else if (assistedIds.has(key)) {
      assisted++;
    }
  }

  const done = completed + assisted;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return { completed, assisted, done, total, percent };
}

export function formatLevelShortTitle(level: LevelMeta): string {
  return level.title
    .replace(/^Level (\d+):\s*/, 'L$1 · ')
    .replace(/^\[Optional (?:Branch|Capstone)\]\s*/, '');
}

export function countTrackDone(
  completedIds: Set<string>,
  assistedIds: Set<string>,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const key of new Set([...completedIds, ...assistedIds])) {
    const sep = key.indexOf(':');
    if (sep > 0) {
      const trackId = key.slice(0, sep);
      counts.set(trackId, (counts.get(trackId) ?? 0) + 1);
    }
  }
  return counts;
}

export function arePrerequisitesMet(
  level: LevelMeta,
  completedIds: Set<string>,
  assistedIds: Set<string> = new Set(),
): boolean {
  if (level.prerequisites.length === 0) return true;
  return level.prerequisites.every((preId) => {
    const progress = getLevelProgress(preId, completedIds, assistedIds);
    return progress.done > 0;
  });
}

export function findTrackMeta(trackId: string): { level: LevelMeta; track: TrackMeta } | null {
  for (const level of master.levels) {
    const track = level.tracks.find((t) => t.id === trackId);
    if (track) return { level, track };
  }
  return null;
}

export function getLessonKey(trackId: string, lessonId: string): string {
  return `${trackId}:${lessonId}`;
}

export function getEditorDraftKey(trackId: string, lesson: Lesson): string {
  if (lesson.projectType === 'series' && lesson.projectGroupId) {
    return `${trackId}:project:${lesson.projectGroupId}`;
  }
  return getLessonKey(trackId, lesson.id);
}

const SETUP_ASSIGN_RE = /^([A-Za-z_][A-Za-z0-9_]*)\s*(?::[^=]+)?=(?!=)/gm;
const SETUP_DEF_RE = /^(?:def|class)\s+([A-Za-z_][A-Za-z0-9_]*)\b/gm;

/**
 * Extracts all runtime/editor environment metadata for a lesson in a single pass:
 * pre-set global variables, virtual fixture files, sample stdin, and default run options.
 */
export function getLessonEnvironment(lesson: Lesson): LessonEnvironment {
  const globalNames = new Set<string>();
  const fileNames = new Set<string>();

  for (const test of lesson.tests) {
    const props = test.properties;
    if (!props) continue;

    if (props.knownGlobals) {
      for (const name of props.knownGlobals) {
        if (name.trim()) globalNames.add(name.trim());
      }
    }
    if (props.setupCode) {
      for (const match of props.setupCode.matchAll(SETUP_ASSIGN_RE)) {
        globalNames.add(match[1]);
      }
      for (const match of props.setupCode.matchAll(SETUP_DEF_RE)) {
        globalNames.add(match[1]);
      }
    }
    if (props.files) {
      for (const fname of Object.keys(props.files)) {
        fileNames.add(fname);
      }
    }
  }

  const firstProps = lesson.tests[0]?.properties;
  const sampleStdin = firstProps?.stdin ?? '';
  const usesStdin =
    sampleStdin.length > 0 || /\binput\s*\(/.test(lesson.solutionCodes.python ?? '');

  return {
    knownGlobals: [...globalNames].sort(),
    fixtureFiles: [...fileNames].sort(),
    sampleStdin,
    usesStdin,
    defaultSetupCode: firstProps?.setupCode,
    defaultFiles: firstProps?.files,
    defaultTimeoutMs: firstProps?.timeoutMs,
  };
}

export async function loadTrackDocument(source: string): Promise<TrackDocument> {
  const loaderKey = `../../curriculum/${source}`;
  const loader = trackLoaders[loaderKey];
  if (!loader) {
    throw new Error(`Track file not found for source: ${source}`);
  }
  return loader();
}
