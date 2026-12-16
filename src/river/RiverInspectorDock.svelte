<script lang="ts">
  import { Play, CheckCircle2, Compass } from '@lucide/svelte';
  import type { RiverNode } from '@/river/layout';
  import Button from '@/ui/Button.svelte';

  interface Props {
    node: RiverNode;
    doneCount: number;
    prereqsReady: boolean;
    scrollRatio: number;
    thumbRatio: number;
    onJumpMinimap: (ratio: number) => void;
    onPan: (deltaX: number) => void;
    onOpenTrack: () => void;
  }

  let {
    node,
    doneCount,
    prereqsReady,
    scrollRatio,
    thumbRatio,
    onJumpMinimap,
    onPan,
    onOpenTrack,
  }: Props = $props();

  const isCompleted = $derived(node.track.lessonCount > 0 && doneCount >= node.track.lessonCount);

  function handleBarClick(e: MouseEvent) {
    const bar = e.currentTarget as HTMLDivElement;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    onJumpMinimap(ratio);
  }
</script>

<div class="pointer-events-none absolute bottom-4 inset-x-4 z-20 flex justify-center">
  <section
    aria-label="Selected track inspector"
    class="pointer-events-auto w-full max-w-5xl rounded-[22px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
  >
    <div class="flex items-center gap-3 min-w-0 flex-1">
      <span
        class="w-3.5 h-10 rounded-full border-2 border-[var(--border-ink)] shrink-0"
        style="background-color: {node.color};"
      ></span>

      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-base font-black truncate">{node.track.title}</span>
          <span
            class="text-xs font-extrabold px-2.5 py-0.5 rounded-full border-2 border-[var(--border-ink)]"
            style="background-color: {node.color}; color: {node.inkOnColor};"
          >
            {node.isCore ? 'Core River' : 'Optional Tributary'}
          </span>
          {#if !node.isCore && !prereqsReady}
            <span class="text-xs font-bold px-2 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] text-[var(--color-text-muted)]">
              Explore anytime
            </span>
          {/if}
          <span class="text-sm font-bold text-[var(--color-text-muted)] tabular-nums">
            {doneCount}/{node.track.lessonCount} lessons · {node.track.testCount} tests
          </span>
        </div>
        <p class="text-sm text-[var(--color-text-muted)] m-0 truncate">
          {node.level.tagline}
        </p>
      </div>
    </div>

    <div class="flex items-center gap-3 shrink-0">
      <div class="hidden xl:flex flex-col gap-1 w-48">
        <div class="flex items-center justify-between text-xs font-bold text-[var(--color-text-muted)]">
          <span class="inline-flex items-center gap-1">
            <Compass size={13} />
            <span>River Map</span>
          </span>
          <span>Click any stone</span>
        </div>
        <div
          role="slider"
          tabindex="0"
          aria-label="River map horizontal position"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(scrollRatio * 100)}
          onclick={handleBarClick}
          onkeydown={(e) => {
            if (e.key === 'ArrowRight') onPan(360);
            if (e.key === 'ArrowLeft') onPan(-360);
          }}
          class="h-4 w-full rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] relative overflow-hidden cursor-pointer"
        >
          <div
            class="absolute top-0 bottom-0 rounded-full bg-[#2B6CB0] border-x border-[var(--border-ink)]"
            style="width: {thumbRatio * 100}%; left: {scrollRatio * (1 - thumbRatio) * 100}%;"
          ></div>
        </div>
      </div>

      <Button variant="primary" onclick={onOpenTrack}>
        {#if isCompleted}
          <CheckCircle2 size={15} />
          <span>Review Track</span>
        {:else}
          <Play size={15} />
          <span>Open in Studio</span>
        {/if}
      </Button>
    </div>
  </section>
</div>
