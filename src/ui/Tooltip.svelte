<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    text: string;
    position?: 'top' | 'bottom';
    align?: 'center' | 'right' | 'left';
    children: Snippet;
  }

  let { text, position = 'bottom', align = 'center', children }: Props = $props();
  const tipId = $props.id();
  let visible = $state(false);

  const alignClasses: Record<'center' | 'right' | 'left', string> = {
    center: 'left-1/2 -translate-x-1/2',
    right: 'right-0',
    left: 'left-0',
  };

  function handleWindowKeydown(e: KeyboardEvent) {
    if (visible && e.key === 'Escape') {
      visible = false;
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<span
  class="relative inline-flex"
  role="group"
  aria-describedby={visible ? tipId : undefined}
  onmouseenter={() => (visible = true)}
  onmouseleave={() => (visible = false)}
  onfocusin={() => (visible = true)}
  onfocusout={() => (visible = false)}
>
  {@render children()}
  {#if visible}
    <span
      id={tipId}
      role="tooltip"
      class="pointer-events-none absolute z-50 whitespace-nowrap px-3 py-1.5 text-xs font-bold rounded-[10px] border-2 border-[var(--border-ink)] bg-[var(--color-primary)] text-[var(--color-surface)] {alignClasses[align]} {position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'}"
    >
      {text}
    </span>
  {/if}
</span>
