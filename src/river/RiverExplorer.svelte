<script lang="ts">
  import { tick } from 'svelte';
  import {
    getMasterCurriculum,
    countTrackDone,
    arePrerequisitesMet,
    type LevelMeta,
    type TrackMeta,
  } from '@/curriculum/core';
  import {
    buildRiverLayout,
    type RiverFilter,
    type RiverNode,
  } from '@/river/layout';
  import { renderRiverArtwork } from '@/river/artwork';
  import type { ReactiveProgress } from '@/curriculum/progressState.svelte';
  import RiverStreamsLayer from './RiverStreamsLayer.svelte';
  import PythonBurrowsLayer from './PythonBurrowsLayer.svelte';
  import RiverCheckpointsLayer from './RiverCheckpointsLayer.svelte';
  import RiverTopHud from './RiverTopHud.svelte';
  import RiverInspectorDock from './RiverInspectorDock.svelte';

  interface Props {
    progress: ReactiveProgress;
    dark: boolean;
    hasUpdateDot?: boolean;
    onToggleTheme: () => void;
    onOpenSettings: () => void;
    onSelectTrack: (level: LevelMeta, track: TrackMeta) => void;
  }

  let {
    progress,
    dark,
    hasUpdateDot = false,
    onToggleTheme,
    onOpenSettings,
    onSelectTrack,
  }: Props = $props();

  const master = getMasterCurriculum();
  const initialTrackId = master.levels[0]?.tracks[0]?.id ?? '';

  let pathFilter = $state<RiverFilter>('all');
  let selectedNodeId = $state<string>(initialTrackId);
  let viewportEl = $state<HTMLDivElement | null>(null);
  let roughLayerEl = $state<SVGGElement | null>(null);
  let isDragging = $state(false);
  let scrollRatio = $state(0);
  let thumbRatio = $state(0.25);

  let dragStartX = 0;
  let dragStartScroll = 0;

  const layout = $derived(buildRiverLayout(pathFilter));
  const completedIds = $derived(progress.completedIds);
  const assistedIds = $derived(progress.assistedIds);
  const trackDoneCounts = $derived(countTrackDone(completedIds, assistedIds));

  const selectedNode = $derived(
    layout.nodes.find((n) => n.id === selectedNodeId) ?? layout.nodes[0] ?? null,
  );

  function updateScrollMetrics() {
    if (!viewportEl) return;
    const maxScroll = Math.max(1, viewportEl.scrollWidth - viewportEl.clientWidth);
    scrollRatio = viewportEl.scrollLeft / maxScroll;
    thumbRatio = Math.min(
      1,
      Math.max(0.12, viewportEl.clientWidth / Math.max(1, viewportEl.scrollWidth)),
    );
  }

  $effect(() => {
    const layer = roughLayerEl;
    if (!layer || !layer.ownerSVGElement) return;
    renderRiverArtwork(layer.ownerSVGElement, layer, layout, dark);
    updateScrollMetrics();
  });

  function panBy(deltaX: number) {
    viewportEl?.scrollBy({ left: deltaX, behavior: 'smooth' });
  }

  async function jumpToLevel(levelId: string) {
    if (!layout.nodes.some((n) => n.level.id === levelId)) {
      pathFilter = 'all';
      await tick();
    }

    const firstNode = layout.nodes.find((n) => n.level.id === levelId);
    if (!firstNode) return;

    selectedNodeId = firstNode.id;
    if (viewportEl) {
      const targetLeft = Math.max(0, firstNode.x - viewportEl.clientWidth / 2);
      viewportEl.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  }

  function handleWheel(e: WheelEvent) {
    if (!viewportEl) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      viewportEl.scrollLeft += e.deltaY;
    }
  }

  function handlePointerDown(e: PointerEvent) {
    if (!viewportEl) return;
    if ((e.target as HTMLElement | null)?.closest('button, [role="button"]')) return;
    isDragging = true;
    dragStartX = e.clientX;
    dragStartScroll = viewportEl.scrollLeft;
    viewportEl.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: PointerEvent) {
    if (!isDragging || !viewportEl) return;
    viewportEl.scrollLeft = dragStartScroll - (e.clientX - dragStartX);
  }

  function handlePointerUp(e: PointerEvent) {
    if (!isDragging || !viewportEl) return;
    isDragging = false;
    try {
      viewportEl.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture was already released
    }
  }

  function jumpFromMinimap(clickRatio: number) {
    if (!viewportEl) return;
    const targetLeft = clickRatio * layout.worldWidth - viewportEl.clientWidth / 2;
    viewportEl.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }

  function previewStone(node: RiverNode) {
    selectedNodeId = node.id;
  }

  function openStone(node: RiverNode) {
    selectedNodeId = node.id;
    onSelectTrack(node.level, node.track);
  }
</script>

<svelte:window onresize={updateScrollMetrics} />

<main class="h-screen w-screen overflow-hidden relative bg-[var(--color-canvas)] text-[var(--color-text)]">
  <div
    bind:this={viewportEl}
    onwheel={handleWheel}
    onscroll={updateScrollMetrics}
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onpointerup={handlePointerUp}
    onpointercancel={handlePointerUp}
    role="region"
    aria-label="Interactive Python river map"
    class="h-full w-full overflow-x-auto overflow-y-hidden relative select-none {isDragging ? 'cursor-grabbing' : 'cursor-grab'}"
  >
    <div
      class="relative h-full flex items-center"
      style="width: {layout.worldWidth}px; min-height: 100%;"
    >
      <svg
        width={layout.worldWidth}
        height={layout.worldHeight}
        viewBox="0 0 {layout.worldWidth} {layout.worldHeight}"
        class="block shrink-0"
      >
        <g bind:this={roughLayerEl}></g>
        <PythonBurrowsLayer burrows={layout.burrows} />
        <RiverStreamsLayer
          corePath={layout.corePath}
          coreWaterColor={layout.coreWaterColor}
          tributaries={layout.tributaries}
        />
        <RiverCheckpointsLayer
          nodes={layout.nodes}
          signposts={layout.signposts}
          selectedNodeId={selectedNode?.id ?? ''}
          {trackDoneCounts}
          onPreviewNode={previewStone}
          onOpenNode={openStone}
        />
      </svg>
    </div>
  </div>

  <RiverTopHud
    {progress}
    {pathFilter}
    activeLevelId={selectedNode?.level.id ?? master.levels[0]?.id ?? ''}
    {dark}
    {hasUpdateDot}
    onFilterChange={(next) => (pathFilter = next)}
    onJumpToLevel={jumpToLevel}
    onPan={panBy}
    {onToggleTheme}
    {onOpenSettings}
  />

  {#if selectedNode}
    <RiverInspectorDock
      node={selectedNode}
      doneCount={trackDoneCounts.get(selectedNode.track.id) ?? 0}
      prereqsReady={arePrerequisitesMet(selectedNode.level, completedIds, assistedIds)}
      {scrollRatio}
      {thumbRatio}
      onJumpMinimap={jumpFromMinimap}
      onPan={panBy}
      onOpenTrack={() => onSelectTrack(selectedNode.level, selectedNode.track)}
    />
  {/if}
</main>
