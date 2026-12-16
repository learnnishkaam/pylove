import { describe, expect, it } from 'vitest';
import { matchStudioShortcut } from '@/studio/shortcuts';

describe('shortcuts', () => {
  it('maps primary studio shortcuts accurately', () => {
    expect(matchStudioShortcut({ key: 'Enter', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false }, false)).toBe('run_tests');
    expect(matchStudioShortcut({ key: 'Enter', ctrlKey: false, metaKey: true, shiftKey: false, altKey: false }, false)).toBe('run_tests');
    expect(matchStudioShortcut({ key: 'Enter', ctrlKey: false, metaKey: false, shiftKey: true, altKey: false }, false)).toBe('run_only');
    expect(matchStudioShortcut({ key: 'ArrowRight', ctrlKey: false, metaKey: false, shiftKey: false, altKey: true }, false)).toBe('next_lesson');
    expect(matchStudioShortcut({ key: 'ArrowLeft', ctrlKey: false, metaKey: false, shiftKey: false, altKey: true }, false)).toBe('prev_lesson');
    expect(matchStudioShortcut({ key: 'h', ctrlKey: false, metaKey: false, shiftKey: false, altKey: true }, false)).toBe('reveal_hint');
    expect(matchStudioShortcut({ key: 'Escape', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }, true)).toBe('close_overlay');
  });

  it('triggers shortcuts modal on ? outside text inputs and ignores ? inside editors/inputs', () => {
    expect(matchStudioShortcut({ key: '?', ctrlKey: false, metaKey: false, shiftKey: true, altKey: false }, false)).toBe('toggle_shortcuts');
    expect(matchStudioShortcut({ key: '?', ctrlKey: false, metaKey: false, shiftKey: true, altKey: false }, true)).toBeNull();
  });
});
