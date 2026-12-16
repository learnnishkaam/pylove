export type StudioAction =
  | 'run_tests'
  | 'run_only'
  | 'next_lesson'
  | 'prev_lesson'
  | 'reveal_hint'
  | 'zoom_in'
  | 'zoom_out'
  | 'zoom_reset'
  | 'toggle_shortcuts'
  | 'close_overlay';

export interface KeyEventLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

export const EDITOR_FONT_SIZE = {
  min: 10,
  max: 28,
  default: 14,
  presets: [13, 14, 16, 18] as const,
} as const;

export const STUDIO_SHORTCUT_DOCS: ReadonlyArray<{ keys: readonly string[]; desc: string }> = [
  { keys: ['Ctrl', 'Enter'], desc: 'Run Python code and check all tests' },
  { keys: ['Shift', 'Enter'], desc: 'Run Python code to console only' },
  { keys: ['Alt', 'Right'], desc: 'Go to next lesson' },
  { keys: ['Alt', 'Left'], desc: 'Go to previous lesson' },
  { keys: ['Alt', 'H'], desc: 'Reveal next hint' },
  { keys: ['Ctrl', '+ / - / 0'], desc: 'Zoom editor font size up, down, or reset' },
  { keys: ['?'], desc: 'Toggle settings & shortcuts' },
  { keys: ['Esc'], desc: 'Close modal or unfocus editor' },
];

export function matchStudioShortcut(
  event: KeyEventLike,
  isTypingTarget: boolean,
): StudioAction | null {
  const mod = event.ctrlKey || event.metaKey;

  if (event.key === 'Escape') {
    return 'close_overlay';
  }

  if (mod && event.key === 'Enter') {
    return 'run_tests';
  }

  if (mod && (event.key === '+' || event.key === '=')) {
    return 'zoom_in';
  }

  if (mod && (event.key === '-' || event.key === '_')) {
    return 'zoom_out';
  }

  if (mod && event.key === '0') {
    return 'zoom_reset';
  }

  if (!mod && event.shiftKey && event.key === 'Enter') {
    return 'run_only';
  }

  if (event.altKey && event.key === 'ArrowRight') {
    return 'next_lesson';
  }

  if (event.altKey && event.key === 'ArrowLeft') {
    return 'prev_lesson';
  }

  if (event.altKey && event.key.toLowerCase() === 'h') {
    return 'reveal_hint';
  }

  if (event.key === '?' && !isTypingTarget) {
    return 'toggle_shortcuts';
  }

  return null;
}
