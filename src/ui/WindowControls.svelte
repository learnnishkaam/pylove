<script lang="ts">
  import { Minus, Square, X } from '@lucide/svelte';
  import { isTauriDesktop } from '@/desktop/updater';

  const isTauri = isTauriDesktop();

  interface TauriWindow extends Window {
    __TAURI_INTERNALS__?: {
      invoke: (cmd: string, args: { label: string }) => Promise<void>;
    };
  }

  function invokeWindow(cmd: string) {
    const internals = (window as TauriWindow).__TAURI_INTERNALS__;
    internals?.invoke(`plugin:window|${cmd}`, { label: 'main' }).catch(() => {});
  }
</script>

{#if isTauri}
  <div class="flex items-center gap-1 ml-1 pl-2 border-l-2 border-[var(--border-ink)] shrink-0">
    <button
      type="button"
      onclick={() => invokeWindow('minimize')}
      class="inline-flex items-center justify-center h-9 w-9 rounded-[12px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-canvas-soft)] transition-transform duration-100 active:translate-y-[1px] cursor-pointer"
      title="Minimize"
      aria-label="Minimize window"
    >
      <Minus size={15} />
    </button>
    <button
      type="button"
      onclick={() => invokeWindow('toggle_maximize')}
      class="inline-flex items-center justify-center h-9 w-9 rounded-[12px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-canvas-soft)] transition-transform duration-100 active:translate-y-[1px] cursor-pointer"
      title="Maximize / Restore"
      aria-label="Maximize or restore window"
    >
      <Square size={13} />
    </button>
    <button
      type="button"
      data-sound="tick"
      onclick={() => invokeWindow('close')}
      class="inline-flex items-center justify-center h-9 w-9 rounded-[12px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[#DC2626] hover:text-white transition-transform duration-100 active:translate-y-[1px] cursor-pointer"
      title="Close"
      aria-label="Close window"
    >
      <X size={15} />
    </button>
  </div>
{/if}
