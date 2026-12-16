import { describe, expect, it } from 'vitest';
import { computeWaterLevelY, buildLiquidWavePath } from '@/river/liquidFill';

describe('liquidFill', () => {
  it('maps completion ratio [0..1] monotonically with safe crest/trough clearance and NaN guard', () => {
    const r = 32;
    const amp = 3.2;
    const emptyY = computeWaterLevelY(0, r);
    const halfY = computeWaterLevelY(0.5, r);
    const fullY = computeWaterLevelY(1, r);

    expect(emptyY).toBeGreaterThan(r + amp);
    expect(halfY).toBeCloseTo(0, 1);
    expect(fullY + amp).toBeLessThan(-r);
    expect(emptyY).toBeGreaterThan(halfY);
    expect(halfY).toBeGreaterThan(fullY);

    // Clamps out-of-range and NaN ratios safely
    expect(computeWaterLevelY(-0.5, r)).toBe(emptyY);
    expect(computeWaterLevelY(1.8, r)).toBe(fullY);
    expect(computeWaterLevelY(Number.NaN, r)).toBe(emptyY);
  });

  it('generates a closed, seamlessly tileable d3-shape SVG wave path covering the full slide window', () => {
    const wave = buildLiquidWavePath({
      radius: 32,
      amplitude: 3.5,
      wavelength: 48,
      phaseOffset: 0,
    });
    expect(wave.path.startsWith('M')).toBe(true);
    expect(wave.path.endsWith('Z')).toBe(true);
    expect(wave.cycleWidth).toBe(48);
  });
});
