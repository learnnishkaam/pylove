<script lang="ts">
  import {
    ArrowLeft,
    Play,
    CheckCircle2,
    Circle,
    HelpCircle,
    Hammer,
    Layers,
    Trophy,
    BookOpen,
    Code2,
    ChevronRight,
    GitBranch,
    Award,
  } from '@lucide/svelte';
  import {
    formatLevelShortTitle,
    getLessonKey,
    type LevelMeta,
    type TrackMeta,
    type TrackDocument,
    type Lesson,
  } from '@/curriculum/core';
  import { getMindMapForModule } from '@/curriculum/pythonMindMaps';
  import type { ReactiveProgress } from '@/curriculum/progressState.svelte';
  import PyLoveMark from './PyLoveMark.svelte';
  import Button from './Button.svelte';
  import UtilityButtons from './UtilityButtons.svelte';
  import MindMapModal from './MindMapModal.svelte';
  import ProjectBadge from './ProjectBadge.svelte';
  import StatusBadge from './StatusBadge.svelte';

  interface Props {
    level: LevelMeta;
    track: TrackMeta;
    trackDoc: TrackDocument;
    progress: ReactiveProgress;
    dark: boolean;
    hasUpdateDot?: boolean;
    onBack: () => void;
    onToggleTheme: () => void;
    onOpenSettings: () => void;
    onSelectLesson: (lessonIndex: number) => void;
  }

  let {
    level,
    track,
    trackDoc,
    progress,
    dark,
    hasUpdateDot = false,
    onBack,
    onToggleTheme,
    onOpenSettings,
    onSelectLesson,
  }: Props = $props();

  // Map each lessonId to its flat index in StudioLayout
  const orderedLessonIds = $derived(trackDoc.chapters.flatMap((ch) => ch.lessonIds));
  const mindMap = $derived(getMindMapForModule(level.id, track.id));
  let mindMapOpen = $state(false);
  const lessonIndexMap = $derived.by(() => {
    const map = new Map<string, number>();
    orderedLessonIds.forEach((id, idx) => map.set(id, idx));
    return map;
  });

  const stats = $derived.by(() => {
    let completed = 0;
    let assisted = 0;
    let singleProjects = 0;
    let seriesLessons = 0;
    let capstones = 0;
    const seriesGroups = new Set<string>();

    for (const id of orderedLessonIds) {
      const status = progress.getStatus(getLessonKey(track.id, id));
      if (status === 'completed') completed++;
      else if (status === 'assisted') assisted++;

      const les = trackDoc.lessons[id];
      if (!les) continue;
      if (les.projectType === 'single') singleProjects++;
      else if (les.projectType === 'series') {
        seriesLessons++;
        if (les.projectGroupId) seriesGroups.add(les.projectGroupId);
      } else if (les.projectType === 'capstone') capstones++;
    }

    const total = orderedLessonIds.length;
    const done = completed + assisted;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;

    let resumeIndex = 0;
    for (let i = 0; i < orderedLessonIds.length; i++) {
      if (progress.getStatus(getLessonKey(track.id, orderedLessonIds[i])) === 'not_started') {
        resumeIndex = i;
        break;
      }
    }

    return {
      total,
      done,
      completed,
      assisted,
      percent,
      resumeIndex,
      singleProjects,
      seriesLessons,
      seriesGroupCount: seriesGroups.size,
      capstones,
    };
  });

  const shortBadgeLabel = $derived.by(() => {
    const m = level.title.match(/^Level\s+(\d+)/i);
    if (m) return `Level ${m[1]}`;
    return level.type === 'capstone' ? 'Capstone' : 'Branch';
  });

  function getChapterDone(lessonIds: string[]): number {
    let count = 0;
    for (const id of lessonIds) {
      if (progress.getStatus(getLessonKey(track.id, id)) !== 'not_started') count++;
    }
    return count;
  }

  function getLessonCardAccent(lesson: Lesson): string {
    if (lesson.projectType === 'capstone') {
      return 'border-l-[6px] border-l-[#FFD43B]';
    }
    if (lesson.projectType === 'series') {
      return 'border-l-[6px] border-l-[#2B6CB0]';
    }
    if (lesson.projectType === 'single') {
      return 'border-l-[6px] border-l-[#FB923C]';
    }
    return '';
  }
</script>

<div class="h-screen w-screen overflow-hidden flex flex-col bg-[var(--color-canvas)] text-[var(--color-text)]">
  <!-- Top Bar -->
  <header
    data-tauri-drag-region
    class="h-16 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 border-b-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)]"
  >
    <div data-tauri-drag-region class="flex items-center gap-2.5 min-w-0">
      <Button variant="secondary" size="sm" dataSound="tick" onclick={onBack}>
        <ArrowLeft size={15} />
        <span class="hidden sm:inline">River Map</span>
      </Button>
      <PyLoveMark size={28} />
      <span class="font-black text-base sm:text-lg tracking-tight truncate">
        {trackDoc.title}
      </span>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <UtilityButtons {dark} {hasUpdateDot} {onToggleTheme} {onOpenSettings} alignRightEdge={true} />
    </div>
  </header>

  <!-- Scrollable Module Content -->
  <main class="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
    <div class="max-w-6xl mx-auto pb-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Left Column: Hero Banner + Chapters & Lessons -->
      <div class="lg:col-span-8 space-y-6 min-w-0">
      <!-- Hero Module Banner -->
      <section class="fiction-sheet overflow-hidden">
        <div class="p-5 sm:p-6 bg-[var(--color-canvas-soft)] border-b-2 border-[var(--border-ink)] flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div class="space-y-2 min-w-0">
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[#2B6CB0] text-white text-xs font-extrabold">
              {formatLevelShortTitle(level)}
            </span>

            <h1 class="text-2xl sm:text-3xl font-black tracking-tight m-0 leading-tight">
              {trackDoc.title}
            </h1>

            {#if trackDoc.description}
              <p class="text-sm sm:text-base text-[var(--color-text-muted)] m-0 max-w-2xl leading-relaxed">
                {trackDoc.description}
              </p>
            {/if}
          </div>

          <div class="shrink-0 flex items-center">
            <Button variant="primary" size="md" onclick={() => onSelectLesson(stats.resumeIndex)}>
              <Play size={15} />
              <span>
                {stats.done === 0
                  ? 'Start Module'
                  : stats.done >= stats.total
                    ? 'Review Module'
                    : `Continue · Lesson ${stats.resumeIndex + 1}`}
              </span>
            </Button>
          </div>
        </div>

        <!-- Project & Lesson Legend Strip -->
        <div class="px-5 sm:px-6 py-3 bg-[var(--color-surface)] flex flex-wrap items-center gap-2.5 text-xs font-bold">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)]">
            <BookOpen size={13} />
            <span>Lessons</span>
          </span>

          {#if stats.singleProjects > 0}
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border-2 border-[var(--border-ink)] bg-[#FDA4AF] text-[#111827]">
              <Hammer size={13} />
              <span>Single-Lesson Project ({stats.singleProjects})</span>
            </span>
          {/if}

          {#if stats.seriesGroupCount > 0}
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border-2 border-[var(--border-ink)] bg-[#7DD3FC] text-[#111827]">
              <Layers size={13} />
              <span>
                Multi-Lesson Project ({stats.seriesGroupCount} {stats.seriesGroupCount === 1 ? 'series' : 'series'} · Shared Editor)
              </span>
            </span>
          {/if}

          {#if stats.capstones > 0}
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border-2 border-[var(--border-ink)] bg-[#FFD43B] text-[#111827]">
              <Trophy size={13} />
              <span>Capstone ({stats.capstones})</span>
            </span>
          {/if}
        </div>
      </section>

      <!-- Chapters & Lessons List -->
      <div class="space-y-5">
        {#each trackDoc.chapters as chapter (chapter.index)}
          {@const chDone = getChapterDone(chapter.lessonIds)}
          {@const chTotal = chapter.lessonIds.length}
          {@const isSeriesChapter = chapter.chapterKind === 'project_series'}
          {@const isCapstoneChapter = chapter.chapterKind === 'capstone'}

          <section class="fiction-sheet overflow-hidden">
            <!-- Chapter Header -->
            <div
              class="px-5 py-3.5 border-b-2 border-[var(--border-ink)] flex flex-wrap items-center justify-between gap-2 {isCapstoneChapter
                ? 'bg-[#FFD43B]/35'
                : isSeriesChapter
                  ? 'bg-[#7DD3FC]/35'
                  : 'bg-[var(--color-canvas-soft)]'}"
            >
              <div class="flex flex-wrap items-center gap-2.5 min-w-0">
                <span class="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-[10px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] text-xs font-black tabular-nums">
                  {chapter.index}
                </span>

                <h2 class="text-base sm:text-lg font-black m-0 tracking-tight">
                  {chapter.title}
                </h2>

                {#if isSeriesChapter}
                  <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[#7DD3FC] text-[#111827] text-xs font-extrabold">
                    <Layers size={12} />
                    <span>Multi-Lesson Project · Shared Code</span>
                  </span>
                {:else if isCapstoneChapter}
                  <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[#FFD43B] text-[#111827] text-xs font-extrabold">
                    <Trophy size={12} />
                    <span>Capstone Challenges</span>
                  </span>
                {/if}
              </div>

              <span class="text-xs font-extrabold tabular-nums px-2.5 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-surface)]">
                {chDone}/{chTotal} done
              </span>
            </div>

            <!-- Lesson Rows inside Chapter -->
            <div class="divide-y-2 divide-[var(--color-surface-muted)]">
              {#each chapter.lessonIds as lessonId (lessonId)}
                {@const lesson = trackDoc.lessons[lessonId]}
                {@const flatIdx = lessonIndexMap.get(lessonId) ?? 0}
                {@const status = progress.getStatus(getLessonKey(track.id, lessonId))}
                {#if lesson}
                  <button
                    type="button"
                    onclick={() => onSelectLesson(flatIdx)}
                    class="w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 bg-[var(--color-surface)] hover:bg-[var(--color-canvas-soft)] transition-colors group {getLessonCardAccent(lesson)}"
                  >
                    <div class="flex items-center gap-3 min-w-0">
                      <!-- Completion Status Icon -->
                      <div class="shrink-0">
                        {#if status === 'completed'}
                          <CheckCircle2 size={20} class="text-[#16A34A]" />
                        {:else if status === 'assisted'}
                          <HelpCircle size={20} class="text-[#D97706]" />
                        {:else}
                          <Circle size={20} class="text-[var(--color-text-muted)] opacity-55" />
                        {/if}
                      </div>

                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="font-mono text-xs font-bold text-[var(--color-text-muted)] tabular-nums">
                            {flatIdx + 1}.
                          </span>
                          <span class="text-sm sm:text-base font-extrabold text-[var(--color-text)] truncate">
                            {lesson.title}
                          </span>

                          <ProjectBadge
                            projectType={lesson.projectType}
                            projectStep={lesson.projectStep}
                            projectTotalSteps={lesson.projectTotalSteps}
                            stepPrefix="Step"
                            seriesSuffix={!isSeriesChapter ? lesson.projectTitle : undefined}
                          />
                        </div>

                        {#if lesson.projectType === 'series' && !isSeriesChapter}
                          <div class="text-xs font-semibold text-[var(--color-text-muted)] mt-0.5">
                            Shared code editor across all steps of {lesson.projectTitle ?? 'this project'}
                          </div>
                        {/if}
                      </div>
                    </div>

                    <div class="flex items-center gap-2.5 shrink-0">
                      {#if lesson.tests.length > 0}
                        <span class="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] border border-[var(--border-ink)]/30 bg-[var(--color-canvas-soft)] font-mono text-[11px] font-bold text-[var(--color-text-muted)] tabular-nums">
                          <Code2 size={12} />
                          <span>{lesson.tests.length} {lesson.tests.length === 1 ? 'test' : 'tests'}</span>
                        </span>
                      {/if}

                      <div class="hidden sm:inline-flex">
                        <StatusBadge {status} />
                      </div>

                      <ChevronRight
                        size={18}
                        class="text-[var(--color-text-muted)] group-hover:translate-x-0.5 transition-transform"
                      />
                    </div>
                  </button>
                {/if}
              {/each}
            </div>
          </section>
        {/each}
      </div>
      </div>

      <!-- Right Sidebar: Mind Map Launcher + Module Mastery Card -->
      <aside class="lg:col-span-4 lg:sticky lg:top-0 space-y-4">
        <!-- Mind Map Card Button -->
        <button
          type="button"
          onclick={() => (mindMapOpen = true)}
          title={mindMap.tooltip}
          class="w-full p-4 rounded-[20px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] hover:bg-[var(--color-canvas-soft)] transition-colors flex items-center justify-between gap-3 text-left group cursor-pointer"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-11 h-11 rounded-[14px] border-2 border-[var(--border-ink)] text-white flex items-center justify-center shrink-0"
              style:background-color={mindMap.theme.accent}
            >
              <GitBranch size={20} />
            </div>
            <div class="min-w-0">
              <div class="text-sm font-black uppercase tracking-wide text-[var(--color-text)] leading-snug truncate">
                {mindMap.buttonLabel}
              </div>
              <div class="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--color-text-muted)] mt-0.5">
                Interactive Visual Reference
              </div>
            </div>
          </div>
          <ChevronRight
            size={18}
            class="shrink-0 text-[var(--color-text-muted)] group-hover:translate-x-0.5 transition-transform"
          />
        </button>

        <!-- Module Mastery Card -->
        <section class="rounded-[24px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <Award size={18} class="text-[#D97706] shrink-0" />
              <h2 class="text-sm font-black uppercase tracking-wider m-0">Module Mastery</h2>
            </div>
            <span class="px-2.5 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] text-xs font-extrabold shrink-0">
              {shortBadgeLabel}
            </span>
          </div>

          <!-- Completion Rate Box -->
          <div class="rounded-[18px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] p-4 space-y-3">
            <div class="flex items-end justify-between gap-3">
              <div>
                <div class="text-3xl font-black tabular-nums leading-none">
                  {stats.percent}%
                </div>
                <div class="text-xs font-mono font-bold text-[var(--color-text-muted)] mt-1">
                  Completion Rate
                </div>
              </div>
              <div class="text-right">
                <div class="text-base font-mono font-black tabular-nums text-[#16A34A] leading-none">
                  {stats.done} / {stats.total}
                </div>
                <div class="text-xs font-mono font-bold text-[var(--color-text-muted)] mt-1">
                  Lessons Solved
                </div>
              </div>
            </div>

            <div class="w-full h-2.5 rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-surface)] overflow-hidden">
              <div
                class="h-full bg-[#16A34A] transition-all duration-300"
                style="width: {stats.percent}%"
              ></div>
            </div>
          </div>

          <!-- Chapters & Tests Stat Tiles -->
          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-[16px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] p-3.5">
              <div class="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                Chapters
              </div>
              <div class="text-2xl font-black tabular-nums mt-1 leading-none">
                {trackDoc.chapters.length}
              </div>
            </div>
            <div class="rounded-[16px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] p-3.5">
              <div class="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                Tests
              </div>
              <div class="text-2xl font-black tabular-nums mt-1 leading-none">
                {track.testCount}
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between text-xs font-mono font-bold text-[var(--color-text-muted)] pt-1 border-t border-[var(--color-surface-muted)]">
            <span>Independent: {stats.completed}</span>
            <span>Assisted: {stats.assisted}</span>
          </div>
        </section>
      </aside>
    </div>
  </main>
</div>

<MindMapModal config={mindMap} open={mindMapOpen} onClose={() => (mindMapOpen = false)} />
