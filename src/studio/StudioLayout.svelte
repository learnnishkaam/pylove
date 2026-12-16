<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import confetti from 'canvas-confetti';
  import { ArrowLeft, ArrowRight, Play, Eye } from '@lucide/svelte';
  import {
    formatLevelShortTitle,
    getEditorDraftKey,
    getLessonEnvironment,
    getLessonKey,
    type LevelMeta,
    type TrackMeta,
    type TrackDocument,
    type Lesson,
  } from '@/curriculum/core';
  import type { ReactiveProgress } from '@/curriculum/progressState.svelte';
  import {
    runPythonCode,
    warmUpPythonRuntime,
    subscribePythonRuntimeState,
    type PythonExecutionResult,
    type PythonRuntimeState,
  } from '@/python/runtime/runner';
  import {
    runAndEvaluateLessonTests,
    type EvaluationSummary,
  } from '@/python/validator/validator';
  import { formatPythonCode } from '@/python/intelligence';
  import { playSound } from '@/desktop/sound';
  import { EDITOR_FONT_SIZE, matchStudioShortcut } from './shortcuts';
  import PyLoveMark from '@/ui/PyLoveMark.svelte';
  import Button from '@/ui/Button.svelte';
  import SelectMenu from '@/ui/SelectMenu.svelte';
  import ConfirmDialog from '@/ui/ConfirmDialog.svelte';
  import UtilityButtons from '@/ui/UtilityButtons.svelte';
  import EditorToolbar from './EditorToolbar.svelte';
  import PythonEditor from './PythonEditor.svelte';
  import LessonPane from './LessonPane.svelte';
  import ConsolePane from './ConsolePane.svelte';

  interface Props {
    level: LevelMeta;
    track: TrackMeta;
    trackDoc: TrackDocument;
    initialLessonIndex?: number;
    progress: ReactiveProgress;
    dark: boolean;
    hasUpdateDot?: boolean;
    editorFontSize: number;
    onBack: () => void;
    onToggleTheme: () => void;
    onSetEditorFontSize: (size: number) => void;
    onOpenSettings: () => void;
    onNotify: (message: string, tone?: 'info' | 'success' | 'danger') => void;
  }

  let {
    level,
    track,
    trackDoc,
    initialLessonIndex = 0,
    progress,
    dark,
    hasUpdateDot = false,
    editorFontSize,
    onBack,
    onToggleTheme,
    onSetEditorFontSize,
    onOpenSettings,
    onNotify,
  }: Props = $props();

  const mobileTabs = ['lesson', 'code', 'tests'] as const;
  type MobileTab = (typeof mobileTabs)[number];

  const orderedLessonIds = $derived(trackDoc.chapters.flatMap((ch) => ch.lessonIds));

  let currentIndex = $state(0);
  $effect(() => {
    const maxIdx = Math.max(0, orderedLessonIds.length - 1);
    currentIndex = Math.min(Math.max(0, initialLessonIndex), maxIdx);
  });

  let code = $state('');
  let revealedHints = $state(0);
  let running = $state(false);
  let formatting = $state(false);
  let editorMaximized = $state(false);
  let execResult = $state<PythonExecutionResult | null>(null);
  let evalSummary = $state<EvaluationSummary | null>(null);
  let runtimeState = $state<PythonRuntimeState>({
    status: 'idle',
    pythonVersion: null,
    error: null,
  });
  let customStdin = $state('');
  let showResetConfirm = $state(false);
  let showSolutionConfirm = $state(false);
  let mobileTab = $state<MobileTab>('lesson');

  const currentLessonId = $derived(orderedLessonIds[currentIndex] ?? orderedLessonIds[0]);
  const lesson = $derived<Lesson | null>(
    currentLessonId ? trackDoc.lessons[currentLessonId] ?? null : null,
  );
  const lessonKey = $derived(lesson ? getLessonKey(track.id, lesson.id) : '');
  const draftKey = $derived(lesson ? getEditorDraftKey(track.id, lesson) : '');
  const isSharedProject = $derived(
    Boolean(lesson && lesson.projectType === 'series' && lesson.projectGroupId),
  );
  const lessonStatus = $derived(lessonKey ? progress.getStatus(lessonKey) : 'not_started');
  const lessonEnv = $derived(lesson ? getLessonEnvironment(lesson) : null);
  const usesStdin = $derived(
    Boolean(lessonEnv?.usesStdin || /\binput\s*\(/.test(code)),
  );

  const lessonSelectOptions = $derived(
    orderedLessonIds.map((id, idx) => ({
      value: String(idx),
      label: `${idx + 1}. ${trackDoc.lessons[id]?.title ?? id}`,
    })),
  );

  // Only reset studio state when the active lesson identity changes, never on keystrokes or completion
  let loadedLessonKey = '';
  $effect(() => {
    if (!lesson || !lessonKey || !draftKey) return;
    if (lessonKey === loadedLessonKey) return;
    loadedLessonKey = lessonKey;
    code = untrack(() => progress.getDraft(draftKey, lesson.starterCodes.python ?? ''));
    revealedHints = 0;
    execResult = null;
    evalSummary = null;
    customStdin = '';
  });

  function handleCodeChange(nextCode: string) {
    code = nextCode;
    if (draftKey) {
      progress.saveDraft(draftKey, nextCode);
    }
  }

  async function handleFormatCode() {
    if (formatting) return;
    formatting = true;
    try {
      const formatted = await formatPythonCode(code);
      if (formatted !== code) {
        code = formatted;
        if (draftKey) {
          progress.saveDraft(draftKey, formatted);
        }
        onNotify('Formatted with Ruff.', 'success');
      } else {
        onNotify('Code is already neatly formatted.', 'info');
      }
      playSound('tick');
    } catch (err) {
      playSound('error');
      const msg = err instanceof Error ? err.message : String(err);
      onNotify(`Could not format (fix syntax first): ${msg.split('\n')[0]}`, 'danger');
    } finally {
      formatting = false;
    }
  }

  async function runAndCheck(checkTests: boolean = true) {
    const runLesson = lesson;
    const runKey = lessonKey;
    const runDraftKey = draftKey;
    const runCode = code;
    const runEnv = lessonEnv;
    const runCustomStdin = customStdin;
    if (!runLesson || !runKey || !runDraftKey || running) return;

    running = true;
    try {
      if (checkTests) {
        const { summary, primaryExecution } = await runAndEvaluateLessonTests(
          runLesson.tests,
          runCode,
        );
        if (lessonKey !== runKey) return;

        execResult = primaryExecution;
        evalSummary = runLesson.tests.length > 0 ? summary : null;
        if (summary.passed) {
          progress.saveDraft(runDraftKey, runCode);
          progress.markCompleted(runKey);
          playSound('success');
          try {
            void confetti({
              particleCount: 80,
              spread: 70,
              origin: { y: 0.8 },
              disableForReducedMotion: true,
            });
          } catch {
            // Ignore canvas errors in headless environments
          }
          onNotify(
            runLesson.tests.length > 0
              ? 'All tests passed! Your solution is saved.'
              : 'Lesson marked complete.',
            'success',
          );
        } else {
          playSound('error');
        }
      } else {
        const res = await runPythonCode(runCode, {
          stdin: runCustomStdin.length > 0 ? runCustomStdin : runEnv?.sampleStdin,
          setupCode: runEnv?.defaultSetupCode,
          files: runEnv?.defaultFiles,
          timeoutMs: runEnv?.defaultTimeoutMs,
        });
        if (lessonKey !== runKey) return;

        execResult = res;
        evalSummary = null;
        playSound(res.error ? 'error' : 'pop');
      }
    } catch {
      playSound('error');
    } finally {
      running = false;
    }
  }

  function goNext() {
    if (currentIndex < orderedLessonIds.length - 1) {
      currentIndex += 1;
    }
  }

  function goPrev() {
    if (currentIndex > 0) {
      currentIndex -= 1;
    }
  }

  function revealNextHint() {
    if (lesson && revealedHints < lesson.hints.length) {
      revealedHints += 1;
    }
  }

  function confirmReset() {
    if (!lesson || !draftKey) return;
    progress.resetDraft(draftKey);
    code = lesson.starterCodes.python ?? '';
    execResult = null;
    evalSummary = null;
    showResetConfirm = false;
    playSound('tick');
    onNotify(
      isSharedProject ? 'Shared project workspace reset to starter code.' : 'Draft reset to starter code.',
      'info',
    );
  }

  function confirmShowSolution() {
    if (!lesson || !lessonKey || !draftKey) return;
    const sol = lesson.solutionCodes.python ?? '';
    if (sol) {
      code = sol;
      progress.saveDraft(draftKey, sol);
      progress.markAssisted(lessonKey);
      execResult = null;
      evalSummary = null;
      playSound('pop');
      onNotify('Solution loaded (marked as assisted).', 'info');
    }
    showSolutionConfirm = false;
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      playSound('pop');
      onNotify('Code copied to clipboard.', 'info');
    } catch {
      playSound('error');
      onNotify('Clipboard access unavailable.', 'danger');
    }
  }

  onMount(() => {
    const unsubRuntime = subscribePythonRuntimeState((next) => {
      runtimeState = next;
    });
    void warmUpPythonRuntime();

    const onKeydown = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const action = matchStudioShortcut(e, false);
      if (!action) return;

      if (action === 'zoom_in') {
        e.preventDefault();
        onSetEditorFontSize(editorFontSize + 1);
      } else if (action === 'zoom_out') {
        e.preventDefault();
        onSetEditorFontSize(editorFontSize - 1);
      } else if (action === 'zoom_reset') {
        e.preventDefault();
        onSetEditorFontSize(EDITOR_FONT_SIZE.default);
      } else if (action === 'run_tests') {
        e.preventDefault();
        void runAndCheck(true);
      } else if (action === 'run_only') {
        e.preventDefault();
        void runAndCheck(false);
      } else if (action === 'next_lesson') {
        e.preventDefault();
        goNext();
      } else if (action === 'prev_lesson') {
        e.preventDefault();
        goPrev();
      } else if (action === 'reveal_hint') {
        e.preventDefault();
        revealNextHint();
      }
    };

    window.addEventListener('keydown', onKeydown);
    return () => {
      unsubRuntime();
      window.removeEventListener('keydown', onKeydown);
    };
  });
</script>

<div class="h-screen w-screen overflow-hidden flex flex-col bg-[var(--color-canvas)] text-[var(--color-text)]">
  <header
    data-tauri-drag-region
    class="h-14 px-3 flex items-center justify-between gap-2 shrink-0"
  >
    <div data-tauri-drag-region class="flex items-center gap-2 min-w-0">
      <Button variant="secondary" size="sm" dataSound="tick" onclick={onBack}>
        <ArrowLeft size={15} />
        <span class="hidden sm:inline">Module</span>
      </Button>
      <PyLoveMark size={28} />
      <div class="hidden md:flex items-center gap-1.5 text-sm font-bold truncate">
        <span class="text-[var(--color-text-muted)] truncate max-w-[180px]">
          {formatLevelShortTitle(level)}
        </span>
        <span class="text-[var(--color-text-muted)]">/</span>
        <span class="truncate max-w-[220px]">{track.title}</span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <SelectMenu
        options={lessonSelectOptions}
        value={String(currentIndex)}
        ariaLabel="Select lesson"
        onChange={(v) => (currentIndex = Number(v))}
      />

      <UtilityButtons {dark} {hasUpdateDot} {onToggleTheme} {onOpenSettings} alignRightEdge={true} />
    </div>
  </header>

  <div class="flex lg:hidden px-3 pb-2 gap-2 shrink-0">
    {#each mobileTabs as tab}
      <button
        type="button"
        data-sound="tick"
        onclick={() => (mobileTab = tab)}
        class="flex-1 h-10 rounded-[12px] border-2 border-[var(--border-ink)] text-xs font-extrabold uppercase {mobileTab === tab ? 'bg-[#FFD43B] text-[#111827]' : 'bg-[var(--color-surface)]'}"
      >
        {tab}
      </button>
    {/each}
  </div>

  {#if lesson}
    <div class="flex-1 min-h-0 px-3 pb-2 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
      <LessonPane
        {lesson}
        {currentIndex}
        totalLessons={orderedLessonIds.length}
        {lessonStatus}
        {revealedHints}
        visibleOnMobile={mobileTab === 'lesson'}
        hiddenOnDesktop={editorMaximized}
        onRevealNextHint={revealNextHint}
      />

      <section
        aria-label="Python code editor"
        class="{mobileTab === 'code' ? 'flex' : 'hidden'} lg:flex {editorMaximized ? 'lg:col-span-9' : 'lg:col-span-5'} flex-col fiction-sheet overflow-hidden min-h-0"
      >
        <EditorToolbar
          {isSharedProject}
          projectTitle={lesson.projectTitle}
          {editorFontSize}
          {formatting}
          {editorMaximized}
          {onSetEditorFontSize}
          onFormat={handleFormatCode}
          onCopy={copyCode}
          onRequestReset={() => (showResetConfirm = true)}
          onToggleMaximize={() => (editorMaximized = !editorMaximized)}
        />

        <div class="flex-1 min-h-0 overflow-hidden">
          <PythonEditor
            docKey={draftKey}
            value={code}
            {dark}
            fontSize={editorFontSize}
            knownGlobals={lessonEnv?.knownGlobals ?? []}
            onChange={handleCodeChange}
            onChangeFontSize={onSetEditorFontSize}
          />
        </div>
      </section>

      <ConsolePane
        tests={lesson.tests}
        {execResult}
        {evalSummary}
        {runtimeState}
        {usesStdin}
        {customStdin}
        sampleStdin={lessonEnv?.sampleStdin ?? ''}
        fixtureFiles={lessonEnv?.fixtureFiles ?? []}
        knownGlobals={lessonEnv?.knownGlobals ?? []}
        onChangeStdin={(v) => (customStdin = v)}
        visibleOnMobile={mobileTab === 'tests'}
      />
    </div>

    <footer class="h-16 px-4 flex items-center justify-between gap-3 shrink-0">
      <div class="flex items-center gap-2">
        <Button variant="secondary" size="sm" dataSound="tick" disabled={currentIndex === 0} onclick={goPrev}>
          <ArrowLeft size={15} />
          <span class="hidden sm:inline">Previous</span>
        </Button>

        {#if lesson.solutionCodes.python.trim()}
          <Button variant="secondary" size="sm" onclick={() => (showSolutionConfirm = true)}>
            <Eye size={15} />
            <span class="hidden sm:inline">Show Solution</span>
          </Button>
        {/if}
      </div>

      <div class="flex items-center gap-2">
        {#if evalSummary?.passed && currentIndex < orderedLessonIds.length - 1}
          <Button variant="primary" onclick={goNext}>
            <span>Continue</span>
            <ArrowRight size={16} />
          </Button>
        {:else}
          <Button variant="primary" dataSound="none" loading={running} onclick={() => runAndCheck(true)}>
            <Play size={15} />
            <span>Run & Check</span>
            <kbd class="fiction-kbd hidden sm:inline-flex ml-1">Ctrl+Enter</kbd>
          </Button>
        {/if}
      </div>
    </footer>
  {/if}
</div>

<ConfirmDialog
  open={showResetConfirm}
  title={isSharedProject ? 'Reset Shared Project Workspace?' : 'Reset Lesson Draft?'}
  message={isSharedProject
    ? 'This replaces your shared workspace code across all steps of this project with the starter code.'
    : 'Your current edits for this lesson will be replaced with the original starter code. Other lessons will not be affected.'}
  confirmLabel={isSharedProject ? 'Reset Workspace' : 'Reset Draft'}
  danger={true}
  confirmSound="none"
  onConfirm={confirmReset}
  onCancel={() => (showResetConfirm = false)}
/>

<ConfirmDialog
  open={showSolutionConfirm}
  title="Reveal Reference Solution?"
  message="Loading the solution replaces your current draft and marks this lesson as Assisted instead of solved independently."
  confirmLabel="Show Solution"
  confirmSound="none"
  onConfirm={confirmShowSolution}
  onCancel={() => (showSolutionConfirm = false)}
/>
