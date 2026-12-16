<script lang="ts">
  import type { LessonStatus } from '@/curriculum/progressStore';

  interface Props {
    status: LessonStatus;
  }

  let { status }: Props = $props();
</script>

{#if status === 'completed'}
  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-success-bg)] text-[var(--color-success-ink)]">
    Passed
  </span>
{:else if status === 'assisted'}
  <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-warning-bg)] text-[var(--color-warning-ink)]">
    Assisted
  </span>
{/if}
