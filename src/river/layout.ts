import { line, curveCatmullRom } from 'd3-shape';
import {
  getCoreLevels,
  getOptionalBranches,
  formatLevelShortTitle,
  type LevelMeta,
  type TrackMeta,
} from '@/curriculum/core';

export type RiverFilter = 'all' | 'core' | 'branches';

export type NodeIconKind =
  | 'code'
  | 'list'
  | 'box'
  | 'wrench'
  | 'rocket'
  | 'branch'
  | 'globe'
  | 'layers'
  | 'sparkles'
  | 'shield'
  | 'trophy';

export interface RiverPoint {
  x: number;
  y: number;
}

export interface RiverNode {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  inkOnColor: string;
  level: LevelMeta;
  track: TrackMeta;
  shortLabel: string;
  isCore: boolean;
  icon: NodeIconKind;
  labelPlacement: 'above' | 'below';
}

export interface RiverTributary {
  levelId: string;
  title: string;
  color: string;
  parentColor: string;
  blendStart: RiverPoint;
  blendEnd: RiverPoint;
  path: string;
  branchType: 'optional_branch' | 'capstone';
}

export interface RiverBurrow {
  id: string;
  kind: 'peek' | 'tunnel';
  x: number;
  y: number;
  exitX?: number;
  exitY?: number;
  color: string;
  delaySec: number;
  durationSec: number;
}

export interface RiverSignpost {
  levelId: string;
  label: string;
  x: number;
  y: number;
  color: string;
  inkOnColor: string;
  isOptional: boolean;
  stakeDirection: 'up' | 'down';
}

export interface RiverScenery {
  kind: 'pine' | 'hill' | 'reed' | 'lily' | 'bush' | 'pebble' | 'compass';
  x: number;
  y: number;
  scale: number;
}

export const CORE_WATER_COLOR = '#7DD3FC';

export const RIVER_METRICS = {
  LABEL_GAP: 22,
  PILL_WIDTH: 188,
  PILL_HEIGHT: 30,
  SIGNPOST_WIDTH: 206,
  SIGNPOST_HEIGHT: 30,
  STONE_RING_INSET: 3,
} as const;

export interface RiverLayout {
  worldWidth: number;
  worldHeight: number;
  coreWaterColor: string;
  corePath: string;
  tributaries: RiverTributary[];
  nodes: RiverNode[];
  signposts: RiverSignpost[];
  scenery: RiverScenery[];
  burrows: RiverBurrow[];
}

const WORLD_HEIGHT = 620;

// Cohesive 4-hue Fiction storybook palette (Blue, Mint, Gold, Coral)
// Core River = unified Python Blue; every tributary fork gets a distinct, contrasting solid stream color.
const LEVEL_COLORS: Record<string, { fill: string; ink: string; icon: NodeIconKind }> = {
  level_1_python_fundamentals: { fill: '#2B6CB0', ink: '#FFFFFF', icon: 'code' },
  level_2_collections_and_logic: { fill: '#2B6CB0', ink: '#FFFFFF', icon: 'list' },
  level_3_oop_foundations: { fill: '#2B6CB0', ink: '#FFFFFF', icon: 'box' },
  level_4_everyday_essentials: { fill: '#2B6CB0', ink: '#FFFFFF', icon: 'wrench' },
  branch_a_projects: { fill: '#FB923C', ink: '#111827', icon: 'rocket' },
  branch_b_functional_recursion: { fill: '#34D399', ink: '#111827', icon: 'branch' },
  branch_c_apis_and_data: { fill: '#FFD43B', ink: '#111827', icon: 'globe' },
  branch_d_oop_patterns: { fill: '#FFD43B', ink: '#111827', icon: 'layers' },
  branch_e_modern_python: { fill: '#34D399', ink: '#111827', icon: 'sparkles' },
  branch_f_clean_code: { fill: '#FB923C', ink: '#111827', icon: 'shield' },
  branch_g_interview_prep: { fill: '#2B6CB0', ink: '#FFFFFF', icon: 'trophy' },
};

const SHORT_SIGNPOSTS: Record<string, string> = {
  level_1_python_fundamentals: 'L1 · Core Fundamentals',
  level_2_collections_and_logic: 'L2 · Collections & Logic',
  level_3_oop_foundations: 'L3 · OOP Foundations',
  level_4_everyday_essentials: 'L4 · Everyday Essentials',
  branch_a_projects: 'Hands-On Projects',
  branch_b_functional_recursion: 'Functional & Recursion',
  branch_c_apis_and_data: 'APIs, Time & Data',
  branch_d_oop_patterns: 'Advanced OOP Patterns',
  branch_e_modern_python: 'Modern Python',
  branch_f_clean_code: 'Clean Code & Testing',
  branch_g_interview_prep: 'Interview Capstone',
};

const CURATED_TRACK_LABELS: Record<string, string> = {
  py_fundamentals: 'Core Fundamentals',
  py_string_list_methods: 'String & List Methods',
  py_logic_and_flow: 'Logic & Data Structs',
  py_dictionaries: 'Dictionaries Deep Dive',
  py_dict_tuple_methods: 'Dict & Tuple Methods',
  py_sets: 'Sets & Set Operations',
  py_list_comprehensions: 'List Comprehensions',
  py_oop_foundations: 'OOP Foundations',
  py_exceptions: 'Exception Handling',
  py_file_handling: 'File Handling & OS I/O',
  py_stdlib_essentials: 'Standard Library',
  py_json: 'Working with JSON',
  py_regex: 'Regular Expressions',
  proj_calculator: 'Console Calculator',
  proj_email_validator: 'Email Validator',
  proj_currency_converter: 'Currency Converter',
  proj_password_generator: 'Password Generator',
  proj_register_login: 'Register & Login',
  proj_oop_quiz: 'OOP Quiz Generator',
  py_lambdas: 'Lambda & Higher-Order',
  py_iterators: 'Iterators & itertools',
  py_decorators: 'Python Decorators',
  py_recursion: 'Recursion & Backtrack',
  py_stdlib_types: 'Stdlib Data Types',
  py_http_apis: 'HTTP APIs & requests',
  proj_json_search: 'JSON Search Engine',
  py_oop_patterns: 'OOP & Design Patterns',
  py_generators_context: 'Context Managers',
  py_typing_dataclasses: 'Type Hints & Classes',
  py_testing_logging_async: 'Testing & Async IO',
  py_clean_code: 'Clean Code & SOLID',
  py_interview_series: 'Interview Patterns',
  py_interview_drills: 'Interview Drills',
};

// Generously spaced Core River lane (y = 290..350) with >= 225px horizontal pitch
const CORE_COORDS_BY_LEVEL: Record<string, readonly RiverPoint[]> = {
  level_1_python_fundamentals: [
    { x: 185, y: 320 },
    { x: 415, y: 275 },
  ],
  level_2_collections_and_logic: [
    { x: 660, y: 295 },
    { x: 890, y: 350 },
    { x: 1120, y: 280 },
    { x: 1350, y: 345 },
    { x: 1580, y: 290 },
  ],
  level_3_oop_foundations: [{ x: 1835, y: 315 }],
  level_4_everyday_essentials: [
    { x: 2125, y: 300 },
    { x: 2365, y: 335 },
    { x: 2605, y: 295 },
    { x: 2845, y: 335 },
    { x: 3085, y: 310 },
  ],
};

// Custom Core Signpost coordinates positioned cleanly in open riverbanks
const CORE_SIGNPOST_COORDS: Record<string, RiverPoint> = {
  level_1_python_fundamentals: { x: 185, y: 195 },
  level_2_collections_and_logic: { x: 660, y: 175 },
  level_3_oop_foundations: { x: 1835, y: 195 },
  level_4_everyday_essentials: { x: 2125, y: 218 },
};

interface BranchSpec {
  fork: RiverPoint;
  tangent: RiverPoint;
  points: readonly RiverPoint[];
  labelOffset: RiverPoint;
  stakeDirection: 'up' | 'down';
  nodeLabelPlacement: 'above' | 'below';
  parentLevelId?: string;
  hasContinuation?: boolean;
}

const BRANCH_SPECS: Record<string, BranchSpec> = {
  branch_a_projects: {
    fork: { x: 1835, y: 315 },
    tangent: { x: 1935, y: 270 },
    points: [
      { x: 2085, y: 108 },
      { x: 2315, y: 98 },
      { x: 2545, y: 110 },
      { x: 2775, y: 98 },
      { x: 3005, y: 110 },
      { x: 3235, y: 102 },
    ],
    labelOffset: { x: 2085, y: 34 },
    stakeDirection: 'down',
    nodeLabelPlacement: 'below',
  },
  branch_b_functional_recursion: {
    fork: { x: 1835, y: 315 },
    tangent: { x: 1935, y: 365 },
    points: [
      { x: 2095, y: 505 },
      { x: 2330, y: 520 },
      { x: 2565, y: 502 },
      { x: 2800, y: 518 },
    ],
    labelOffset: { x: 2095, y: 584 },
    stakeDirection: 'up',
    nodeLabelPlacement: 'above',
    hasContinuation: true,
  },
  branch_d_oop_patterns: {
    fork: { x: 2800, y: 518 },
    tangent: { x: 2925, y: 515 },
    points: [{ x: 3065, y: 510 }],
    labelOffset: { x: 3065, y: 584 },
    stakeDirection: 'up',
    nodeLabelPlacement: 'above',
    parentLevelId: 'branch_b_functional_recursion',
  },
  branch_c_apis_and_data: {
    fork: { x: 3085, y: 310 },
    tangent: { x: 3255, y: 260 },
    points: [
      { x: 3505, y: 112 },
      { x: 3740, y: 98 },
      { x: 3975, y: 114 },
    ],
    labelOffset: { x: 3505, y: 34 },
    stakeDirection: 'down',
    nodeLabelPlacement: 'below',
  },
  branch_e_modern_python: {
    fork: { x: 3085, y: 310 },
    tangent: { x: 3240, y: 312 },
    points: [
      { x: 3450, y: 315 },
      { x: 3700, y: 292 },
      { x: 3950, y: 320 },
    ],
    labelOffset: { x: 3450, y: 218 },
    stakeDirection: 'down',
    nodeLabelPlacement: 'below',
    hasContinuation: true,
  },
  branch_f_clean_code: {
    fork: { x: 3085, y: 310 },
    tangent: { x: 3240, y: 380 },
    points: [{ x: 3505, y: 508 }],
    labelOffset: { x: 3505, y: 584 },
    stakeDirection: 'up',
    nodeLabelPlacement: 'above',
  },
  branch_g_interview_prep: {
    fork: { x: 3950, y: 320 },
    tangent: { x: 4075, y: 300 },
    points: [
      { x: 4235, y: 265 },
      { x: 4475, y: 355 },
    ],
    labelOffset: { x: 4235, y: 162 },
    stakeDirection: 'down',
    nodeLabelPlacement: 'below',
    parentLevelId: 'branch_e_modern_python',
  },
};

// Cozy meadow burrows where tiny storybook pythons peek out or slither from hole to hole
const BURROW_CANDIDATES: readonly RiverBurrow[] = [
  { id: 'burrow_start_peek', kind: 'peek', x: 475, y: 495, color: '#FFD43B', delaySec: 0, durationSec: 5.2 },
  { id: 'burrow_l2_tunnel', kind: 'tunnel', x: 1015, y: 122, exitX: 1125, exitY: 122, color: '#2B6CB0', delaySec: 1.1, durationSec: 6.8 },
  { id: 'burrow_mid_peek', kind: 'peek', x: 2235, y: 428, color: '#34D399', delaySec: 0.6, durationSec: 5.6 },
  { id: 'burrow_mid_tunnel', kind: 'tunnel', x: 2620, y: 204, exitX: 2720, exitY: 204, color: '#FB923C', delaySec: 2.0, durationSec: 6.4 },
  { id: 'burrow_delta_peek', kind: 'peek', x: 3630, y: 438, color: '#FFD43B', delaySec: 1.4, durationSec: 5.4 },
  { id: 'burrow_end_tunnel', kind: 'tunnel', x: 4215, y: 502, exitX: 4325, exitY: 502, color: '#2B6CB0', delaySec: 0.4, durationSec: 7.0 },
];

// Lush hand-drawn roughjs storybook scenery across the entire river world
const SCENERY_CANDIDATES: readonly RiverScenery[] = [
  { kind: 'pine', x: 85, y: 155, scale: 1.1 },
  { kind: 'bush', x: 135, y: 455, scale: 0.95 },
  { kind: 'hill', x: 310, y: 500, scale: 1.1 },
  { kind: 'pebble', x: 295, y: 240, scale: 0.9 },
  { kind: 'compass', x: 525, y: 120, scale: 1.0 },
  { kind: 'reed', x: 545, y: 420, scale: 1.0 },
  { kind: 'pine', x: 785, y: 135, scale: 1.0 },
  { kind: 'pine', x: 825, y: 152, scale: 0.78 },
  { kind: 'lily', x: 1005, y: 235, scale: 0.95 },
  { kind: 'hill', x: 1125, y: 510, scale: 1.15 },
  { kind: 'pebble', x: 1235, y: 440, scale: 0.95 },
  { kind: 'pine', x: 1455, y: 135, scale: 1.0 },
  { kind: 'bush', x: 1495, y: 165, scale: 0.85 },
  { kind: 'reed', x: 1695, y: 445, scale: 1.0 },
  { kind: 'lily', x: 1965, y: 395, scale: 0.9 },
  { kind: 'pebble', x: 2245, y: 235, scale: 0.9 },
  { kind: 'bush', x: 2480, y: 215, scale: 0.9 },
  { kind: 'lily', x: 2480, y: 410, scale: 0.95 },
  { kind: 'reed', x: 2855, y: 215, scale: 0.9 },
  { kind: 'pebble', x: 2965, y: 410, scale: 0.9 },
  { kind: 'bush', x: 3295, y: 475, scale: 0.95 },
  { kind: 'hill', x: 3325, y: 545, scale: 0.95 },
  { kind: 'compass', x: 3850, y: 202, scale: 0.88 },
  { kind: 'pine', x: 3745, y: 515, scale: 1.05 },
  { kind: 'pine', x: 3790, y: 530, scale: 0.8 },
  { kind: 'hill', x: 3890, y: 530, scale: 1.1 },
  { kind: 'reed', x: 4085, y: 445, scale: 1.0 },
  { kind: 'pine', x: 4145, y: 110, scale: 1.05 },
  { kind: 'lily', x: 4345, y: 470, scale: 0.95 },
  { kind: 'bush', x: 4455, y: 185, scale: 0.95 },
  { kind: 'hill', x: 4595, y: 515, scale: 1.0 },
];

const spline = line<RiverPoint>()
  .x((d) => d.x)
  .y((d) => d.y)
  .curve(curveCatmullRom.alpha(0.5));

const layoutCache = new Map<RiverFilter, RiverLayout>();

function shortenTitle(track: TrackMeta): string {
  const curated = CURATED_TRACK_LABELS[track.id];
  if (curated) return curated;
  return track.title
    .replace(/^Project:\s*/i, '')
    .replace(/^Built-in\s+/i, '')
    .replace(/^Python\s+/i, '')
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
    .slice(0, 24);
}

export function buildRiverLayout(filter: RiverFilter = 'all'): RiverLayout {
  const cached = layoutCache.get(filter);
  if (cached) return cached;

  const coreLevels = getCoreLevels();
  const branches = getOptionalBranches();

  const nodes: RiverNode[] = [];
  const tributaries: RiverTributary[] = [];
  const signposts: RiverSignpost[] = [];

  const includeCore = filter !== 'branches';
  const includeBranches = filter !== 'core';

  const corePoints: RiverPoint[] = [];

  if (includeCore) {
    corePoints.push({ x: 30, y: 332 });
    for (const lv of coreLevels) {
      const style = LEVEL_COLORS[lv.id] ?? { fill: '#2B6CB0', ink: '#FFFFFF', icon: 'code' as const };
      const pts = CORE_COORDS_BY_LEVEL[lv.id] ?? [];

      if (pts.length > 0) {
        const spCoord = CORE_SIGNPOST_COORDS[lv.id] ?? { x: pts[0].x, y: pts[0].y - 115 };
        signposts.push({
          levelId: lv.id,
          label: SHORT_SIGNPOSTS[lv.id] ?? formatLevelShortTitle(lv),
          x: spCoord.x,
          y: spCoord.y,
          color: style.fill,
          inkOnColor: style.ink,
          isOptional: false,
          stakeDirection: 'down',
        });
      }

      lv.tracks.forEach((track, idx) => {
        const pt = pts[idx] ?? { x: 185 + idx * 230, y: 315 };
        corePoints.push(pt);
        nodes.push({
          id: track.id,
          x: pt.x,
          y: pt.y,
          radius: 35,
          color: style.fill,
          inkOnColor: style.ink,
          level: lv,
          track,
          shortLabel: shortenTitle(track),
          isCore: true,
          icon: style.icon,
          labelPlacement: 'below',
        });
      });
    }

    // Only extend a finishing tail when core is viewed standalone; otherwise the eastern delta flows directly out of L4
    if (!includeBranches && corePoints.length > 0) {
      const lastCore = corePoints[corePoints.length - 1];
      corePoints.push({ x: lastCore.x + 150, y: lastCore.y });
    }
  }

  const xShift = includeCore ? 0 : -1910;

  if (includeBranches) {
    for (const br of branches) {
      const spec = BRANCH_SPECS[br.id];
      if (!spec) continue;
      const style = LEVEL_COLORS[br.id] ?? { fill: '#2B6CB0', ink: '#FFFFFF', icon: 'branch' as const };
      const shiftedFork = { x: Math.max(50, spec.fork.x + xShift), y: spec.fork.y };
      const shiftedTangent = { x: Math.max(95, spec.tangent.x + xShift), y: spec.tangent.y };
      const shiftedPts = spec.points.map((p) => ({ x: p.x + xShift, y: p.y }));
      const pathPoints = includeCore ? [shiftedFork, shiftedTangent, ...shiftedPts] : shiftedPts;
      const tail = shiftedPts[shiftedPts.length - 1];
      const fullPts = spec.hasContinuation
        ? pathPoints
        : [...pathPoints, { x: tail.x + 90, y: tail.y }];

      const firstTarget = shiftedPts[0] ?? shiftedTangent;
      const dx = firstTarget.x - shiftedFork.x;
      const dy = firstTarget.y - shiftedFork.y;
      const dist = Math.hypot(dx, dy);
      // Compact watercolor blend right at the river fork mouth (<= 135px, at most half the span)
      const ratio = dist > 0 ? Math.min(0.45, 135 / dist) : 0.45;
      const blendEnd: RiverPoint = {
        x: Math.round(shiftedFork.x + dx * ratio),
        y: Math.round(shiftedFork.y + dy * ratio),
      };

      const resolvedParentColor = spec.parentLevelId
        ? (LEVEL_COLORS[spec.parentLevelId]?.fill ?? CORE_WATER_COLOR)
        : CORE_WATER_COLOR;

      tributaries.push({
        levelId: br.id,
        title: formatLevelShortTitle(br),
        color: style.fill,
        parentColor: includeCore ? resolvedParentColor : style.fill,
        blendStart: shiftedFork,
        blendEnd,
        path: spline(fullPts) ?? '',
        branchType: br.type === 'capstone' ? 'capstone' : 'optional_branch',
      });

      signposts.push({
        levelId: br.id,
        label: SHORT_SIGNPOSTS[br.id] ?? formatLevelShortTitle(br),
        x: spec.labelOffset.x + xShift,
        y: spec.labelOffset.y,
        color: style.fill,
        inkOnColor: style.ink,
        isOptional: true,
        stakeDirection: spec.stakeDirection,
      });

      br.tracks.forEach((track, idx) => {
        const pt = shiftedPts[idx] ?? { x: shiftedPts[0].x + idx * 230, y: shiftedPts[0].y };
        nodes.push({
          id: track.id,
          x: pt.x,
          y: pt.y,
          radius: 32,
          color: style.fill,
          inkOnColor: style.ink,
          level: br,
          track,
          shortLabel: shortenTitle(track),
          isCore: false,
          icon: style.icon,
          labelPlacement: spec.nodeLabelPlacement,
        });
      });
    }
  }

  const maxX = nodes.reduce((acc, n) => Math.max(acc, n.x), 900);
  const worldWidth = maxX + 260;

  const scenery = SCENERY_CANDIDATES
    .map((s) => ({ ...s, x: s.x + (includeCore ? 0 : xShift) }))
    .filter((s) => s.x > 40 && s.x < worldWidth - 40);

  const burrows = BURROW_CANDIDATES
    .map((b) => ({
      ...b,
      x: b.x + (includeCore ? 0 : xShift),
      exitX: b.exitX !== undefined ? b.exitX + (includeCore ? 0 : xShift) : undefined,
    }))
    .filter((b) => b.x > 50 && (b.exitX ?? b.x) < worldWidth - 50);

  const built: RiverLayout = {
    worldWidth,
    worldHeight: WORLD_HEIGHT,
    coreWaterColor: CORE_WATER_COLOR,
    corePath: corePoints.length >= 2 ? (spline(corePoints) ?? '') : '',
    tributaries,
    nodes,
    signposts,
    scenery,
    burrows,
  };

  layoutCache.set(filter, built);
  return built;
}
