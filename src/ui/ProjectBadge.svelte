<script lang="ts">
  import { Hammer, Layers, Trophy } from '@lucide/svelte';
  import type { ProjectType } from '@/curriculum/core';

  interface Props {
    projectType?: ProjectType;
    projectStep?: number;
    projectTotalSteps?: number;
    stepPrefix?: 'Project' | 'Step';
    seriesSuffix?: string;
  }

  let {
    projectType,
    projectStep,
    projectTotalSteps,
    stepPrefix = 'Project',
    seriesSuffix,
  }: Props = $props();
</script>

{#if projectType === 'capstone'}
  <span class="inline-flex items-center gap-1 text-[11px] font-black uppercase px-2 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[#FFD43B] text-[#111827]">
    <Trophy size={11} />
    <span>Capstone</span>
  </span>
{:else if projectType === 'series'}
  <span class="inline-flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[#7DD3FC] text-[#111827]">
    <Layers size={11} />
    <span>
      {projectStep && projectTotalSteps ? `${stepPrefix} ${projectStep}/${projectTotalSteps}` : 'Project Series'}{#if seriesSuffix} · {seriesSuffix}{/if}
    </span>
  </span>
{:else if projectType === 'single'}
  <span class="inline-flex items-center gap-1 text-[11px] font-black uppercase px-2 py-0.5 rounded-full border-2 border-[var(--border-ink)] bg-[#FDA4AF] text-[#111827]">
    <Hammer size={11} />
    <span>Mini-Project</span>
  </span>
{/if}
