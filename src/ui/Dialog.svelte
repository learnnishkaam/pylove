<script lang="ts">
  import type { Snippet } from 'svelte';
  import { X } from '@lucide/svelte';
  import Button from './Button.svelte';
  import { trapModalFocus } from './modalFocusTrap';

  interface Props {
    open: boolean;
    title: string;
    onClose: () => void;
    closeOnBackdrop?: boolean;
    children: Snippet;
    footer?: Snippet;
  }

  let {
    open,
    title,
    onClose,
    closeOnBackdrop = true,
    children,
    footer,
  }: Props = $props();

  const titleId = $props.id();

  function handleBackdropClick(e: MouseEvent) {
    if (closeOnBackdrop && e.target === e.currentTarget) {
      onClose();
    }
  }
</script>

{#if open}
  <div
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#222222]/55"
    role="presentation"
    onclick={handleBackdropClick}
  >
    <div
      use:trapModalFocus={{ onClose }}
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      class="w-full max-w-lg max-h-[85vh] flex flex-col bg-[var(--color-surface)] text-[var(--color-text)] border-[3px] border-[var(--border-ink)] rounded-[24px] overflow-hidden"
    >
      <div class="flex items-center justify-between px-6 py-4 border-b-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)]">
        <h2 id={titleId} class="text-xl font-extrabold m-0">{title}</h2>
        <Button variant="ghost" size="sm" dataSound="tick" ariaLabel="Close dialog" onclick={onClose}>
          <X size={18} />
        </Button>
      </div>

      <div class="p-6 overflow-y-auto flex-1">
        {@render children()}
      </div>

      {#if footer}
        <div class="px-6 py-4 border-t-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] flex items-center justify-end gap-3">
          {@render footer()}
        </div>
      {/if}
    </div>
  </div>
{/if}
