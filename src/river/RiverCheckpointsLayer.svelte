<script lang="ts">
  import { buildLiquidWavePath, computeWaterLevelY } from '@/river/liquidFill';
  import {
    RIVER_METRICS,
    type NodeIconKind,
    type RiverNode,
    type RiverSignpost,
  } from '@/river/layout';

  interface Props {
    nodes: readonly RiverNode[];
    signposts: readonly RiverSignpost[];
    selectedNodeId: string;
    trackDoneCounts: Map<string, number>;
    onPreviewNode: (node: RiverNode) => void;
    onOpenNode: (node: RiverNode) => void;
  }

  let {
    nodes,
    signposts,
    selectedNodeId,
    trackDoneCounts,
    onPreviewNode,
    onOpenNode,
  }: Props = $props();

  const uid = $props.id();

  // Crisp 16x16 SVG icon paths centered around (0, -8) inside stepping stones
  const ICON_PATHS: Record<NodeIconKind, string> = {
    code: 'M-5 -11 L-9 -7 L-5 -3 M5 -11 L9 -7 L5 -3 M1 -12 L-1 -2',
    list: 'M-8 -11 H8 M-8 -7 H8 M-8 -3 H4',
    box: 'M0 -13 L8 -9 L0 -5 L-8 -9 Z M-8 -9 V-2 L0 2 L8 -2 V-9',
    wrench: 'M-6 -3 L2 -11 M4 -12 A3.5 3.5 0 1 1 7 -7 L-3 0',
    rocket: 'M0 -14 C4 -10 5 -5 4 -2 L-4 -2 C-5 -5 -4 -10 0 -14 Z M-4 -4 L-7 -1 M4 -4 L7 -1',
    branch: 'M-5 -13 V-2 M-5 -7 C-1 -7 4 -9 5 -13 M5 -13 A2 2 0 1 1 5 -12.9',
    globe: 'M0 -13 A6 6 0 1 0 0 -1 A6 6 0 1 0 0 -13 M-6 -7 H6 M0 -13 C3 -10 3 -4 0 -1 C-3 -4 -3 -10 0 -13',
    layers: 'M0 -13 L8 -9 L0 -5 L-8 -9 Z M-8 -6 L0 -2 L8 -6 M-8 -3 L0 1 L8 -3',
    sparkles: 'M0 -14 L2 -9 L7 -7 L2 -5 L0 0 L-2 -5 L-7 -7 L-2 -9 Z',
    shield: 'M0 -13 L7 -10 V-5 C7 -2 3 0 0 1 C-3 0 -7 -2 -7 -5 V-10 Z',
    trophy: 'M-5 -12 H5 V-7 C5 -4 2 -2 0 -2 C-2 -2 -5 -4 -5 -7 Z M0 -2 V1 M-4 1 H4 M-5 -10 H-8 V-7 H-5 M5 -10 H8 V-7 H5',
  };

  // Precomputed FOSS d3-shape liquid wave geometry (front + back phase-shifted slosh)
  const frontWave = buildLiquidWavePath({ radius: 34, amplitude: 3.2, wavelength: 48, phaseOffset: 0 });
  const backWave = buildLiquidWavePath({ radius: 34, amplitude: 2.6, wavelength: 48, phaseOffset: Math.PI });

  // Deduplicate circular clipPaths by unique inner radius (only 2 nodes instead of 33)
  const uniqueInnerRadii = $derived(
    Array.from(new Set(nodes.map((n) => n.radius - RIVER_METRICS.STONE_RING_INSET))),
  );
</script>

<defs>
  {#each uniqueInnerRadii as innerR (innerR)}
    <clipPath id="{uid}-liquid-clip-{innerR}">
      <circle cx="0" cy="0" r={innerR} />
    </clipPath>
  {/each}
</defs>

<!-- Storybook Signposts for Core Levels & Optional Tributaries -->
{#each signposts as sp (sp.levelId)}
  <g transform="translate({sp.x}, {sp.y})">
    <rect
      x={-RIVER_METRICS.SIGNPOST_WIDTH / 2}
      y={-RIVER_METRICS.SIGNPOST_HEIGHT / 2}
      width={RIVER_METRICS.SIGNPOST_WIDTH}
      height={RIVER_METRICS.SIGNPOST_HEIGHT}
      rx={RIVER_METRICS.SIGNPOST_HEIGHT / 2}
      fill={sp.color}
      stroke="var(--border-ink)"
      stroke-width="2.5"
    />
    <text
      x="0"
      y="4"
      text-anchor="middle"
      fill={sp.inkOnColor}
      font-size="13"
      font-weight="800"
      font-family="Nunito, system-ui, sans-serif"
    >
      {sp.label}
    </text>
  </g>
{/each}

<!-- Interactive Track Checkpoint Medallions with d3-shape Liquid Water Progress Fill -->
{#each nodes as node (node.id)}
  {@const doneCount = trackDoneCounts.get(node.track.id) ?? 0}
  {@const pct = node.track.lessonCount > 0 ? Math.min(1, doneCount / node.track.lessonCount) : 0}
  {@const isSelected = selectedNodeId === node.id}
  {@const innerR = node.radius - RIVER_METRICS.STONE_RING_INSET}
  {@const waterY = computeWaterLevelY(pct, innerR)}
  {@const iconInk = pct >= 0.55 ? node.inkOnColor : 'var(--color-text)'}
  {@const countInk = pct >= 0.36 ? node.inkOnColor : 'var(--color-text)'}
  {@const labelY =
    node.labelPlacement === 'below'
      ? node.radius + RIVER_METRICS.LABEL_GAP
      : -(node.radius + RIVER_METRICS.LABEL_GAP)}

  <g
    transform="translate({node.x}, {node.y})"
    class="stone-node cursor-pointer"
    role="button"
    tabindex="0"
    aria-label="Open {node.track.title}: {doneCount} of {node.track.lessonCount} lessons completed"
    onmouseenter={() => onPreviewNode(node)}
    onfocus={() => onPreviewNode(node)}
    onclick={() => onOpenNode(node)}
    onkeydown={(e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onOpenNode(node);
      }
    }}
  >
    {#if isSelected}
      <circle r={node.radius + 9} fill="none" stroke={node.color} stroke-width="5" />
      <circle
        r={node.radius + 12}
        fill="none"
        stroke="var(--border-ink)"
        stroke-width="2.5"
        stroke-dasharray="6 5"
      />
    {/if}

    <!-- Crisp Stone Container Background -->
    <circle
      r={node.radius}
      fill="var(--color-surface)"
      stroke="var(--border-ink)"
      stroke-width={isSelected ? '3.5' : '2.5'}
    />

    <!-- Subtle resting stream tint when 0% completed -->
    <circle r={innerR - 3} fill={node.color} opacity="0.14" />

    <!-- FOSS d3-shape Animated Liquid Water Fill (rises smoothly 0% -> 100%) -->
    {#if pct > 0}
      <g
        clip-path="url(#{uid}-liquid-clip-{innerR})"
        style="--wave-cycle: {frontWave.cycleWidth}px;"
      >
        <g transform="translate(0, {waterY})">
          <path
            d={backWave.path}
            fill={node.color}
            opacity="0.45"
            class="liquid-wave-back"
          />
          <path
            d={frontWave.path}
            fill={node.color}
            opacity="0.88"
            class="liquid-wave-front"
          />
          {#if pct >= 0.25}
            <circle cx="-11" cy="10" r="2.1" fill="#FFFFFF" opacity="0.65" />
            <circle cx="9" cy="16" r="1.6" fill="#FFFFFF" opacity="0.55" />
          {/if}
        </g>
      </g>
    {/if}

    <!-- Crisp Topic Icon + Progress Counter (independent contrast thresholds per vertical position) -->
    <path
      d={ICON_PATHS[node.icon]}
      fill="none"
      stroke={iconInk}
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <text
      x="0"
      y="16"
      text-anchor="middle"
      fill={countInk}
      font-size="13"
      font-weight="900"
      font-family="Nunito, system-ui, sans-serif"
    >
      {doneCount > 0 ? `${doneCount}/${node.track.lessonCount}` : node.track.lessonCount}
    </text>

    <!-- Attached Track Name Pill (highlights in stream color on hover/selection) -->
    <g transform="translate(0, {labelY})">
      <rect
        x={-RIVER_METRICS.PILL_WIDTH / 2}
        y={-RIVER_METRICS.PILL_HEIGHT / 2}
        width={RIVER_METRICS.PILL_WIDTH}
        height={RIVER_METRICS.PILL_HEIGHT}
        rx={RIVER_METRICS.PILL_HEIGHT / 2}
        fill={isSelected ? node.color : 'var(--color-surface)'}
        stroke="var(--border-ink)"
        stroke-width="2"
      />
      <text
        x="0"
        y="4"
        text-anchor="middle"
        fill={isSelected ? node.inkOnColor : 'var(--color-text)'}
        font-size="13"
        font-weight="800"
        font-family="Nunito, system-ui, sans-serif"
      >
        {node.shortLabel}
      </text>
    </g>
  </g>
{/each}

<style>
  @keyframes waveSlideLeft {
    from {
      transform: translateX(0);
    }
    to {
      transform: translateX(calc(var(--wave-cycle) * -1));
    }
  }

  @keyframes waveSlideRight {
    from {
      transform: translateX(calc(var(--wave-cycle) * -1));
    }
    to {
      transform: translateX(0);
    }
  }

  .liquid-wave-front {
    animation: waveSlideLeft 2.4s linear infinite;
  }

  .liquid-wave-back {
    animation: waveSlideRight 3.4s linear infinite;
  }

  .stone-node:focus,
  .stone-node:focus-visible {
    outline: none;
  }

  .stone-node:hover circle {
    filter: brightness(1.04);
  }

  @media (prefers-reduced-motion: reduce) {
    .liquid-wave-front,
    .liquid-wave-back {
      animation: none;
    }
  }
</style>
