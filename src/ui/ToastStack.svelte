<script lang="ts">
  import { X } from '@lucide/svelte';

  export interface ToastItem {
    id: number;
    message: string;
    tone: 'info' | 'success' | 'danger';
  }

  interface Props {
    toasts: ToastItem[];
    onDismiss: (id: number) => void;
  }

  let { toasts, onDismiss }: Props = $props();

  const dotColors: Record<ToastItem['tone'], string> = {
    info: 'bg-[#2B6CB0]',
    success: 'bg-[#16A34A]',
    danger: 'bg-[#DC2626]',
  };
</script>

<div
  class="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
  role="status"
  aria-live="polite"
>
  {#each toasts as toast (toast.id)}
    <div class="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-[16px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] text-[var(--color-text)] text-sm font-bold">
      <span class="w-2.5 h-2.5 rounded-full shrink-0 {dotColors[toast.tone]}"></span>
      <span class="flex-1">{toast.message}</span>
      <button
        type="button"
        data-sound="tick"
        aria-label="Dismiss notification"
        onclick={() => onDismiss(toast.id)}
        class="p-1 rounded-lg hover:bg-[var(--color-canvas-soft)]"
      >
        <X size={14} />
      </button>
    </div>
  {/each}
</div>
