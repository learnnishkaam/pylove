<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Settings,
    Sliders,
    Keyboard,
    Database,
    RefreshCw,
    X,
    Sun,
    Moon,
    Download,
    Upload,
    Trash2,
    Type,
    Volume2,
    VolumeX,
  } from '@lucide/svelte';
  import type { ReactiveProgress } from '@/curriculum/progressState.svelte';
  import { EDITOR_FONT_SIZE, STUDIO_SHORTCUT_DOCS } from '@/studio/shortcuts';
  import {
    getSoundVolume,
    isSoundEnabled,
    playSound,
    setSoundEnabled,
    setSoundVolume,
  } from '@/desktop/sound';
  import {
    CURRENT_WEB_VERSION,
    isTauriDesktop,
    getAppVersion,
    checkForAppUpdate,
    formatBytes,
    type AppUpdateInfo,
    type UpdateProgress,
  } from '@/desktop/updater';
  import Button from './Button.svelte';
  import { trapModalFocus } from './modalFocusTrap';

  export type SettingsTab = 'general' | 'shortcuts' | 'backup' | 'updates';

  interface Props {
    open: boolean;
    initialTab?: SettingsTab;
    dark: boolean;
    editorFontSize: number;
    progress: ReactiveProgress;
    availableUpdate?: AppUpdateInfo | null;
    isInstallingUpdate?: boolean;
    updateProgress?: UpdateProgress | null;
    updateInstallError?: string;
    onInstallUpdate?: (update?: AppUpdateInfo | null) => Promise<void> | void;
    onUpdateChecked?: (res: AppUpdateInfo) => void;
    onSetTheme: (isDark: boolean) => void;
    onSetEditorFontSize: (size: number) => void;
    onNotify: (message: string, tone?: 'info' | 'success' | 'danger') => void;
    onClose: () => void;
  }

  let {
    open,
    initialTab = 'general',
    dark,
    editorFontSize,
    progress,
    availableUpdate = null,
    isInstallingUpdate = false,
    updateProgress = null,
    updateInstallError = '',
    onInstallUpdate = () => {},
    onUpdateChecked = () => {},
    onSetTheme,
    onSetEditorFontSize,
    onNotify,
    onClose,
  }: Props = $props();

  const titleId = $props.id();
  const fontSizeOptions = EDITOR_FONT_SIZE.presets;
  const shortcuts = STUDIO_SHORTCUT_DOCS;

  let activeTab = $state<SettingsTab>('general');
  let confirmReset = $state(false);
  let backupFeedback = $state<{ tone: 'idle' | 'success' | 'danger'; message: string }>({
    tone: 'idle',
    message: '',
  });
  let importInputEl = $state<HTMLInputElement | null>(null);
  let updateState = $state<'idle' | 'checking' | 'available' | 'up-to-date' | 'error'>('idle');
  let updateInfo = $state<AppUpdateInfo | null>(null);
  let updateCheckError = $state('');
  let appVersion = $state(CURRENT_WEB_VERSION);
  let soundEnabled = $state(isSoundEnabled());
  let soundVolume = $state(Math.round(getSoundVolume() * 100));

  function toggleSoundEffects() {
    const next = !soundEnabled;
    soundEnabled = next;
    setSoundEnabled(next);
    if (next) {
      playSound('pop');
    }
  }

  function handleVolumeInput(e: Event) {
    const input = e.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const pct = Math.min(100, Math.max(0, Number(input.value) || 0));
    soundVolume = pct;
    setSoundVolume(pct / 100);
  }

  function handleVolumeCommit() {
    if (soundEnabled && soundVolume > 0) {
      playSound('tick');
    }
  }

  const isDesktop = isTauriDesktop();
  const activeUpdate = $derived(updateInfo ?? availableUpdate);
  const displayedUpdateError = $derived(updateInstallError || updateCheckError);
  const hasUpdatesTabDot = $derived(Boolean(activeUpdate?.available && !isInstallingUpdate));

  onMount(() => {
    if (isDesktop) {
      getAppVersion().then((v) => {
        appVersion = v;
      });
    }
  });

  $effect(() => {
    if (availableUpdate?.available) {
      updateInfo = availableUpdate;
      updateState = 'available';
    } else if (!availableUpdate && updateState === 'available') {
      updateInfo = null;
      updateState = 'up-to-date';
    }
  });

  async function handleCheckUpdate() {
    updateState = 'checking';
    updateCheckError = '';

    try {
      const res = await checkForAppUpdate();
      updateInfo = res;
      onUpdateChecked(res);
      updateState = res.available ? 'available' : 'up-to-date';
    } catch (e) {
      updateState = 'error';
      updateCheckError = e instanceof Error ? e.message : 'Unable to check for updates';
    }
  }

  function handleTriggerInstallUpdate() {
    if (!activeUpdate?.available || isInstallingUpdate) return;
    updateCheckError = '';
    void onInstallUpdate(activeUpdate);
  }

  const completedCount = $derived(progress.completedIds.size);
  const assistedCount = $derived(progress.assistedIds.size);
  const draftCount = $derived(progress.draftCount);

  $effect(() => {
    if (open) {
      activeTab = initialTab;
      confirmReset = false;
      backupFeedback = { tone: 'idle', message: '' };
    }
  });

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }

  function handleExportProgress() {
    const json = progress.exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pylove-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    playSound('pop');
    backupFeedback = { tone: 'success', message: 'Progress exported as JSON.' };
    onNotify('Progress backup exported.', 'success');
  }

  async function handleImportFile(e: Event) {
    const input = e.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const ok = progress.importJson(text);
      if (ok) {
        playSound('success');
        backupFeedback = { tone: 'success', message: 'Progress restored from backup.' };
        onNotify('Progress backup imported.', 'success');
      } else {
        playSound('error');
        backupFeedback = { tone: 'danger', message: 'Invalid PyLove backup file.' };
      }
    } catch {
      playSound('error');
      backupFeedback = { tone: 'danger', message: 'Could not read backup file.' };
    } finally {
      input.value = '';
    }
  }

  function handleResetProgress() {
    progress.resetAll();
    confirmReset = false;
    playSound('tick');
    backupFeedback = { tone: 'success', message: 'All progress and code drafts cleared.' };
    onNotify('All saved progress reset.', 'info');
  }

  const tabs: readonly { id: SettingsTab; label: string; icon: typeof Sliders }[] = isDesktop
    ? [
        { id: 'general', label: 'General', icon: Sliders },
        { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
        { id: 'backup', label: 'Backup', icon: Database },
        { id: 'updates', label: 'Updates', icon: RefreshCw },
      ]
    : [
        { id: 'general', label: 'General', icon: Sliders },
        { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
        { id: 'backup', label: 'Backup', icon: Database },
      ];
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
      class="w-full max-w-2xl h-[470px] max-h-[86vh] flex flex-col bg-[var(--color-surface)] text-[var(--color-text)] border-[3px] border-[var(--border-ink)] rounded-[20px] overflow-hidden outline-none"
    >
      <!-- Top Header -->
      <div class="shrink-0 flex items-center justify-between px-5 py-3.5 border-b-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)]">
        <div class="flex items-center gap-2">
          <Settings size={18} />
          <h2 id={titleId} class="text-lg font-black tracking-tight m-0">Settings</h2>
        </div>
        <Button variant="ghost" size="sm" dataSound="tick" ariaLabel="Close settings" onclick={onClose}>
          <X size={18} />
        </Button>
      </div>

      <!-- Rectangular Two-Column Body: Left Tabs + Right Settings Panel -->
      <div class="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
        <!-- Left Tab Navigation -->
        <div
          role="tablist"
          aria-label="Settings sections"
          class="sm:w-44 shrink-0 bg-[var(--color-canvas-soft)] border-b-2 sm:border-b-0 sm:border-r-2 border-[var(--border-ink)] p-3 flex sm:flex-col gap-1.5 overflow-x-auto"
        >
          {#each tabs as tab}
            {@const Icon = tab.icon}
            {@const selected = activeTab === tab.id}
            <button
              type="button"
              role="tab"
              aria-selected={selected}
              onclick={() => (activeTab = tab.id)}
              class="flex items-center gap-2 px-3 py-2 rounded-[12px] text-sm font-extrabold border-2 transition-colors shrink-0 text-left {selected
                ? 'bg-[#FFD43B] text-[#111827] border-[var(--border-ink)]'
                : 'bg-transparent text-[var(--color-text-muted)] border-transparent hover:bg-[var(--color-surface)] hover:text-[var(--color-text)] hover:border-[var(--border-ink)]'}"
            >
              <Icon size={15} />
              <span class="flex-1">{tab.label}</span>
              {#if tab.id === 'updates' && hasUpdatesTabDot}
                <span class="w-2.5 h-2.5 rounded-full bg-[#F59E0B] border border-[var(--border-ink)]"></span>
              {/if}
            </button>
          {/each}
        </div>

        <!-- Right Settings Content -->
        {#key activeTab}
          <div role="tabpanel" class="flex-1 min-w-0 overflow-y-auto p-5 space-y-5">
          {#if activeTab === 'general'}
            <!-- Theme -->
            <section class="space-y-2.5">
              <div>
                <h3 class="text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)] m-0">
                  Appearance
                </h3>
                <p class="text-xs text-[var(--color-text-muted)] mt-0.5 mb-0">
                  Switch between Warm Cream and Storybook Night mode.
                </p>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onclick={() => onSetTheme(false)}
                  class="p-3 rounded-[14px] border-2 text-left transition-colors {!dark
                    ? 'border-[var(--border-ink)] bg-[#FFE9CE] text-[#111827]'
                    : 'border-[var(--border-ink)]/40 bg-[var(--color-canvas-soft)] text-[var(--color-text)] hover:border-[var(--border-ink)]'}"
                >
                  <div class="flex items-center gap-2 text-sm font-extrabold">
                    <Sun size={15} />
                    <span>Warm Cream</span>
                  </div>
                  <p class="text-xs opacity-80 mt-1 mb-0">Daylight storybook canvas</p>
                </button>

                <button
                  type="button"
                  onclick={() => onSetTheme(true)}
                  class="p-3 rounded-[14px] border-2 text-left transition-colors {dark
                    ? 'border-[var(--border-ink)] bg-[#FFD43B] text-[#111827]'
                    : 'border-[var(--border-ink)]/40 bg-[var(--color-canvas-soft)] text-[var(--color-text)] hover:border-[var(--border-ink)]'}"
                >
                  <div class="flex items-center gap-2 text-sm font-extrabold">
                    <Moon size={15} />
                    <span>Storybook Night</span>
                  </div>
                  <p class="text-xs opacity-80 mt-1 mb-0">Warm dark coding studio</p>
                </button>
              </div>
            </section>

            <!-- Editor Font Size -->
            <section class="pt-4 border-t-2 border-[var(--color-surface-muted)] space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h3 class="text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)] m-0 flex items-center gap-1.5">
                    <Type size={13} />
                    <span>Editor Font Size</span>
                  </h3>
                  <p class="text-xs text-[var(--color-text-muted)] mt-0.5 mb-0">
                    Adjust Python code size inside the studio editor.
                  </p>
                </div>
                <span class="fiction-kbd">{editorFontSize}px</span>
              </div>

              <div class="grid grid-cols-4 gap-2">
                {#each fontSizeOptions as size}
                  <button
                    type="button"
                    data-sound="tick"
                    onclick={() => onSetEditorFontSize(size)}
                    class="h-10 rounded-[12px] border-2 font-mono text-sm font-extrabold transition-colors {editorFontSize === size
                      ? 'bg-[#FFD43B] text-[#111827] border-[var(--border-ink)]'
                      : 'bg-[var(--color-canvas-soft)] text-[var(--color-text)] border-[var(--border-ink)]/40 hover:border-[var(--border-ink)]'}"
                  >
                    {size}px
                  </button>
                {/each}
              </div>
            </section>

            <!-- Sound Effects -->
            <section class="pt-4 border-t-2 border-[var(--color-surface-muted)] space-y-3">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <h3 class="text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)] m-0">
                    Sound Effects
                  </h3>
                  <p class="text-xs text-[var(--color-text-muted)] mt-0.5 mb-0">
                    Audio feedback for test results, navigation, and controls.
                  </p>
                </div>
                <Button
                  variant={soundEnabled ? 'primary' : 'secondary'}
                  size="sm"
                  dataSound="none"
                  onclick={toggleSoundEffects}
                >
                  {#if soundEnabled}
                    <Volume2 size={14} />
                    <span>On</span>
                  {:else}
                    <VolumeX size={14} />
                    <span>Off</span>
                  {/if}
                </Button>
              </div>

              <div class="flex items-center gap-3 px-3 py-2.5 rounded-[12px] border-2 border-[var(--border-ink)]/40 bg-[var(--color-canvas-soft)] {soundEnabled ? '' : 'opacity-50'}">
                <label for="sound-volume-slider" class="text-xs font-extrabold shrink-0">
                  Volume
                </label>
                <input
                  id="sound-volume-slider"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={soundVolume}
                  disabled={!soundEnabled}
                  oninput={handleVolumeInput}
                  onchange={handleVolumeCommit}
                  class="flex-1 h-2 bg-[var(--color-surface)] rounded-lg cursor-pointer accent-[#2B6CB0] disabled:cursor-not-allowed"
                  aria-label="Sound effects volume"
                />
                <span class="text-xs font-mono font-extrabold tabular-nums w-9 text-right shrink-0">
                  {soundVolume}%
                </span>
              </div>
            </section>
          {:else if activeTab === 'shortcuts'}
            <div class="flex flex-col">
              {#each shortcuts as item}
                <div class="flex items-center justify-between gap-4 py-2.5 border-b border-[var(--color-surface-muted)] last:border-b-0">
                  <span class="text-sm font-bold text-[var(--color-text)]">{item.desc}</span>
                  <span class="inline-flex items-center gap-1 shrink-0">
                    {#each item.keys as key, idx}
                      {#if idx > 0}
                        <span class="text-xs font-bold text-[var(--color-text-muted)]">+</span>
                      {/if}
                      <kbd class="fiction-kbd">{key}</kbd>
                    {/each}
                  </span>
                </div>
              {/each}
            </div>
          {:else if activeTab === 'backup'}
            <section class="space-y-4">
              <div>
                <h3 class="text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)] m-0">
                  Local Progress &amp; Drafts
                </h3>
                <p class="text-xs text-[var(--color-text-muted)] mt-0.5 mb-0">
                  Everything stays 100% offline on this device. Export a JSON backup anytime.
                </p>
              </div>

              <!-- Stats Summary -->
              <div class="grid grid-cols-3 gap-2.5">
                <div class="p-3 rounded-[14px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)]">
                  <div class="text-xl font-black tabular-nums leading-none">{completedCount}</div>
                  <div class="text-xs font-bold text-[var(--color-text-muted)] mt-1">Independent</div>
                </div>
                <div class="p-3 rounded-[14px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)]">
                  <div class="text-xl font-black tabular-nums leading-none">{assistedCount}</div>
                  <div class="text-xs font-bold text-[var(--color-text-muted)] mt-1">Assisted</div>
                </div>
                <div class="p-3 rounded-[14px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)]">
                  <div class="text-xl font-black tabular-nums leading-none">{draftCount}</div>
                  <div class="text-xs font-bold text-[var(--color-text-muted)] mt-1">Saved Drafts</div>
                </div>
              </div>

              <input
                bind:this={importInputEl}
                type="file"
                accept=".json,application/json"
                onchange={handleImportFile}
                class="hidden"
              />

              {#if backupFeedback.tone !== 'idle'}
                <div
                  class="px-3 py-2 rounded-[12px] border-2 border-[var(--border-ink)] text-xs font-bold {backupFeedback.tone === 'success'
                    ? 'bg-[var(--color-success-bg)] text-[var(--color-success-ink)]'
                    : 'bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)]'}"
                >
                  {backupFeedback.message}
                </div>
              {/if}

              {#if confirmReset}
                <div class="flex flex-wrap items-center justify-between gap-2 p-3 rounded-[14px] border-2 border-[var(--border-ink)] bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)]">
                  <span class="text-xs font-extrabold">Erase all solved lessons and drafts?</span>
                  <div class="flex items-center gap-2 shrink-0">
                    <Button variant="secondary" size="sm" dataSound="tick" onclick={() => (confirmReset = false)}>
                      Cancel
                    </Button>
                    <Button variant="danger" size="sm" dataSound="none" onclick={handleResetProgress}>
                      Yes, Reset
                    </Button>
                  </div>
                </div>
              {:else}
                <div class="grid grid-cols-3 gap-2.5">
                  <Button variant="secondary" size="sm" onclick={() => importInputEl?.click()}>
                    <Upload size={14} />
                    <span>Import</span>
                  </Button>
                  <Button variant="primary" size="sm" dataSound="none" onclick={handleExportProgress}>
                    <Download size={14} />
                    <span>Export</span>
                  </Button>
                  <Button variant="danger" size="sm" onclick={() => (confirmReset = true)}>
                    <Trash2 size={14} />
                    <span>Reset</span>
                  </Button>
                </div>
              {/if}
            </section>
          {:else if activeTab === 'updates' && isDesktop}
            <section class="space-y-4">
              <div class="p-4 rounded-[16px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] space-y-3">
                <div class="flex items-center justify-between gap-3">
                  <div class="min-w-0">
                    <div class="text-sm font-black">Desktop Updates (v{appVersion})</div>
                    {#if isInstallingUpdate}
                      <div class="text-xs font-bold text-[#16A34A] mt-0.5">
                        Updating to stable v{activeUpdate?.version ?? 'latest'}. Your progress stays saved.
                      </div>
                    {:else if activeUpdate?.available}
                      <div class="text-xs font-bold text-[#16A34A] mt-0.5">
                        Stable v{activeUpdate.version} is ready. Your progress stays saved.
                      </div>
                    {:else if updateState === 'up-to-date'}
                      <div class="text-xs text-[var(--color-text-muted)] mt-0.5">
                        You are on the latest stable release
                      </div>
                    {:else if displayedUpdateError}
                      <div class="text-xs font-bold text-[#DC2626] mt-0.5" title={displayedUpdateError}>
                        {displayedUpdateError}
                      </div>
                    {:else}
                      <div class="text-xs text-[var(--color-text-muted)] mt-0.5">
                        Checks for stable Linux Flatpak releases
                      </div>
                    {/if}
                  </div>

                  {#if activeUpdate?.available}
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isInstallingUpdate}
                      onclick={handleTriggerInstallUpdate}
                    >
                      {#if isInstallingUpdate}
                        <RefreshCw size={14} class="animate-spin" />
                        <span>Updating...</span>
                      {:else}
                        <Download size={14} />
                        <span>Update &amp; Restart</span>
                      {/if}
                    </Button>
                  {:else}
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={updateState === 'checking' || isInstallingUpdate}
                      onclick={handleCheckUpdate}
                    >
                      <RefreshCw size={14} class={updateState === 'checking' ? 'animate-spin' : ''} />
                      <span>{updateState === 'checking' ? 'Checking...' : 'Check Updates'}</span>
                    </Button>
                  {/if}
                </div>

                {#if isInstallingUpdate}
                  <div class="pt-3 border-t-2 border-[var(--color-surface-muted)] space-y-1.5">
                    <div class="flex items-center justify-between text-xs font-extrabold">
                      <span>
                        {#if updateProgress?.stage === 'restarting'}
                          Restarting PyLove…
                        {:else if updateProgress?.stage === 'installing'}
                          Installing Flatpak update…
                        {:else}
                          Downloading update…
                        {/if}
                      </span>
                      {#if updateProgress?.percent !== null && updateProgress?.percent !== undefined}
                        <span class="font-mono tabular-nums">{updateProgress.percent}%</span>
                      {/if}
                    </div>
                    <div
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={updateProgress?.percent ?? undefined}
                      aria-label="Flatpak update progress"
                      class="h-3 w-full rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-surface)] overflow-hidden"
                    >
                      {#if updateProgress?.percent !== null && updateProgress?.percent !== undefined}
                        <div
                          class="h-full bg-[#16A34A] transition-all duration-150"
                          style="width: {updateProgress.percent}%"
                        ></div>
                      {:else}
                        <div class="h-full w-2/5 animate-pulse bg-[#16A34A]"></div>
                      {/if}
                    </div>
                    <div class="flex items-center justify-between text-[11px] font-mono text-[var(--color-text-muted)]">
                      <span>
                        {#if updateProgress?.stage === 'downloading' && updateProgress.downloaded > 0}
                          {formatBytes(updateProgress.downloaded)}{updateProgress.total ? ` / ${formatBytes(updateProgress.total)}` : ''}
                        {:else if updateProgress?.stage === 'installing'}
                          Applying Flatpak bundle…
                        {:else}
                          Preparing download…
                        {/if}
                      </span>
                      <span>Progress stays saved</span>
                    </div>
                  </div>
                {:else if displayedUpdateError && activeUpdate?.available}
                  <p class="text-xs font-bold bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)] border-2 border-[var(--border-ink)] rounded-[12px] px-3 py-2 m-0">
                    {displayedUpdateError}
                  </p>
                {/if}
              </div>
            </section>
          {/if}
          </div>
        {/key}
      </div>

      <!-- Footer -->
      <div class="shrink-0 px-5 py-3 border-t-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] flex items-center justify-between gap-3">
        <span class="text-xs font-bold text-[var(--color-text-muted)] flex items-center gap-1.5">
          <span>Press</span>
          <kbd class="fiction-kbd">?</kbd>
          <span>to toggle</span>
        </span>
        <Button variant="secondary" size="sm" dataSound="tick" onclick={onClose}>
          Done
        </Button>
      </div>
    </div>
  </div>
{/if}
