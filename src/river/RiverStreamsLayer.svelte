<script lang="ts">
  import type { RiverTributary } from '@/river/layout';

  interface Props {
    corePath: string;
    coreWaterColor: string;
    tributaries: readonly RiverTributary[];
  }

  let { corePath, coreWaterColor, tributaries }: Props = $props();
  const uid = $props.id();
</script>

<defs>
  <!-- Compact watercolor-style fork gradients right at each junction mouth -->
  {#each tributaries as trib (trib.levelId)}
    <linearGradient
      id="{uid}-trib-grad-{trib.levelId}"
      gradientUnits="userSpaceOnUse"
      x1={trib.blendStart.x}
      y1={trib.blendStart.y}
      x2={trib.blendEnd.x}
      y2={trib.blendEnd.y}
    >
      <stop offset="0%" stop-color={trib.parentColor} />
      <stop offset="18%" stop-color={trib.parentColor} />
      <stop offset="90%" stop-color={trib.color} />
      <stop offset="100%" stop-color={trib.color} />
    </linearGradient>
  {/each}
</defs>

<!-- LAYER A: Unified Dark Ink Outlines (Core + all Tributaries fused cleanly) -->
<g aria-hidden="true">
  {#each tributaries as trib (trib.levelId)}
    <path
      d={trib.path}
      fill="none"
      stroke="var(--border-ink)"
      stroke-width="32"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {/each}
  {#if corePath}
    <path
      d={corePath}
      fill="none"
      stroke="var(--border-ink)"
      stroke-width="52"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {/if}
</g>

<!-- LAYER B: Unified Gradient-Blended Full-Width Water Fills -->
<g aria-hidden="true">
  {#each tributaries as trib (trib.levelId)}
    <path
      d={trib.path}
      fill="none"
      stroke="url(#{uid}-trib-grad-{trib.levelId})"
      stroke-width="26"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {/each}
  {#if corePath}
    <path
      d={corePath}
      fill="none"
      stroke={coreWaterColor}
      stroke-width="44"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  {/if}
</g>

<!-- LAYER C: Inner Current Shimmer & Continuous Animated Flowing Water Dashes -->
<g aria-hidden="true">
  {#each tributaries as trib (trib.levelId)}
    <path
      d={trib.path}
      fill="none"
      stroke="#FFFFFF"
      stroke-width="3"
      stroke-dasharray="10 14"
      stroke-linecap="round"
      opacity="0.78"
      class="river-current"
    />
  {/each}
  {#if corePath}
    <path
      d={corePath}
      fill="none"
      stroke="#2B6CB0"
      stroke-width="18"
      stroke-linecap="round"
      opacity="0.28"
    />
    <path
      d={corePath}
      fill="none"
      stroke="#FFFFFF"
      stroke-width="3.5"
      stroke-dasharray="14 18"
      stroke-linecap="round"
      opacity="0.88"
      class="river-current"
    />
  {/if}
</g>

<style>
  /* lcm(32, 24) = 96 so both core (14+18=32) and tributary (10+14=24) dashes loop seamlessly */
  @keyframes riverFlow {
    from {
      stroke-dashoffset: 96;
    }
    to {
      stroke-dashoffset: 0;
    }
  }

  .river-current {
    animation: riverFlow 3.6s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .river-current {
      animation: none;
    }
  }
</style>
