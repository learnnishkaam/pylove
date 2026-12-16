<script lang="ts">
  import { CheckCircle2, XCircle, Terminal, FileCode2, Keyboard } from '@lucide/svelte';
  import type { LessonTest } from '@/curriculum/core';
  import type { PythonExecutionResult, PythonRuntimeState } from '@/python/runtime/runner';
  import type { EvaluationSummary } from '@/python/validator/validator';

  interface Props {
    tests: LessonTest[];
    execResult: PythonExecutionResult | null;
    evalSummary: EvaluationSummary | null;
    runtimeState?: PythonRuntimeState;
    visibleOnMobile: boolean;
    usesStdin?: boolean;
    customStdin?: string;
    sampleStdin?: string;
    fixtureFiles?: string[];
    knownGlobals?: string[];
    onChangeStdin?: (value: string) => void;
  }

  let {
    tests,
    execResult,
    evalSummary,
    runtimeState = { status: 'idle', pythonVersion: null, error: null },
    visibleOnMobile,
    usesStdin = false,
    customStdin = '',
    sampleStdin = '',
    fixtureFiles = [],
    knownGlobals = [],
    onChangeStdin,
  }: Props = $props();
</script>

<section
  aria-label="Console output and tests"
  class="{visibleOnMobile ? 'flex' : 'hidden'} lg:flex lg:col-span-3 flex-col fiction-sheet overflow-hidden min-h-0"
>
  <div class="px-4 py-3 border-b-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] flex items-center justify-between gap-2 shrink-0">
    <span class="text-xs font-extrabold uppercase flex items-center gap-1.5">
      <Terminal size={14} />
      <span>Console & Tests</span>
    </span>
    {#if evalSummary}
      <span class="text-xs font-mono font-bold tabular-nums">
        {evalSummary.passedCount}/{evalSummary.totalCount} passed
      </span>
    {:else}
      <span class="text-xs font-mono font-bold text-[var(--color-text-muted)] tabular-nums">
        {tests.length} test{tests.length === 1 ? '' : 's'}
      </span>
    {/if}
  </div>

  {#if fixtureFiles.length > 0 || knownGlobals.length > 0}
    <div class="px-3 py-2 border-b-2 border-[var(--border-ink)] bg-[var(--color-surface-muted)] flex flex-wrap items-center gap-1.5 text-[11px] font-mono shrink-0">
      {#if fixtureFiles.length > 0}
        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] border border-[var(--border-ink)] bg-[var(--color-surface)] font-bold">
          <FileCode2 size={11} />
          <span>Files: {fixtureFiles.join(', ')}</span>
        </span>
      {/if}
      {#if knownGlobals.length > 0}
        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] border border-[var(--border-ink)] bg-[var(--color-surface)] font-bold">
          <span>Pre-set: {knownGlobals.join(', ')}</span>
        </span>
      {/if}
    </div>
  {/if}

  <div class="p-4 border-b-2 border-[var(--border-ink)] bg-[#1C1A18] text-[#FAF5EE] font-mono text-xs min-h-[120px] max-h-[210px] overflow-y-auto shrink-0">
    <div class="flex items-center justify-between gap-2 text-[#A8A29E] mb-1.5">
      <span>$ python main.py</span>
      {#if execResult}
        <span class="text-[11px]">
          {execResult.pythonVersion ? `Python ${execResult.pythonVersion} (Pyodide)` : 'Pyodide'} · {execResult.durationMs}ms
        </span>
      {:else if runtimeState.status === 'loading'}
        <span class="text-[11px] text-[#FFD43B]">Loading Python runtime...</span>
      {:else if runtimeState.status === 'ready'}
        <span class="text-[11px] text-[#86EFAC]">Python {runtimeState.pythonVersion} ready</span>
      {:else if runtimeState.status === 'error'}
        <span class="text-[11px] text-[#FCA5A5]">Runtime error</span>
      {/if}
    </div>
    {#if execResult}
      {#if execResult.stdout}
        <pre class="m-0 text-[#FAF5EE] whitespace-pre-wrap">{execResult.stdout}</pre>
      {/if}
      {#if execResult.error}
        <pre class="m-0 mt-1 text-[#FCA5A5] whitespace-pre-wrap">{execResult.error}</pre>
      {:else if !execResult.stdout}
        <span class="text-[#A8A29E]">(no stdout output)</span>
      {/if}
    {:else}
      <span class="text-[#A8A29E]">Press Ctrl+Enter to run your Python code.</span>
    {/if}
  </div>

  {#if usesStdin && onChangeStdin}
    <div class="px-3 py-2 border-b-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] shrink-0">
      <label
        for="pylove-stdin-input"
        class="flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase text-[var(--color-text-muted)] mb-1"
      >
        <span class="inline-flex items-center gap-1">
          <Keyboard size={12} />
          <span>Run Input (stdin)</span>
        </span>
        <span class="font-mono font-semibold normal-case">1 value per line</span>
      </label>
      <textarea
        id="pylove-stdin-input"
        name="stdin"
        rows={2}
        value={customStdin}
        placeholder={sampleStdin ? `Default sample:\n${sampleStdin}` : 'Enter input lines for Run...'}
        oninput={(e) => onChangeStdin((e.currentTarget as HTMLTextAreaElement).value)}
        class="w-full px-2.5 py-1.5 rounded-[10px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] text-[var(--color-text)] font-mono text-xs resize-none focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-color)]"
      ></textarea>
    </div>
  {/if}

  <div class="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5" aria-live="polite">
    {#if evalSummary}
      {#each evalSummary.results as res (res.index)}
        <div class="p-3 rounded-[14px] border-2 border-[var(--border-ink)] {res.passed ? 'bg-[var(--color-success-bg)] text-[var(--color-success-ink)]' : 'bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)]'}">
          <div class="flex items-start gap-2 text-xs font-extrabold">
            {#if res.passed}
              <CheckCircle2 size={15} class="shrink-0 mt-0.5" />
            {:else}
              <XCircle size={15} class="shrink-0 mt-0.5" />
            {/if}
            <span>{res.description}</span>
          </div>
          {#if res.error}
            <div class="mt-1.5 text-xs font-mono opacity-90 break-words">{res.error}</div>
          {/if}
        </div>
      {/each}
    {:else if tests.length > 0}
      {#each tests as test, i}
        <div class="p-3 rounded-[14px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] text-xs font-semibold">
          <span class="font-mono font-bold mr-1.5">#{i + 1}</span>
          <span>{test.description}</span>
        </div>
      {/each}
    {:else}
      <div class="p-4 rounded-[16px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] text-center">
        <p class="m-0 text-sm font-bold">Reading & Exploration Lesson</p>
        <p class="mt-1 mb-0 text-xs text-[var(--color-text-muted)]">
          Run any experiment in the editor or click Run & Check to mark this lesson complete.
        </p>
      </div>
    {/if}
  </div>
</section>
