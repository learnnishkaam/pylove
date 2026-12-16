<script lang="ts">
  import { Moon, Sun, Settings } from '@lucide/svelte';
  import Button from './Button.svelte';
  import Tooltip from './Tooltip.svelte';
  import WindowControls from './WindowControls.svelte';

  interface Props {
    dark: boolean;
    onToggleTheme: () => void;
    onOpenSettings: () => void;
    hasUpdateDot?: boolean;
    alignRightEdge?: boolean;
  }

  let {
    dark,
    onToggleTheme,
    onOpenSettings,
    hasUpdateDot = false,
    alignRightEdge = false,
  }: Props = $props();
</script>

<Tooltip text={dark ? 'Warm Cream theme' : 'Storybook Night theme'}>
  <Button variant="secondary" size="sm" dataSound="tick" ariaLabel="Toggle theme" onclick={onToggleTheme}>
    {#if dark}
      <Sun size={16} />
    {:else}
      <Moon size={16} />
    {/if}
  </Button>
</Tooltip>

<Tooltip text={hasUpdateDot ? 'Settings (Update available)' : 'Settings (?)'}>
  <div class="relative inline-flex">
    <Button variant="secondary" size="sm" ariaLabel="Settings" onclick={onOpenSettings}>
      <Settings size={16} />
    </Button>
    {#if hasUpdateDot}
      <span
        class="pointer-events-none absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#F59E0B] border-2 border-[var(--border-ink)]"
        aria-label="Update available"
      ></span>
    {/if}
  </div>
</Tooltip>

<Tooltip text="GitHub (learnnishkaam/pylove)">
  <a
    href="https://github.com/learnnishkaam/pylove"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="GitHub"
    class="inline-flex items-center justify-center h-10 w-10 rounded-[14px] border-2 border-[var(--border-ink)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-canvas-soft)] transition-transform duration-100 active:translate-y-[1px]"
  >
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
    </svg>
  </a>
</Tooltip>

<Tooltip text="Buy Me a Coffee (@haydermuhib)" align={alignRightEdge ? 'right' : 'center'}>
  <a
    href="https://buymeacoffee.com/haydermuhib"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Buy Me a Coffee"
    class="inline-flex items-center justify-center h-10 w-10 rounded-[14px] border-2 border-[var(--border-ink)] bg-[#FFD43B] text-[#111827] hover:bg-[#facc15] transition-transform duration-100 active:translate-y-[1px]"
  >
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
      <path d="M20.216 6.415l-.132-.666c-.119-.598-.388-1.163-1.001-1.379-.197-.069-.42-.098-.57-.241-.152-.143-.196-.366-.231-.572-.065-.378-.125-.756-.192-1.133-.057-.325-.102-.69-.25-.987-.195-.4-.597-.634-.996-.788a5.723 5.723 0 00-.626-.194c-1-.263-2.05-.36-3.077-.416a25.834 25.834 0 00-3.7.062c-.915.083-1.88.184-2.75.5-.318.116-.646.256-.888.501-.297.302-.393.77-.177 1.146.154.267.415.456.692.58.36.162.737.284 1.123.366 1.075.238 2.189.331 3.287.37 1.218.05 2.437.01 3.65-.118.299-.033.598-.073.896-.119.354-.054.577-.37.456-.716-.088-.252-.348-.409-.618-.366-.788.126-1.584.2-2.382.228-.76.027-1.523.01-2.28-.062-.454-.043-.908-.108-1.356-.2-.21-.043-.425-.093-.614-.195-.102-.054-.21-.136-.232-.257-.025-.135.098-.24.212-.295.442-.213.95-.296 1.434-.358a22.028 22.028 0 014.66-.07c.823.063 1.653.165 2.444.413.173.054.345.125.49.24.132.104.228.248.268.412.044.185.072.374.104.562l.148.878H5.052c-.576 0-1.08.435-1.158 1.006l-.155 1.135a1.15 1.15 0 001.14 1.307h.527l.872 9.485a3.01 3.01 0 003 2.742h5.444a3.01 3.01 0 003-2.742l.872-9.485h.527a1.15 1.15 0 001.14-1.307l-.045-.328zM16.48 19.37a1.505 1.505 0 01-1.5 1.37H9.536a1.505 1.505 0 01-1.5-1.37l-.824-8.953h10.092l-.824 8.953zm2.192-10.453H5.844l.078-.57h12.672l.078.57z" />
    </svg>
  </a>
</Tooltip>

<WindowControls />
