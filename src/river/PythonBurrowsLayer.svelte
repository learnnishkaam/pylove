<script lang="ts">
  import type { RiverBurrow } from '@/river/layout';

  interface Props {
    burrows: readonly RiverBurrow[];
  }

  let { burrows }: Props = $props();
  const uid = $props.id();
</script>

<defs>
  {#each burrows as b (b.id)}
    {#if b.kind === 'peek'}
      <clipPath id="{uid}-burrow-{b.id}">
        <rect x={b.x - 28} y={b.y - 50} width="56" height="52" />
      </clipPath>
    {:else if b.exitX !== undefined && b.exitY !== undefined}
      <clipPath id="{uid}-burrow-{b.id}">
        <rect x={b.x - 28} y={b.y - 58} width={b.exitX - b.x + 56} height="60" />
      </clipPath>
    {/if}
  {/each}
</defs>

<g aria-hidden="true">
  {#each burrows as b (b.id)}
    {#if b.kind === 'peek'}
      <g clip-path="url(#{uid}-burrow-{b.id})" style="--delay: {b.delaySec}s; --dur: {b.durationSec}s;">
        <g class="python-peek">
          <!-- S-curved body outline & fill -->
          <path
            d="M {b.x + 1} {b.y + 20} C {b.x - 7} {b.y + 8}, {b.x + 8} {b.y - 6}, {b.x} {b.y - 18}"
            fill="none"
            stroke="var(--border-ink)"
            stroke-width="15"
            stroke-linecap="round"
          />
          <path
            d="M {b.x + 1} {b.y + 20} C {b.x - 7} {b.y + 8}, {b.x + 8} {b.y - 6}, {b.x} {b.y - 18}"
            fill="none"
            stroke={b.color}
            stroke-width="10.5"
            stroke-linecap="round"
          />
          <!-- Soft patterned belly scales -->
          <path
            d="M {b.x + 1} {b.y + 18} C {b.x - 5} {b.y + 8}, {b.x + 6} {b.y - 5}, {b.x} {b.y - 15}"
            fill="none"
            stroke="#FFFFFF"
            stroke-width="3.2"
            stroke-dasharray="2.5 5.5"
            stroke-linecap="round"
            opacity="0.65"
          />
          <!-- Sculpted rounded python head with chubby cheeks -->
          <ellipse
            cx={b.x}
            cy={b.y - 20}
            rx="9.5"
            ry="8"
            fill={b.color}
            stroke="var(--border-ink)"
            stroke-width="2"
          />
          <!-- Subtle crown highlight spot -->
          <ellipse cx={b.x} cy={b.y - 24} rx="3.2" ry="1.6" fill="#FFFFFF" opacity="0.45" />
          <!-- Expressive glossy eyes with white catchlights -->
          <circle cx={b.x - 3.6} cy={b.y - 21.2} r="2.2" fill="#111827" />
          <circle cx={b.x + 3.6} cy={b.y - 21.2} r="2.2" fill="#111827" />
          <circle cx={b.x - 2.9} cy={b.y - 22} r="0.8" fill="#FFFFFF" />
          <circle cx={b.x + 4.3} cy={b.y - 22} r="0.8" fill="#FFFFFF" />
          <!-- Tiny nostrils & warm smile -->
          <circle cx={b.x - 1.3} cy={b.y - 17.8} r="0.65" fill="#111827" />
          <circle cx={b.x + 1.3} cy={b.y - 17.8} r="0.65" fill="#111827" />
          <path
            d="M {b.x - 3.2} {b.y - 15.8} Q {b.x} {b.y - 13.6} {b.x + 3.2} {b.y - 15.8}"
            fill="none"
            stroke="#111827"
            stroke-width="1.3"
            stroke-linecap="round"
          />
          <!-- Animated flicking forked coral tongue emerging from his smiling mouth -->
          <path
            d="M {b.x} {b.y - 14.5} L {b.x} {b.y - 9.6} M {b.x} {b.y - 10.4} L {b.x - 2.3} {b.y - 7.8} M {b.x} {b.y - 10.4} L {b.x + 2.3} {b.y - 7.8}"
            fill="none"
            stroke="#FB923C"
            stroke-width="1.6"
            stroke-linecap="round"
            class="python-tongue"
          />
        </g>
      </g>
    {:else if b.exitX !== undefined && b.exitY !== undefined}
      {@const midX = (b.x + b.exitX) / 2}
      {@const arcTop = Math.min(b.y, b.exitY) - 46}
      {@const arcPath = `M ${b.x} ${b.y + 12} Q ${midX} ${arcTop} ${b.exitX} ${b.exitY + 12}`}
      <!-- Normalized pathLength=100 keeps body dash leading tip mathematically locked to offset-distance [0%..100%] -->
      <g clip-path="url(#{uid}-burrow-{b.id})" style="--delay: {b.delaySec}s; --dur: {b.durationSec}s;">
        <path
          d={arcPath}
          pathLength="100"
          fill="none"
          stroke="var(--border-ink)"
          stroke-width="13"
          stroke-linecap="round"
          stroke-dasharray="36 164"
          class="python-tunnel"
        />
        <path
          d={arcPath}
          pathLength="100"
          fill="none"
          stroke={b.color}
          stroke-width="8.5"
          stroke-linecap="round"
          stroke-dasharray="36 164"
          class="python-tunnel"
        />
        <path
          d={arcPath}
          pathLength="100"
          fill="none"
          stroke="#FFFFFF"
          stroke-width="2.6"
          stroke-linecap="round"
          stroke-dasharray="2 7 2 7 2 7 2 7 2 162"
          opacity="0.8"
          class="python-tunnel"
        />
        <!-- Cute python head welded to the leading tip of the slithering body -->
        <g class="python-head-rider" style="offset-path: path('{arcPath}');">
          <ellipse cx="0" cy="0" rx="6.5" ry="5.5" fill={b.color} stroke="var(--border-ink)" stroke-width="1.8" />
          <circle cx="2" cy="-2" r="1.4" fill="#111827" />
          <circle cx="2.5" cy="-2.4" r="0.5" fill="#FFFFFF" />
          <path
            d="M 6.5 0 L 10 0 M 9.2 0 L 11.5 -2 M 9.2 0 L 11.5 2"
            fill="none"
            stroke="#FB923C"
            stroke-width="1.3"
            stroke-linecap="round"
          />
        </g>
      </g>
    {/if}
  {/each}
</g>

<style>
  @keyframes pythonPeek {
    0%, 16%, 100% {
      transform: translateY(32px);
    }
    34%, 64% {
      transform: translateY(0px);
    }
    49% {
      transform: translateY(-2.5px);
    }
    82% {
      transform: translateY(32px);
    }
  }

  @keyframes tongueFlick {
    0%, 72%, 100% {
      opacity: 0;
    }
    78%, 90% {
      opacity: 1;
    }
  }

  /* Normalized to pathLength=100: at 12% tip=0 (dashoffset=36), at 68% tip=100 (dashoffset=-64), at 84% tail clears (dashoffset=-100) */
  @keyframes pythonTunnel {
    0%, 12% {
      stroke-dashoffset: 36;
    }
    68% {
      stroke-dashoffset: -64;
    }
    84%, 100% {
      stroke-dashoffset: -100;
    }
  }

  @keyframes pythonHeadRide {
    0%, 12% {
      offset-distance: 0%;
      opacity: 0;
    }
    15% {
      opacity: 1;
    }
    65% {
      opacity: 1;
    }
    68%, 100% {
      offset-distance: 100%;
      opacity: 0;
    }
  }

  .python-peek {
    animation: pythonPeek var(--dur) ease-in-out var(--delay) infinite;
  }

  .python-tongue {
    animation: tongueFlick 2.2s ease-in-out infinite;
  }

  .python-tunnel {
    animation: pythonTunnel var(--dur) linear var(--delay) infinite;
  }

  .python-head-rider {
    offset-rotate: auto;
    animation: pythonHeadRide var(--dur) linear var(--delay) infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .python-peek,
    .python-tongue,
    .python-tunnel,
    .python-head-rider {
      animation: none;
    }
  }
</style>
