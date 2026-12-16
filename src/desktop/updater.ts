export const CURRENT_WEB_VERSION = '0.1.0';
export const RELEASES_LATEST_URL =
  'https://api.github.com/repos/learnnishkaam/pylove/releases/latest';
export const RELEASES_PAGE_URL =
  'https://github.com/learnnishkaam/pylove/releases';
const OFFICIAL_REPO_PREFIX = 'https://github.com/learnnishkaam/pylove/';

export interface AppUpdateInfo {
  available: boolean;
  currentVersion: string;
  version?: string;
  body?: string;
  releaseUrl?: string;
  flatpakUrl?: string | null;
  flatpakSize?: number | null;
}

export interface UpdateProgress {
  stage: 'downloading' | 'installing' | 'restarting';
  percent: number | null;
  downloaded: number;
  total: number | null;
}

export interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
  size?: number;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  name?: string | null;
  body?: string | null;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubReleaseAsset[];
}

interface TauriInternals {
  invoke: <T = void>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  transformCallback?: (
    callback: (payload: { payload?: Partial<UpdateProgress> }) => void,
    once?: boolean,
  ) => number;
}

interface TauriWindow extends Window {
  __TAURI_INTERNALS__?: TauriInternals;
}

function getTauriInternals(): TauriInternals | null {
  if (typeof window === 'undefined') return null;
  return (window as TauriWindow).__TAURI_INTERNALS__ ?? null;
}

export function isTauriDesktop(): boolean {
  return getTauriInternals() !== null;
}

export async function isFlatpakDesktop(): Promise<boolean> {
  const internals = getTauriInternals();
  if (!internals) return false;

  try {
    return Boolean(await internals.invoke<boolean>('is_flatpak_env'));
  } catch {
    return false;
  }
}

export async function openExternalUrl(url: string): Promise<boolean> {
  const internals = getTauriInternals();
  if (!internals) return false;

  try {
    await internals.invoke('open_external_url', { url });
    return true;
  } catch {
    return false;
  }
}

export function installDesktopBrowserGuards(): void {
  if (typeof window === 'undefined' || !isTauriDesktop()) return;

  // Capture-phase external link interceptor: route http(s) links to host OS browser.
  document.addEventListener(
    'click',
    (e) => {
      if (e.defaultPrevented || e.button !== 0) return;
      const anchor = (e.target as HTMLElement | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      const href = anchor?.getAttribute('href')?.trim();
      if (!href || (!href.startsWith('https://') && !href.startsWith('http://'))) return;
      e.preventDefault();
      void openExternalUrl(href);
    },
    true,
  );

  // Belt-and-suspenders guard against WebKitGTK whole-page zoom hotkeys outside modals/editor.
  window.addEventListener(
    'keydown',
    (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_' || e.key === '0') {
        if (!e.defaultPrevented) {
          e.preventDefault();
        }
      }
    },
    false,
  );
}

export async function getAppVersion(): Promise<string> {
  const internals = getTauriInternals();
  if (!internals) return CURRENT_WEB_VERSION;

  try {
    const version = await internals.invoke<string>('get_app_version');
    return version && version.trim() ? version.trim() : CURRENT_WEB_VERSION;
  } catch {
    return CURRENT_WEB_VERSION;
  }
}

/**
 * Parses a strictly stable semantic version (MAJOR.MINOR.PATCH).
 * Any prerelease/beta/alpha/rc suffix returns null so non-stable releases are ignored.
 */
export function parseStableSemver(raw: string): [number, number, number] | null {
  const cleaned = raw.trim().replace(/^v/i, '');
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(cleaned);
  if (!match) return null;

  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function isNewerStableVersion(remote: string, current: string): boolean {
  const remoteParsed = parseStableSemver(remote);
  if (!remoteParsed) return false;

  const cleanedCurrent = current.trim().replace(/^v/i, '');
  const currentMatch = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(cleanedCurrent);
  if (!currentMatch) return false;

  const currentParts = [
    Number(currentMatch[1]),
    Number(currentMatch[2]),
    Number(currentMatch[3]),
  ];

  for (let i = 0; i < 3; i++) {
    if (remoteParsed[i] > currentParts[i]) return true;
    if (remoteParsed[i] < currentParts[i]) return false;
  }

  return Boolean(currentMatch[4]);
}

export function findFlatpakAsset(
  assets: GitHubReleaseAsset[] | undefined,
): { url: string; size: number | null } | null {
  if (!Array.isArray(assets)) return null;

  const match = assets.find((asset) => {
    const name = (asset.name ?? '').toLowerCase();
    const url = asset.browser_download_url ?? '';

    return (
      name.endsWith('.flatpak') &&
      !name.endsWith('.asc') &&
      url.startsWith(OFFICIAL_REPO_PREFIX)
    );
  });

  if (!match?.browser_download_url) return null;

  return {
    url: match.browser_download_url,
    size: typeof match.size === 'number' && match.size > 0 ? match.size : null,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;

  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;

  return `${(kb / 1024).toFixed(1)} MB`;
}

/**
 * Checks only the latest stable GitHub Release for a newer PyLove Flatpak.
 * Drafts, prereleases, and beta tags are never surfaced.
 * Returns `{ available: false }` when running in a standard web browser.
 */
export async function checkForAppUpdate(): Promise<AppUpdateInfo> {
  const currentVersion = await getAppVersion();
  const internals = getTauriInternals();

  if (!internals) {
    return { available: false, currentVersion };
  }

  const response = await fetch(RELEASES_LATEST_URL, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
  });

  if (response.status === 404) {
    return { available: false, currentVersion };
  }

  if (!response.ok) {
    throw new Error(`Could not check for updates (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as GitHubReleaseResponse;
  const rawTag = (data.tag_name ?? '').trim();
  const normalizedVersion = rawTag.replace(/^v/i, '');
  const isStable = !data.draft && !data.prerelease && parseStableSemver(normalizedVersion) !== null;
  const flatpakAsset = findFlatpakAsset(data.assets);
  const available =
    isStable &&
    isNewerStableVersion(normalizedVersion, currentVersion) &&
    Boolean(flatpakAsset?.url);

  if (!available) {
    return {
      available: false,
      currentVersion,
      releaseUrl: data.html_url || RELEASES_PAGE_URL,
    };
  }

  return {
    available: true,
    currentVersion,
    version: normalizedVersion,
    body: (data.body ?? '').trim() || undefined,
    releaseUrl: data.html_url || RELEASES_PAGE_URL,
    flatpakUrl: flatpakAsset?.url ?? null,
    flatpakSize: flatpakAsset?.size ?? null,
  };
}

export async function listenToUpdateProgress(
  onProgress: (progress: UpdateProgress) => void,
): Promise<() => void> {
  const internals = getTauriInternals();
  if (!internals || typeof internals.transformCallback !== 'function') {
    return () => {};
  }

  try {
    const handlerId = internals.transformCallback((event) => {
      const payload = event?.payload;
      if (!payload || typeof payload.stage !== 'string') return;

      onProgress({
        stage:
          payload.stage === 'installing' || payload.stage === 'restarting'
            ? payload.stage
            : 'downloading',
        percent: typeof payload.percent === 'number' ? payload.percent : null,
        downloaded: typeof payload.downloaded === 'number' ? payload.downloaded : 0,
        total: typeof payload.total === 'number' ? payload.total : null,
      });
    });

    const eventId = await internals.invoke<number>('plugin:event|listen', {
      event: 'update-progress',
      target: { kind: 'Any' },
      handler: handlerId,
    });

    return () => {
      internals.invoke('plugin:event|unlisten', { event: 'update-progress', eventId }).catch(() => {});
    };
  } catch {
    return () => {};
  }
}

/**
 * Backs up user progress to localStorage, downloads and installs the stable Flatpak update,
 * and relaunches PyLove.
 */
export async function installAppUpdate(
  update: AppUpdateInfo,
  exportBackupJson?: () => string,
): Promise<void> {
  const internals = getTauriInternals();
  if (!internals) return;

  if (!update.flatpakUrl) {
    throw new Error('No Flatpak bundle URL found for this release.');
  }

  if (exportBackupJson) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('pylove_pre_update_backup', exportBackupJson());
      }
    } catch {
      // Non-fatal: WebView localStorage persists across Flatpak updates
    }
  }

  await internals.invoke('install_flatpak_update', {
    url: update.flatpakUrl,
    expectedSize: update.flatpakSize ?? null,
  });
}
