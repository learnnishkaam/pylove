import { describe, expect, it } from 'vitest';
import { buildRiverLayout, RIVER_METRICS, type RiverLayout } from '@/river/layout';

interface Rect {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function rectsOverlap(a: Rect, b: Rect, pad: number = 4): boolean {
  return (
    a.left - pad < b.right &&
    a.right + pad > b.left &&
    a.top - pad < b.bottom &&
    a.bottom + pad > b.top
  );
}

function assertZeroCollisions(layout: RiverLayout) {
  const boxes: Rect[] = [];

  for (const node of layout.nodes) {
    expect(node.x).toBeGreaterThan(0);
    expect(node.x).toBeLessThan(layout.worldWidth);
    expect(node.y).toBeGreaterThanOrEqual(80);
    expect(node.y).toBeLessThanOrEqual(layout.worldHeight - 80);

    boxes.push({
      id: `stone:${node.id}`,
      left: node.x - node.radius - 4,
      right: node.x + node.radius + 4,
      top: node.y - node.radius - 4,
      bottom: node.y + node.radius + 4,
    });

    const labelY =
      node.labelPlacement === 'below'
        ? node.y + node.radius + RIVER_METRICS.LABEL_GAP
        : node.y - node.radius - RIVER_METRICS.LABEL_GAP;
    boxes.push({
      id: `label:${node.id}`,
      left: node.x - RIVER_METRICS.PILL_WIDTH / 2,
      right: node.x + RIVER_METRICS.PILL_WIDTH / 2,
      top: labelY - RIVER_METRICS.PILL_HEIGHT / 2,
      bottom: labelY + RIVER_METRICS.PILL_HEIGHT / 2,
    });
  }

  for (const sp of layout.signposts) {
    boxes.push({
      id: `signpost:${sp.levelId}`,
      left: sp.x - RIVER_METRICS.SIGNPOST_WIDTH / 2,
      right: sp.x + RIVER_METRICS.SIGNPOST_WIDTH / 2,
      top: sp.y - RIVER_METRICS.SIGNPOST_HEIGHT / 2,
      bottom: sp.y + RIVER_METRICS.SIGNPOST_HEIGHT / 2,
    });
  }

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      if (
        (a.id.startsWith('stone:') && b.id === `label:${a.id.slice(6)}`) ||
        (b.id.startsWith('stone:') && a.id === `label:${b.id.slice(6)}`)
      ) {
        continue;
      }
      expect(rectsOverlap(a, b, 4), `Visual collision between ${a.id} and ${b.id}`).toBe(false);
    }
  }
}

describe('riverLayout', () => {
  it('places all 33 tracks along the core river and 7 branching tributaries with compact gradients and zero collisions', () => {
    const layout = buildRiverLayout('all');
    expect(layout.nodes).toHaveLength(33);
    expect(layout.corePath.startsWith('M')).toBe(true);
    expect(layout.tributaries).toHaveLength(7);
    expect(layout.scenery.length).toBeGreaterThanOrEqual(24);
    expect(layout.burrows.length).toBeGreaterThanOrEqual(6);

    for (const trib of layout.tributaries) {
      const gradLen = Math.hypot(
        trib.blendEnd.x - trib.blendStart.x,
        trib.blendEnd.y - trib.blendStart.y,
      );
      expect(gradLen, `Gradient too long for ${trib.levelId}`).toBeLessThanOrEqual(140);
    }

    for (const node of layout.nodes) {
      expect(node.shortLabel.length).toBeLessThanOrEqual(24);
    }

    for (let i = 0; i < layout.nodes.length; i++) {
      for (let j = i + 1; j < layout.nodes.length; j++) {
        const a = layout.nodes[i];
        const b = layout.nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        expect(dist, `Node overlap between ${a.track.id} and ${b.track.id}`).toBeGreaterThanOrEqual(130);
      }
    }

    assertZeroCollisions(layout);
  });

  it('supports filtering to core stream only or optional tributaries only with zero collisions', () => {
    const coreOnly = buildRiverLayout('core');
    expect(coreOnly.nodes.every((n) => !n.level.optional)).toBe(true);
    expect(coreOnly.tributaries).toHaveLength(0);
    assertZeroCollisions(coreOnly);

    const branchesOnly = buildRiverLayout('branches');
    expect(branchesOnly.nodes.every((n) => n.level.optional)).toBe(true);
    expect(branchesOnly.tributaries).toHaveLength(7);
    assertZeroCollisions(branchesOnly);
  });
});
