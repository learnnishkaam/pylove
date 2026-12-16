<script lang="ts">
  import { onMount } from 'svelte';
  import {
    loadTrackDocument,
    type LevelMeta,
    type TrackMeta,
    type TrackDocument,
  } from '@/curriculum/core';
  import { createReactiveProgress } from '@/curriculum/progressState.svelte';
  import { EDITOR_FONT_SIZE, matchStudioShortcut } from '@/studio/shortcuts';
  import RiverExplorer from '@/river/RiverExplorer.svelte';
  import ModuleOverview from '@/ui/ModuleOverview.svelte';
  import StudioLayout from '@/studio/StudioLayout.svelte';
  import SettingsModal, { type SettingsTab } from '@/ui/SettingsModal.svelte';
  import ToastStack, { type ToastItem } from '@/ui/ToastStack.svelte';
  import {
    isTauriDesktop,
    checkForAppUpdate,
    installAppUpdate,
    listenToUpdateProgress,
    formatBytes,
    type AppUpdateInfo,
    type UpdateProgress,
  } from '@/desktop/updater';
  import { installButtonSoundListener } from '@/desktop/sound';

  interface ActiveSession {
    level: LevelMeta;
    track: TrackMeta;
    doc: TrackDocument;
    view: 'overview' | 'studio';
    lessonIndex: number;
  }

  const progress = createReactiveProgress();
  const toastTimers = new Map<number, ReturnType<typeof setTimeout>>();

  let dark = $state(false);
  let editorFontSize = $state<number>(EDITOR_FONT_SIZE.default);
  let settingsOpen = $state(false);
  let settingsTab = $state<SettingsTab>('general');
  let toasts = $state<ToastItem[]>([]);
  let activeSession = $state<ActiveSession | null>(null);
  let loadingTrack = $state(false);
  let pendingUpdate = $state<AppUpdateInfo | null>(null);
  let showUpdatePrompt = $state(false);
  let isInstallingUpdate = $state(false);
  let updateProgress = $state<UpdateProgress | null>(null);
  let updateInstallError = $state('');
  let nextToastId = 1;
  let trackLoadSeq = 0;

  const hasUpdateDot = $derived(Boolean(pendingUpdate?.available && !isInstallingUpdate));

  async function handleInstallUpdate(targetUpdate?: AppUpdateInfo | null) {
    const updateToInstall = targetUpdate ?? pendingUpdate;
    if (!updateToInstall?.available || isInstallingUpdate) return;

    isInstallingUpdate = true;
    updateInstallError = '';
    updateProgress = {
      stage: 'downloading',
      percent: 0,
      downloaded: 0,
      total: updateToInstall.flatpakSize ?? null,
    };

    const unlisten = await listenToUpdateProgress((prog) => {
      updateProgress = prog;
    });

    try {
      await installAppUpdate(updateToInstall, () => progress.exportJson());
      pendingUpdate = null;
      showUpdatePrompt = false;
    } catch (err) {
      updateInstallError = err instanceof Error ? err.message : String(err);
    } finally {
      unlisten();
      isInstallingUpdate = false;
    }
  }

  function dismissToast(id: number) {
    const timer = toastTimers.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimers.delete(id);
    }
    toasts = toasts.filter((t) => t.id !== id);
  }

  function notify(message: string, tone: 'info' | 'success' | 'danger' = 'info') {
    const id = nextToastId++;
    toasts = [...toasts, { id, message, tone }];
    toastTimers.set(
      id,
      setTimeout(() => dismissToast(id), 3200),
    );
  }

  function applyTheme(isDark: boolean) {
    dark = isDark;
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    try {
      localStorage.setItem('pylove_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }

  function toggleTheme() {
    applyTheme(!dark);
  }

  function applyEditorFontSize(size: number) {
    const clamped = Math.min(EDITOR_FONT_SIZE.max, Math.max(EDITOR_FONT_SIZE.min, Math.round(size)));
    editorFontSize = clamped;
    try {
      localStorage.setItem('pylove_editor_font_size', String(clamped));
    } catch {
      // ignore storage errors
    }
  }

  function openSettings(tab: SettingsTab = 'general') {
    settingsTab = tab;
    settingsOpen = true;
  }

  async function selectTrack(level: LevelMeta, track: TrackMeta) {
    const reqId = ++trackLoadSeq;
    loadingTrack = true;
    try {
      const doc = await loadTrackDocument(track.source);
      if (reqId !== trackLoadSeq) return;
      activeSession = { level, track, doc, view: 'overview', lessonIndex: 0 };
    } catch (err) {
      if (reqId === trackLoadSeq) {
        notify(`Could not load track: ${String(err)}`, 'danger');
      }
    } finally {
      if (reqId === trackLoadSeq) {
        loadingTrack = false;
      }
    }
  }

  function openLessonInStudio(lessonIndex: number) {
    if (!activeSession) return;
    activeSession = { ...activeSession, view: 'studio', lessonIndex };
  }

  function backToModuleOverview() {
    if (!activeSession) return;
    activeSession = { ...activeSession, view: 'overview' };
  }

  function backToExplorer() {
    trackLoadSeq++;
    loadingTrack = false;
    activeSession = null;
  }

  function isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    return (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable ||
      Boolean(target.closest('.cm-content'))
    );
  }

  onMount(() => {
    const uninstallButtonSounds = installButtonSoundListener();
    try {
      if (localStorage.getItem('pylove_theme') === 'dark') applyTheme(true);
      const savedFont = Number(localStorage.getItem('pylove_editor_font_size'));
      if (Number.isFinite(savedFont) && savedFont >= EDITOR_FONT_SIZE.min && savedFont <= EDITOR_FONT_SIZE.max) {
        editorFontSize = savedFont;
      }
    } catch {
      // ignore storage errors
    }

    const onKeydown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'U' || e.key === 'u') && isTauriDesktop()) {
        e.preventDefault();
        openSettings('updates');
        return;
      }

      if (document.querySelector('[role="dialog"]')) return;

      const action = matchStudioShortcut(e, isTypingTarget(e.target));
      if (action === 'toggle_shortcuts') {
        e.preventDefault();
        if (settingsOpen) {
          settingsOpen = false;
        } else {
          openSettings('shortcuts');
        }
      } else if (action === 'close_overlay') {
        if (document.activeElement instanceof HTMLElement && document.activeElement.closest('.cm-content')) {
          document.activeElement.blur();
        }
      }
    };

    if (isTauriDesktop()) {
      checkForAppUpdate()
        .then((res) => {
          if (res.available) {
            pendingUpdate = res;
            showUpdatePrompt = true;
          }
        })
        .catch(() => {});
    }

    window.addEventListener('keydown', onKeydown);
    return () => {
      uninstallButtonSounds();
      window.removeEventListener('keydown', onKeydown);
      for (const timer of toastTimers.values()) clearTimeout(timer);
      toastTimers.clear();
    };
  });
</script>

{#if activeSession}
  {#if activeSession.view === 'overview'}
    {#key activeSession.track.id}
      <ModuleOverview
        level={activeSession.level}
        track={activeSession.track}
        trackDoc={activeSession.doc}
        {progress}
        {dark}
        {hasUpdateDot}
        onBack={backToExplorer}
        onToggleTheme={toggleTheme}
        onOpenSettings={() => openSettings('general')}
        onSelectLesson={openLessonInStudio}
      />
    {/key}
  {:else}
    {#key activeSession.track.id}
      <StudioLayout
        level={activeSession.level}
        track={activeSession.track}
        trackDoc={activeSession.doc}
        initialLessonIndex={activeSession.lessonIndex}
        {progress}
        {dark}
        {hasUpdateDot}
        {editorFontSize}
        onBack={backToModuleOverview}
        onToggleTheme={toggleTheme}
        onSetEditorFontSize={applyEditorFontSize}
        onOpenSettings={() => openSettings('general')}
        onNotify={notify}
      />
    {/key}
  {/if}
{:else}
  <RiverExplorer
    {progress}
    {dark}
    {hasUpdateDot}
    onToggleTheme={toggleTheme}
    onOpenSettings={() => openSettings('general')}
    onSelectTrack={selectTrack}
  />
{/if}

{#if loadingTrack}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-[#222222]/40">
    <div class="px-6 py-4 rounded-[20px] border-[3px] border-[var(--border-ink)] bg-[var(--color-surface)] font-extrabold text-base">
      Loading track...
    </div>
  </div>
{/if}

<SettingsModal
  open={settingsOpen}
  initialTab={settingsTab}
  {dark}
  {editorFontSize}
  {progress}
  availableUpdate={pendingUpdate}
  {isInstallingUpdate}
  {updateProgress}
  {updateInstallError}
  onInstallUpdate={handleInstallUpdate}
  onUpdateChecked={(res) => {
    pendingUpdate = res.available ? res : null;
    updateInstallError = '';
  }}
  onSetTheme={applyTheme}
  onSetEditorFontSize={applyEditorFontSize}
  onNotify={notify}
  onClose={() => (settingsOpen = false)}
/>

{#if showUpdatePrompt && pendingUpdate?.available}
  <div class="fixed bottom-4 right-4 z-50 w-80 sm:w-96 bg-[var(--color-surface)] text-[var(--color-text)] border-[3px] border-[var(--border-ink)] rounded-[20px] p-4 shadow-xl">
    <div class="flex items-center justify-between gap-2 mb-1.5">
      <span class="text-xs font-black uppercase tracking-wider text-[#B45309]">
        Update Available
      </span>
      <span class="text-[11px] font-mono font-bold text-[var(--color-text-muted)]">
        v{pendingUpdate.version}
      </span>
    </div>

    {#if isInstallingUpdate}
      <div class="mt-2 mb-1 space-y-1.5">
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
          aria-label="Update download and install progress"
          class="h-3 w-full rounded-full border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] overflow-hidden"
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
        <div class="text-[11px] font-mono text-[var(--color-text-muted)]">
          {#if updateProgress?.stage === 'downloading' && updateProgress.downloaded > 0}
            {formatBytes(updateProgress.downloaded)}{updateProgress.total ? ` / ${formatBytes(updateProgress.total)}` : ''}
          {:else}
            Your progress &amp; drafts stay saved.
          {/if}
        </div>
      </div>
    {:else}
      <p class="text-xs text-[var(--color-text-muted)] font-semibold mb-3 mt-0">
        Stable version <span class="font-mono font-bold text-[var(--color-text)]">v{pendingUpdate.version}</span> is ready to install. Your progress stays saved.
      </p>
      {#if updateInstallError}
        <p class="text-[11px] font-bold bg-[var(--color-danger-bg)] text-[var(--color-danger-ink)] border-2 border-[var(--border-ink)] rounded-[12px] px-2.5 py-1.5 mb-3 mt-0">
          {updateInstallError}
        </p>
      {/if}
      <div class="flex items-center justify-end gap-2">
        <button
          type="button"
          data-sound="tick"
          onclick={() => (showUpdatePrompt = false)}
          class="px-3 py-1.5 rounded-[12px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] text-xs font-extrabold cursor-pointer"
        >
          Later
        </button>
        <button
          type="button"
          onclick={() => handleInstallUpdate(pendingUpdate)}
          class="px-3 py-1.5 rounded-[12px] border-2 border-[var(--border-ink)] bg-[#16A34A] text-white text-xs font-extrabold cursor-pointer"
        >
          Update &amp; Restart
        </button>
      </div>
    {/if}
  </div>
{/if}

<ToastStack {toasts} onDismiss={dismissToast} />
