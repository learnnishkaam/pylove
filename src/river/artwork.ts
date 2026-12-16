import rough from 'roughjs';
import type { RoughSVG } from 'roughjs/bin/svg';
import type { RiverLayout, RiverScenery } from './layout';

interface ArtworkPalette {
  ink: string;
  bankFill: string;
  hillFill: string;
  pineFill: string;
  trunkFill: string;
  lilyFill: string;
  pebbleFill: string;
  holeFill: string;
}

function drawBurrowHole(
  rc: RoughSVG,
  frag: DocumentFragment,
  x: number,
  y: number,
  seed: number,
  p: ArtworkPalette,
) {
  // Hand-drawn dirt mound rim
  frag.appendChild(
    rc.ellipse(x, y + 2, 42, 20, {
      fill: p.pebbleFill,
      fillStyle: 'hachure',
      hachureGap: 4,
      stroke: p.ink,
      strokeWidth: 1.8,
      roughness: 1.3,
      seed,
    }),
  );
  // Cozy dark burrow mouth
  frag.appendChild(
    rc.ellipse(x, y + 1, 28, 12, {
      fill: p.holeFill,
      fillStyle: 'solid',
      stroke: p.ink,
      strokeWidth: 1.8,
      roughness: 1.1,
      seed: seed + 1,
    }),
  );
  // Tiny grass blades beside the burrow
  frag.appendChild(
    rc.line(x - 20, y + 2, x - 24, y - 6, {
      stroke: p.ink,
      strokeWidth: 1.6,
      roughness: 1.1,
      seed: seed + 2,
    }),
  );
  frag.appendChild(
    rc.line(x + 19, y + 2, x + 23, y - 5, {
      stroke: p.ink,
      strokeWidth: 1.6,
      roughness: 1.1,
      seed: seed + 3,
    }),
  );
}

type SceneryDrawer = (
  rc: RoughSVG,
  frag: DocumentFragment,
  s: RiverScenery,
  seed: number,
  p: ArtworkPalette,
) => void;

const SCENERY_DRAWERS: Record<RiverScenery['kind'], SceneryDrawer> = {
  hill: (rc, frag, s, seed, p) => {
    frag.appendChild(
      rc.ellipse(s.x, s.y, 134 * s.scale, 56 * s.scale, {
        fill: p.hillFill,
        fillStyle: 'hachure',
        hachureAngle: -35,
        hachureGap: 7,
        stroke: p.ink,
        strokeWidth: 2,
        roughness: 1.45,
        seed,
      }),
    );
  },

  pine: (rc, frag, s, seed, p) => {
    const sc = s.scale;
    frag.appendChild(
      rc.rectangle(s.x - 4 * sc, s.y + 12 * sc, 8 * sc, 16 * sc, {
        fill: p.trunkFill,
        fillStyle: 'solid',
        stroke: p.ink,
        strokeWidth: 1.8,
        roughness: 1.1,
        seed: seed + 1,
      }),
    );
    frag.appendChild(
      rc.polygon(
        [
          [s.x, s.y - 26 * sc],
          [s.x - 20 * sc, s.y + 14 * sc],
          [s.x + 20 * sc, s.y + 14 * sc],
        ],
        {
          fill: p.pineFill,
          fillStyle: 'hachure',
          hachureGap: 5,
          stroke: p.ink,
          strokeWidth: 2,
          roughness: 1.35,
          seed,
        },
      ),
    );
  },

  bush: (rc, frag, s, seed, p) => {
    const sc = s.scale;
    for (const [dx, dy, d] of [
      [-14, 4, 24],
      [14, 4, 24],
      [0, -4, 30],
    ]) {
      frag.appendChild(
        rc.circle(s.x + dx * sc, s.y + dy * sc, d * sc, {
          fill: p.hillFill,
          fillStyle: 'hachure',
          hachureAngle: 45,
          hachureGap: 5,
          stroke: p.ink,
          strokeWidth: 1.8,
          roughness: 1.3,
          seed: seed + dx,
        }),
      );
    }
  },

  lily: (rc, frag, s, seed, p) => {
    frag.appendChild(
      rc.circle(s.x, s.y, 26 * s.scale, {
        fill: p.lilyFill,
        fillStyle: 'solid',
        stroke: p.ink,
        strokeWidth: 1.8,
        roughness: 1.2,
        seed,
      }),
    );
    frag.appendChild(
      rc.circle(s.x + 3, s.y - 2, 8 * s.scale, {
        fill: '#FFD43B',
        fillStyle: 'solid',
        stroke: p.ink,
        strokeWidth: 1.4,
        roughness: 0.9,
        seed: seed + 2,
      }),
    );
  },

  reed: (rc, frag, s, seed, p) => {
    for (const dx of [-9, 0, 9]) {
      frag.appendChild(
        rc.line(s.x + dx, s.y + 16, s.x + dx * 1.4, s.y - 16, {
          stroke: p.ink,
          strokeWidth: 2,
          roughness: 1.3,
          seed: seed + dx,
        }),
      );
    }
  },

  pebble: (rc, frag, s, seed, p) => {
    const sc = s.scale;
    frag.appendChild(
      rc.ellipse(s.x - 10 * sc, s.y + 3 * sc, 20 * sc, 12 * sc, {
        fill: p.pebbleFill,
        fillStyle: 'solid',
        stroke: p.ink,
        strokeWidth: 1.6,
        roughness: 1.2,
        seed,
      }),
    );
    frag.appendChild(
      rc.ellipse(s.x + 11 * sc, s.y - 2 * sc, 14 * sc, 9 * sc, {
        fill: p.pebbleFill,
        fillStyle: 'solid',
        stroke: p.ink,
        strokeWidth: 1.6,
        roughness: 1.1,
        seed: seed + 3,
      }),
    );
  },

  compass: (rc, frag, s, seed, p) => {
    const sc = s.scale;
    frag.appendChild(
      rc.circle(s.x, s.y, 52 * sc, {
        fill: p.bankFill,
        fillStyle: 'hachure',
        hachureGap: 7,
        stroke: p.ink,
        strokeWidth: 1.8,
        roughness: 1.25,
        seed,
      }),
    );
    // North/South/East/West star diamond
    frag.appendChild(
      rc.polygon(
        [
          [s.x, s.y - 22 * sc],
          [s.x + 6 * sc, s.y],
          [s.x, s.y + 22 * sc],
          [s.x - 6 * sc, s.y],
        ],
        {
          fill: '#FFD43B',
          fillStyle: 'solid',
          stroke: p.ink,
          strokeWidth: 1.5,
          roughness: 1.0,
          seed: seed + 4,
        },
      ),
    );
    frag.appendChild(
      rc.line(s.x - 18 * sc, s.y, s.x + 18 * sc, s.y, {
        stroke: p.ink,
        strokeWidth: 1.6,
        roughness: 1.0,
        seed: seed + 5,
      }),
    );
  },
};

/**
 * Renders the hand-drawn Fiction storybook art layer (hills, pines, bushes, reeds,
 * lily pads, river pebbles, compass roses, organic banks for core + tributaries,
 * stepping-stone halos, and signpost stakes) into a detached DocumentFragment.
 */
export function renderRiverArtwork(
  svgRoot: SVGSVGElement,
  layer: SVGGElement,
  layout: RiverLayout,
  isDark: boolean,
): void {
  const rc = rough.svg(svgRoot);
  const frag = document.createDocumentFragment();
  const palette: ArtworkPalette = {
    ink: isDark ? '#F5E6D3' : '#222222',
    bankFill: isDark ? '#302B26' : '#F3DFC1',
    hillFill: isDark ? '#1D3B2C' : '#BBF7D0',
    pineFill: isDark ? '#14532D' : '#34D399',
    trunkFill: isDark ? '#78716C' : '#57534E',
    lilyFill: isDark ? '#15803D' : '#86EFAC',
    pebbleFill: isDark ? '#44403C' : '#E7D5BC',
    holeFill: isDark ? '#0C0A09' : '#292524',
  };

  // 1. Hand-drawn storybook scenery across the meadow banks
  for (let i = 0; i < layout.scenery.length; i++) {
    const s = layout.scenery[i];
    SCENERY_DRAWERS[s.kind](rc, frag, s, 100 + i * 17, palette);
  }

  // 1b. Hand-drawn cozy python burrow holes (entrances & exits)
  for (let i = 0; i < layout.burrows.length; i++) {
    const b = layout.burrows[i];
    drawBurrowHole(rc, frag, b.x, b.y, 700 + i * 13, palette);
    if (b.kind === 'tunnel' && b.exitX !== undefined && b.exitY !== undefined) {
      drawBurrowHole(rc, frag, b.exitX, b.exitY, 760 + i * 13, palette);
    }
  }

  // 2. Hand-drawn organic sandy riverbanks under tributaries AND core river
  for (let i = 0; i < layout.tributaries.length; i++) {
    const trib = layout.tributaries[i];
    frag.appendChild(
      rc.path(trib.path, {
        stroke: palette.bankFill,
        strokeWidth: 44,
        roughness: 1.5,
        seed: 50 + i * 7,
      }),
    );
  }

  if (layout.corePath) {
    frag.appendChild(
      rc.path(layout.corePath, {
        stroke: palette.bankFill,
        strokeWidth: 74,
        roughness: 1.6,
        seed: 7,
      }),
    );
  }

  // 3. Hand-drawn sketchy halos framing every stepping stone
  for (let i = 0; i < layout.nodes.length; i++) {
    const node = layout.nodes[i];
    frag.appendChild(
      rc.circle(node.x, node.y, node.radius * 2 + 12, {
        stroke: palette.ink,
        strokeWidth: 2,
        fill: node.color,
        fillStyle: 'hachure',
        hachureGap: 6,
        hachureAngle: i % 2 === 0 ? 40 : -40,
        roughness: 1.35,
        seed: 300 + i * 11,
      }),
    );
  }

  // 4. Hand-drawn wooden signpost stakes connecting banners toward their stream
  for (let i = 0; i < layout.signposts.length; i++) {
    const sp = layout.signposts[i];
    const stakeY1 = sp.stakeDirection === 'up' ? sp.y - 12 : sp.y + 12;
    const stakeY2 = sp.stakeDirection === 'up' ? sp.y - 32 : sp.y + 32;
    frag.appendChild(
      rc.line(sp.x, stakeY1, sp.x, stakeY2, {
        stroke: palette.ink,
        strokeWidth: 2.5,
        roughness: 1.1,
        seed: 500 + i,
      }),
    );
  }

  layer.replaceChildren(frag);
}
