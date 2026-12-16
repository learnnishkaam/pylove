<script module lang="ts">
  export interface SelectOption<V extends string = string> {
    value: V;
    label: string;
  }
</script>

<script lang="ts" generics="T extends string = string">
  import { ChevronDown, Check } from '@lucide/svelte';

  interface Props {
    options: readonly SelectOption<T>[];
    value: T;
    ariaLabel: string;
    onChange: (value: T) => void;
  }

  let { options, value, ariaLabel, onChange }: Props = $props();

  let open = $state(false);
  let activeIndex = $state(0);
  let rootEl = $state<HTMLDivElement | null>(null);
  let triggerEl = $state<HTMLButtonElement | null>(null);

  const selectedIndex = $derived(
    Math.max(0, options.findIndex((opt) => opt.value === value)),
  );

  const selectedLabel = $derived(options[selectedIndex]?.label ?? '');

  function openMenu() {
    activeIndex = selectedIndex;
    open = true;
  }

  function closeMenu(restoreFocus: boolean = false) {
    open = false;
    if (restoreFocus) {
      triggerEl?.focus();
    }
  }

  function choose(val: T) {
    onChange(val);
    closeMenu(true);
  }

  $effect(() => {
    if (!open) return;

    const handleOutside = (e: PointerEvent) => {
      if (rootEl && e.target instanceof Node && !rootEl.contains(e.target)) {
        closeMenu(false);
      }
    };

    window.addEventListener('pointerdown', handleOutside, true);
    return () => window.removeEventListener('pointerdown', handleOutside, true);
  });

  function handleKeydown(e: KeyboardEvent) {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu();
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % Math.max(1, options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + options.length) % Math.max(1, options.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      activeIndex = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      activeIndex = Math.max(0, options.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const chosen = options[activeIndex];
      if (chosen) choose(chosen.value);
    } else if (e.key === 'Tab') {
      closeMenu(false);
    }
  }
</script>

<div bind:this={rootEl} class="relative inline-block" role="presentation" onkeydown={handleKeydown}>
  <button
    bind:this={triggerEl}
    type="button"
    aria-label={ariaLabel}
    aria-haspopup="listbox"
    aria-expanded={open}
    onclick={() => (open ? closeMenu(false) : openMenu())}
    class="h-10 px-3.5 rounded-[14px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] text-[var(--color-text)] text-sm font-bold inline-flex items-center justify-between gap-2 min-w-[168px] max-w-[230px] hover:bg-[var(--color-canvas-soft)]"
  >
    <span class="truncate">{selectedLabel}</span>
    <ChevronDown size={16} class="shrink-0 transition-transform {open ? 'rotate-180' : ''}" />
  </button>

  {#if open}
    <div
      role="listbox"
      aria-label={ariaLabel}
      class="absolute right-0 mt-2 w-64 max-h-64 overflow-y-auto z-50 rounded-[16px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] p-1.5"
    >
      {#each options as opt, idx (opt.value)}
        {@const isSelected = opt.value === value}
        {@const isHighlighted = idx === activeIndex}
        <button
          type="button"
          role="option"
          tabindex="-1"
          aria-selected={isSelected}
          onmouseenter={() => (activeIndex = idx)}
          onclick={() => choose(opt.value)}
          class="w-full text-left px-3 py-2 rounded-[10px] text-sm font-semibold flex items-center justify-between gap-2 transition-colors {isSelected
            ? 'bg-[#FFD43B] text-[#111827]'
            : isHighlighted
              ? 'bg-[var(--color-canvas-soft)] text-[var(--color-text)]'
              : 'text-[var(--color-text)]'}"
        >
          <span class="truncate">{opt.label}</span>
          {#if isSelected}
            <Check size={15} class="shrink-0" />
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</div>
