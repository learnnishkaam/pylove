<script lang="ts">
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import {
    getMasterCurriculum,
    getLevelProgress,
    formatLevelShortTitle,
  } from '@/curriculum/core';
  import type { RiverFilter } from '@/river/layout';
  import type { ReactiveProgress } from '@/curriculum/progressState.svelte';
  import PyLoveMark from '@/ui/PyLoveMark.svelte';
  import Button from '@/ui/Button.svelte';
  import Tooltip from '@/ui/Tooltip.svelte';
  import SelectMenu, { type SelectOption } from '@/ui/SelectMenu.svelte';
  import UtilityButtons from '@/ui/UtilityButtons.svelte';

  interface Props {
    progress: ReactiveProgress;
    pathFilter: RiverFilter;
    activeLevelId: string;
    dark: boolean;
    hasUpdateDot?: boolean;
    onFilterChange: (next: RiverFilter) => void;
    onJumpToLevel: (levelId: string) => void;
    onPan: (deltaX: number) => void;
    onToggleTheme: () => void;
    onOpenSettings: () => void;
  }

  let {
    progress,
    pathFilter,
    activeLevelId,
    dark,
    hasUpdateDot = false,
    onFilterChange,
    onJumpToLevel,
    onPan,
    onToggleTheme,
    onOpenSettings,
  }: Props = $props();

  const master = getMasterCurriculum();
  const coreTrackCount = master.levels
    .filter((lv) => !lv.optional)
    .reduce((sum, lv) => sum + lv.tracks.length, 0);
  const branchTrackCount = master.tracksCount - coreTrackCount;

  const filterOptions: readonly SelectOption<RiverFilter>[] = [
    { value: 'all', label: `All Streams (${master.tracksCount})` },
    { value: 'core', label: `Core River (${coreTrackCount})` },
    { value: 'branches', label: `Tributaries (${branchTrackCount})` },
  ];

  const completedIds = $derived(progress.completedIds);
  const assistedIds = $derived(progress.assistedIds);
  const totalDone = $derived(progress.totalDone);
  const overallPercent = $derived(
    master.lessonsCount > 0 ? Math.round((totalDone / master.lessonsCount) * 100) : 0,
  );

  const landmarkOptions = $derived<SelectOption[]>(
    master.levels.map((lv) => {
      const prog = getLevelProgress(lv.id, completedIds, assistedIds);
      const prefix = lv.optional ? 'Branch · ' : '';
      return {
        value: lv.id,
        label: `${prefix}${formatLevelShortTitle(lv)} (${prog.done}/${prog.total})`,
      };
    }),
  );
</script>

<header
  data-tauri-drag-region
  class="absolute top-0 inset-x-0 z-20 px-4 pt-4 pb-2 flex items-center justify-between gap-2"
>
  <!-- Brand + Live Progress Pill -->
  <div data-tauri-drag-region class="flex items-center gap-2.5 px-3 py-1.5 rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-surface)]">
    <PyLoveMark size={30} />
    <h1 class="text-lg sm:text-xl font-black tracking-tight m-0 leading-none">PyLove</h1>

    <Tooltip text="Independent: {completedIds.size} · Assisted: {assistedIds.size}" align="left">
      <div class="hidden md:flex items-center gap-2 pl-2.5 border-l-2 border-[var(--border-ink)]">
        <div class="w-16 h-2.5 rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] overflow-hidden">
          <div class="h-full bg-[#16A34A]" style="width: {overallPercent}%"></div>
        </div>
        <span class="text-sm font-extrabold tabular-nums">
          {totalDone}/{master.lessonsCount}
        </span>
      </div>
    </Tooltip>
  </div>

  <!-- Stream Filter & Landmark Quick-Jump -->
  <div class="pointer-events-auto hidden sm:flex items-center gap-2">
    <SelectMenu
      options={filterOptions}
      value={pathFilter}
      ariaLabel="Filter river streams"
      onChange={onFilterChange}
    />

    <div class="hidden lg:block">
      <SelectMenu
        options={landmarkOptions}
        value={activeLevelId}
        ariaLabel="Jump to curriculum landmark"
        onChange={onJumpToLevel}
      />
    </div>
  </div>

  <!-- Pan, Theme, Settings & Community Links -->
  <div class="pointer-events-auto flex items-center gap-1.5">
    <div class="hidden lg:flex items-center gap-1">
      <Tooltip text="Pan upstream">
        <Button variant="secondary" size="sm" dataSound="tick" ariaLabel="Pan river left" onclick={() => onPan(-440)}>
          <ChevronLeft size={16} />
        </Button>
      </Tooltip>
      <Tooltip text="Pan downstream">
        <Button variant="secondary" size="sm" dataSound="tick" ariaLabel="Pan river right" onclick={() => onPan(440)}>
          <ChevronRight size={16} />
        </Button>
      </Tooltip>
    </div>

    <UtilityButtons {dark} {hasUpdateDot} {onToggleTheme} {onOpenSettings} alignRightEdge={true} />
  </div>
</header>
