<script lang="ts">
  import {
    Copy,
    Layers,
    Maximize2,
    Minimize2,
    Minus,
    Plus,
    RotateCcw,
    Wand2,
  } from '@lucide/svelte';
  import Button from '@/ui/Button.svelte';
  import Tooltip from '@/ui/Tooltip.svelte';
  import { EDITOR_FONT_SIZE } from './shortcuts';

  interface Props {
    isSharedProject: boolean;
    projectTitle?: string;
    editorFontSize: number;
    formatting: boolean;
    editorMaximized: boolean;
    onSetEditorFontSize: (size: number) => void;
    onFormat: () => void;
    onCopy: () => void;
    onRequestReset: () => void;
    onToggleMaximize: () => void;
  }

  let {
    isSharedProject,
    projectTitle,
    editorFontSize,
    formatting,
    editorMaximized,
    onSetEditorFontSize,
    onFormat,
    onCopy,
    onRequestReset,
    onToggleMaximize,
  }: Props = $props();
</script>

<div class="px-3 py-2 border-b-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] flex flex-wrap items-center justify-between gap-2 shrink-0">
  <div class="flex items-center gap-2 min-w-0">
    <span class="font-mono text-xs font-bold px-2.5 py-1 rounded-[10px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)]">
      main.py
    </span>
    {#if isSharedProject}
      <Tooltip text="Shared editor workspace across all steps of {projectTitle ?? 'this project'}" align="left">
        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[#7DD3FC] text-[#111827] text-[11px] font-black">
          <Layers size={11} />
          <span class="hidden xl:inline">Shared Workspace</span>
          <span class="xl:hidden">Shared</span>
        </span>
      </Tooltip>
    {/if}
  </div>

  <div class="flex items-center gap-1.5">
    <div class="inline-flex items-center rounded-[12px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] overflow-hidden h-9">
      <button
        type="button"
        data-sound="tick"
        aria-label="Decrease editor font size"
        title="Decrease font size (Ctrl -)"
        disabled={editorFontSize <= EDITOR_FONT_SIZE.min}
        onclick={() => onSetEditorFontSize(editorFontSize - 1)}
        class="h-full px-2 inline-flex items-center justify-center hover:bg-[var(--color-canvas-soft)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <Minus size={13} />
      </button>
      <button
        type="button"
        data-sound="tick"
        title="Reset font size to {EDITOR_FONT_SIZE.default}px (Ctrl 0)"
        onclick={() => onSetEditorFontSize(EDITOR_FONT_SIZE.default)}
        class="h-full px-1.5 font-mono text-[11px] font-extrabold tabular-nums border-x border-[var(--border-ink)]/25 hover:bg-[var(--color-canvas-soft)] transition-colors"
      >
        {editorFontSize}px
      </button>
      <button
        type="button"
        data-sound="tick"
        aria-label="Increase editor font size"
        title="Increase font size (Ctrl +)"
        disabled={editorFontSize >= EDITOR_FONT_SIZE.max}
        onclick={() => onSetEditorFontSize(editorFontSize + 1)}
        class="h-full px-2 inline-flex items-center justify-center hover:bg-[var(--color-canvas-soft)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <Plus size={13} />
      </button>
    </div>

    <Tooltip text="Format Python code (Ruff)">
      <Button
        variant="secondary"
        size="sm"
        dataSound="none"
        loading={formatting}
        ariaLabel="Format Python code"
        onclick={onFormat}
      >
        <Wand2 size={14} />
        <span class="hidden sm:inline">Format</span>
      </Button>
    </Tooltip>

    <Tooltip text="Copy code">
      <Button variant="ghost" size="sm" dataSound="none" ariaLabel="Copy code" onclick={onCopy}>
        <Copy size={15} />
      </Button>
    </Tooltip>

    <Tooltip text={isSharedProject ? 'Reset shared project workspace' : 'Reset draft to starter code'}>
      <Button variant="secondary" size="sm" dataSound="tick" ariaLabel="Reset code" onclick={onRequestReset}>
        <RotateCcw size={14} />
        <span class="hidden xl:inline">Reset</span>
      </Button>
    </Tooltip>

    <div class="hidden lg:block">
      <Tooltip text={editorMaximized ? 'Restore lesson pane' : 'Maximize code editor'} align="right">
        <Button
          variant={editorMaximized ? 'primary' : 'secondary'}
          size="sm"
          dataSound="tick"
          ariaLabel={editorMaximized ? 'Minimize code editor' : 'Maximize code editor'}
          onclick={onToggleMaximize}
        >
          {#if editorMaximized}
            <Minimize2 size={15} />
          {:else}
            <Maximize2 size={15} />
          {/if}
        </Button>
      </Tooltip>
    </div>
  </div>
</div>
