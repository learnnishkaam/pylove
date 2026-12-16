import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getSoundUrl,
  getSoundVolume,
  installButtonSoundListener,
  isSoundEnabled,
  playSound,
  resetSoundStateForTests,
  setSoundEnabled,
  setSoundVolume,
  type SoundEffect,
} from '@/desktop/sound';

const ROOT = resolve(__dirname, '..');

describe('PyLove UI sound system', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSoundStateForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
  });

  it('ships all 5 OGG sound assets in public/sounds/', () => {
    const effects: SoundEffect[] = ['click', 'tick', 'pop', 'success', 'error'];
    for (const effect of effects) {
      const filePath = resolve(ROOT, `public/sounds/${effect}.ogg`);
      expect(existsSync(filePath)).toBe(true);
      expect(statSync(filePath).size).toBeGreaterThan(1000);
      expect(getSoundUrl(effect)).toMatch(new RegExp(`sounds/${effect}\\.ogg$`));
    }
  });

  it('persists enabled state and clamps master volume to [0, 1]', () => {
    expect(isSoundEnabled()).toBe(true);
    expect(getSoundVolume()).toBe(1);

    setSoundEnabled(false);
    expect(isSoundEnabled()).toBe(false);
    setSoundEnabled(true);
    expect(isSoundEnabled()).toBe(true);

    setSoundVolume(0.65);
    expect(getSoundVolume()).toBeCloseTo(0.65);
    setSoundVolume(2.5);
    expect(getSoundVolume()).toBe(1);
    setSoundVolume(-1);
    expect(getSoundVolume()).toBe(0);
  });

  it('invokes native play_ui_sound on Linux Tauri builds with master volume', () => {
    const invoke = vi.fn().mockResolvedValue(undefined);
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = { invoke };
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (X11; Linux x86_64)');

    setSoundVolume(0.75);
    playSound('success');

    expect(invoke).toHaveBeenCalledWith('play_ui_sound', { effect: 'success', volume: 0.75 });
  });

  it('routes button clicks to click, tick, pop, or none according to semantic rules', () => {
    const invoke = vi.fn().mockResolvedValue(undefined);
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = { invoke };
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (X11; Linux x86_64)');

    const uninstall = installButtonSoundListener();
    try {
      const normalBtn = document.createElement('button');
      const backBtn = document.createElement('button');
      backBtn.dataset.sound = 'tick';
      const silentBtn = document.createElement('button');
      silentBtn.dataset.sound = 'none';
      const closeBtn = document.createElement('button');
      closeBtn.setAttribute('aria-label', 'Close settings');
      const tabBtn = document.createElement('button');
      tabBtn.setAttribute('role', 'tab');
      const disabledBtn = document.createElement('button');
      disabledBtn.setAttribute('disabled', 'true');

      document.body.append(normalBtn, backBtn, silentBtn, closeBtn, tabBtn, disabledBtn);

      normalBtn.click();
      backBtn.click();
      silentBtn.click();
      closeBtn.click();
      tabBtn.click();
      disabledBtn.click();

      expect(invoke.mock.calls.map((c) => c[1].effect)).toEqual([
        'click',
        'tick',
        'tick',
        'tick',
      ]);
    } finally {
      uninstall();
      document.body.innerHTML = '';
    }
  });
});
