<script lang="ts">
  import { Lightbulb } from '@lucide/svelte';
  import type { Lesson } from '@/curriculum/core';
  import type { LessonStatus } from '@/curriculum/progressStore';
  import Button from '@/ui/Button.svelte';
  import ProjectBadge from '@/ui/ProjectBadge.svelte';
  import StatusBadge from '@/ui/StatusBadge.svelte';
  import { playSound } from '@/desktop/sound';

  interface Props {
    lesson: Lesson;
    currentIndex: number;
    totalLessons: number;
    lessonStatus: LessonStatus;
    revealedHints: number;
    visibleOnMobile: boolean;
    hiddenOnDesktop?: boolean;
    onRevealNextHint: () => void;
  }

  let {
    lesson,
    currentIndex,
    totalLessons,
    lessonStatus,
    revealedHints,
    visibleOnMobile,
    hiddenOnDesktop = false,
    onRevealNextHint,
  }: Props = $props();

  let selectedQuizOptions = $state<Record<number, number>>({});
  let scrollEl = $state<HTMLDivElement | null>(null);

  $effect(() => {
    void lesson.id;
    selectedQuizOptions = {};
    if (scrollEl) {
      scrollEl.scrollTop = 0;
    }
  });

  function chooseQuizOption(questionIdx: number, optionIdx: number, correctIndex: number) {
    selectedQuizOptions = { ...selectedQuizOptions, [questionIdx]: optionIdx };
    playSound(optionIdx === correctIndex ? 'pop' : 'tick');
  }
</script>

<section
  aria-label="Lesson and task"
  class="{visibleOnMobile ? 'flex' : 'hidden'} {hiddenOnDesktop ? 'lg:hidden' : 'lg:flex'} lg:col-span-4 flex-col fiction-sheet overflow-hidden min-h-0"
>
  <div class="px-5 py-3 border-b-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] flex flex-wrap items-center justify-between gap-2 shrink-0">
    <span class="text-xs font-extrabold text-[var(--color-text-muted)]">
      {lesson.chapterTitle} · Lesson {currentIndex + 1} of {totalLessons}
    </span>
    <div class="flex items-center gap-1.5">
      <ProjectBadge
        projectType={lesson.projectType}
        projectStep={lesson.projectStep}
        projectTotalSteps={lesson.projectTotalSteps}
      />
      <StatusBadge status={lessonStatus} />
    </div>
  </div>

  <div bind:this={scrollEl} class="flex-1 overflow-y-auto p-5">
    <h1 class="text-2xl font-black m-0 mb-4 leading-tight">{lesson.title}</h1>

    <div class="lesson-prose">
      {@html lesson.body}
    </div>

    {#if lesson.task}
      <div class="fiction-task-box p-4 mt-5">
        <div class="inline-block px-2.5 py-0.5 mb-2.5 rounded-full border-2 border-[var(--border-ink)] bg-[#FFD43B] text-[#111827] text-xs font-extrabold uppercase">
          Task
        </div>
        <div class="lesson-prose">
          {@html lesson.task}
        </div>
      </div>
    {/if}

    {#if lesson.hints.length > 0}
      <div class="mt-5">
        <Button
          variant="secondary"
          size="sm"
          disabled={revealedHints >= lesson.hints.length}
          onclick={onRevealNextHint}
        >
          <Lightbulb size={15} />
          <span>
            {revealedHints < lesson.hints.length
              ? `Reveal Hint (${revealedHints}/${lesson.hints.length}) · Alt+H`
              : `All ${lesson.hints.length} hints shown`}
          </span>
        </Button>

        {#if revealedHints > 0}
          <div class="mt-3 flex flex-col gap-2">
            {#each lesson.hints.slice(0, revealedHints) as hint, i}
              <div class="p-3 rounded-[14px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] text-sm leading-relaxed">
                <span class="font-extrabold mr-1">Hint {i + 1}:</span>
                <span>{@html hint}</span>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}

    {#if lesson.questions.length > 0}
      <div class="mt-6 flex flex-col gap-4">
        {#each lesson.questions as q, qIdx}
          {@const chosen = selectedQuizOptions[qIdx]}
          <div class="p-4 rounded-[18px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)]">
            <div class="text-xs font-extrabold uppercase text-[var(--color-text-muted)] mb-1">
              Quick Concept Check{lesson.questions.length > 1 ? ` ${qIdx + 1}` : ''}
            </div>
            <p class="text-sm font-bold m-0 mb-3">{q.prompt}</p>
            <div class="flex flex-col gap-2">
              {#each q.options as opt, idx}
                <button
                  type="button"
                  data-sound="none"
                  onclick={() => chooseQuizOption(qIdx, idx, q.correctIndex)}
                  class="w-full text-left px-3 py-2 rounded-[12px] border-2 border-[var(--border-ink)] text-sm font-semibold transition-colors {chosen === idx
                    ? idx === q.correctIndex
                      ? 'bg-[var(--color-success-bg)] text-[var(--color-success-ink)]'
                      : 'bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)]'
                    : 'bg-[var(--color-surface)] hover:bg-[#FFD43B] hover:text-[#111827]'}"
                >
                  {opt}
                </button>
              {/each}
            </div>
            {#if chosen !== undefined}
              <p class="mt-3 mb-0 text-xs font-semibold text-[var(--color-text-muted)]">
                {q.explanation}
              </p>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</section>
