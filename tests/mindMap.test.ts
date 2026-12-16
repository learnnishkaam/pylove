import { describe, expect, it } from 'vitest';
import { getMasterCurriculum } from '@/curriculum/core';
import { buildMindMapMarkdown, handleMindMapKeyZoom, handleMindMapWheelZoom } from '@/curriculum/mindMap';
import { getMindMapForModule } from '@/curriculum/pythonMindMaps';

describe('pythonMindMaps & mindMap helpers', () => {
  it('resolves a domain-specific mind map with valid markdown for every curriculum module', () => {
    const master = getMasterCurriculum();
    const seenIds = new Set<string>();

    for (const lv of master.levels) {
      for (const tr of lv.tracks) {
        const cfg = getMindMapForModule(lv.id, tr.id);
        expect(cfg.categories.length).toBeGreaterThan(0);
        const md = buildMindMapMarkdown(cfg);
        expect(md).toContain(cfg.rootTitle.replace(/&/g, '&amp;'));
        expect(md).toContain('## ');
        expect(md).toContain('### ');
        seenIds.add(cfg.id);
      }
    }

    expect(seenIds.size).toBe(7);
  });

  it('handles Ctrl/Meta wheel and keyboard zoom actions cleanly', () => {
    let lastFactor = 1;
    let fitted = false;

    const wheelHandled = handleMindMapWheelZoom(
      {
        ctrlKey: true,
        metaKey: false,
        deltaY: -100,
        preventDefault: () => {},
        stopPropagation: () => {},
      },
      (f) => {
        lastFactor = f;
      },
    );
    expect(wheelHandled).toBe(true);
    expect(lastFactor).toBeGreaterThan(1);

    const keyReset = handleMindMapKeyZoom(
      {
        ctrlKey: true,
        metaKey: false,
        key: '0',
        preventDefault: () => {},
        stopPropagation: () => {},
      },
      {
        fit: () => {
          fitted = true;
        },
      },
    );
    expect(keyReset).toBe(true);
    expect(fitted).toBe(true);
  });
});
