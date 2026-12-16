import { area, curveCatmullRom } from 'd3-shape';

export interface LiquidWaveOptions {
  radius: number;
  amplitude?: number;
  wavelength?: number;
  phaseOffset?: number;
}

export interface LiquidWaveGeometry {
  path: string;
  cycleWidth: number;
}

/**
 * Maps a completion ratio [0..1] to the vertical water surface offset
 * inside a circular checkpoint centered at (0, 0) with radius `r`.
 * Guards NaN/non-finite inputs and reserves `margin` clearance for wave crests/troughs.
 */
export function computeWaterLevelY(ratio: number, radius: number, margin: number = 6): number {
  const safeR = Number.isFinite(radius) && radius > 0 ? radius : 0;
  const safeRatio = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0;
  const span = safeR * 2 + margin * 2;
  return safeR + margin - safeRatio * span;
}

/**
 * Uses FOSS `d3-shape` (`area` + `curveCatmullRom`) to generate a seamlessly
 * tileable sinusoidal liquid wave path spanning 5 wavelengths so pure-CSS
 * `translateX(calc(var(--wave-cycle) * -1))` stays strictly inside the
 * periodic interior with zero seam jump.
 */
export function buildLiquidWavePath(opts: LiquidWaveOptions): LiquidWaveGeometry {
  const {
    radius,
    amplitude = 3.2,
    wavelength = 48,
    phaseOffset = 0,
  } = opts;

  const samplesPerCycle = 12;
  const totalCycles = 5;
  const startX = -radius - wavelength * 1.5;
  const bottomY = radius * 2 + 20;

  const points: [number, number][] = [];
  const totalSamples = samplesPerCycle * totalCycles;

  for (let i = 0; i <= totalSamples; i++) {
    const x = startX + (i / samplesPerCycle) * wavelength;
    const angle = (i / samplesPerCycle) * Math.PI * 2 + phaseOffset;
    const y = Math.sin(angle) * amplitude;
    points.push([x, y]);
  }

  const waveArea = area<[number, number]>()
    .x((d) => d[0])
    .y0(bottomY)
    .y1((d) => d[1])
    .curve(curveCatmullRom.alpha(0.5));

  const raw = waveArea(points) ?? '';
  return {
    path: raw.endsWith('Z') ? raw : `${raw}Z`,
    cycleWidth: wavelength,
  };
}
