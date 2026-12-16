<script lang="ts">
  import type { Snippet } from 'svelte';

  type ButtonVariant = 'primary' | 'ink' | 'secondary' | 'danger' | 'ghost';
  type ButtonSize = 'sm' | 'md';
  type ButtonSound = 'click' | 'tick' | 'pop' | 'none';

  interface Props {
    variant?: ButtonVariant;
    size?: ButtonSize;
    disabled?: boolean;
    loading?: boolean;
    type?: 'button' | 'submit' | 'reset';
    ariaLabel?: string;
    dataSound?: ButtonSound;
    className?: string;
    onclick?: (e: MouseEvent) => void;
    children: Snippet;
  }

  let {
    variant = 'secondary',
    size = 'md',
    disabled = false,
    loading = false,
    type = 'button',
    ariaLabel,
    dataSound,
    className = '',
    onclick,
    children,
  }: Props = $props();

  const variantClasses: Record<ButtonVariant, string> = {
    primary: 'bg-[#FFD43B] text-[#111827] border-[var(--border-ink)] hover:bg-[#facc15]',
    ink: 'bg-[var(--color-primary)] text-[var(--color-surface)] border-[var(--border-ink)]',
    secondary: 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--border-ink)] hover:bg-[var(--color-canvas-soft)]',
    danger: 'bg-[#DC2626] text-white border-[var(--border-ink)] hover:bg-[#b91c1c]',
    ghost: 'bg-transparent text-[var(--color-text)] border-transparent hover:border-[var(--border-ink)] hover:bg-[var(--color-surface)]',
  };

  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'h-10 px-3 text-sm rounded-[14px] gap-1.5',
    md: 'h-10 px-4 text-sm rounded-full gap-2',
  };
</script>

<button
  {type}
  disabled={disabled || loading}
  aria-label={ariaLabel}
  aria-busy={loading ? 'true' : undefined}
  data-sound={dataSound}
  {onclick}
  class="inline-flex items-center justify-center whitespace-nowrap font-bold border-2 transition-transform duration-100 select-none disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-[1px] {variantClasses[variant]} {sizeClasses[size]} {className}"
>
  {#if loading}
    <svg class="w-4 h-4 animate-spin shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3" stroke-opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
    </svg>
  {/if}
  {@render children()}
</button>
