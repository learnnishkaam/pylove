import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  parseStableSemver,
  isNewerStableVersion,
  findFlatpakAsset,
  formatBytes,
  checkForAppUpdate,
} from '@/desktop/updater';

const ROOT = resolve(__dirname, '..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), 'utf8');
}

describe('Flatpak desktop updater logic', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    if (typeof window !== 'undefined') {
      delete (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
    }
  });

  it('parses strictly stable MAJOR.MINOR.PATCH versions and rejects prereleases', () => {
    expect(parseStableSemver('0.1.0')).toEqual([0, 1, 0]);
    expect(parseStableSemver('v1.2.3')).toEqual([1, 2, 3]);
    expect(parseStableSemver('1.2.3-beta.1')).toBeNull();
    expect(parseStableSemver('v2.0.0-rc.1')).toBeNull();
    expect(parseStableSemver('not-a-version')).toBeNull();
  });

  it('compares stable versions accurately including upgrading from prerelease builds', () => {
    expect(isNewerStableVersion('0.2.0', '0.1.0')).toBe(true);
    expect(isNewerStableVersion('v1.0.0', '0.9.9')).toBe(true);
    expect(isNewerStableVersion('1.0.0', '1.0.0-rc.1')).toBe(true);
    expect(isNewerStableVersion('0.1.0', '0.1.0')).toBe(false);
    expect(isNewerStableVersion('0.0.9', '0.1.0')).toBe(false);
    expect(isNewerStableVersion('0.2.0-beta.1', '0.1.0')).toBe(false);
  });

  it('selects only official .flatpak bundles and ignores .asc signatures or foreign URLs', () => {
    const asset = findFlatpakAsset([
      {
        name: 'PyLove-x86_64.flatpak.asc',
        browser_download_url: 'https://github.com/learnnishkaam/pylove/releases/download/v0.2.0/PyLove-x86_64.flatpak.asc',
        size: 833,
      },
      {
        name: 'PyLove-x86_64.flatpak',
        browser_download_url: 'https://evil.example/PyLove-x86_64.flatpak',
        size: 12345,
      },
      {
        name: 'PyLove-x86_64.flatpak',
        browser_download_url: 'https://github.com/learnnishkaam/pylove/releases/download/v0.2.0/PyLove-x86_64.flatpak',
        size: 18_000_000,
      },
    ]);

    expect(asset).toEqual({
      url: 'https://github.com/learnnishkaam/pylove/releases/download/v0.2.0/PyLove-x86_64.flatpak',
      size: 18_000_000,
    });
  });

  it('formats byte counts cleanly for progress bars', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('returns available: false in standard web browser without hitting GitHub API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const res = await checkForAppUpdate();
    expect(res.available).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('surfaces newer stable Flatpak releases in Tauri desktop and ignores prereleases', async () => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {
      invoke: vi.fn(async (cmd: string) => (cmd === 'get_app_version' ? '0.1.0' : null)),
    };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          tag_name: 'v0.2.0',
          draft: false,
          prerelease: false,
          html_url: 'https://github.com/learnnishkaam/pylove/releases/tag/v0.2.0',
          body: 'Bug fixes and new lessons.',
          assets: [
            {
              name: 'PyLove-x86_64.flatpak',
              browser_download_url:
                'https://github.com/learnnishkaam/pylove/releases/download/v0.2.0/PyLove-x86_64.flatpak',
              size: 15_000_000,
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const stableRes = await checkForAppUpdate();
    expect(stableRes.available).toBe(true);
    expect(stableRes.version).toBe('0.2.0');
    expect(stableRes.flatpakSize).toBe(15_000_000);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          tag_name: 'v0.3.0-beta.1',
          draft: false,
          prerelease: true,
          assets: [
            {
              name: 'PyLove-x86_64.flatpak',
              browser_download_url:
                'https://github.com/learnnishkaam/pylove/releases/download/v0.3.0-beta.1/PyLove-x86_64.flatpak',
              size: 15_000_000,
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const preRes = await checkForAppUpdate();
    expect(preRes.available).toBe(false);
  });
});

describe('Tauri, Flatpak, CLI installer, and workflow invariants', () => {
  it('configures frameless Tauri window with zoom hotkeys disabled and no updater plugin bloat', () => {
    const tauriConf = JSON.parse(readRepoFile('src-tauri/tauri.conf.json')) as {
      identifier: string;
      app: { windows: Array<{ decorations: boolean; zoomHotkeysEnabled: boolean }> };
      bundle: { active: boolean; targets: string[] };
      plugins?: unknown;
    };
    const capabilities = JSON.parse(readRepoFile('src-tauri/capabilities/default.json')) as {
      permissions: string[];
    };

    expect(tauriConf.identifier).toBe('io.github.learnnishkaam.PyLove');
    expect(tauriConf.app.windows[0].decorations).toBe(false);
    expect(tauriConf.app.windows[0].zoomHotkeysEnabled).toBe(false);
    expect(tauriConf.bundle.active).toBe(false);
    expect(tauriConf.bundle.targets).toEqual([]);
    expect(tauriConf.plugins).toBeUndefined();

    expect(capabilities.permissions).toContain('core:window:allow-start-dragging');
    expect(capabilities.permissions).toContain('core:window:allow-minimize');
    expect(capabilities.permissions).toContain('core:window:allow-toggle-maximize');
    expect(capabilities.permissions).toContain('core:window:allow-close');
    expect(capabilities.permissions).not.toContain('updater:default');
  });

  it('grants Flatpak host talk-name permission and uses CLI-only sudo auth in install.sh', () => {
    const manifest = readRepoFile('flatpak/io.github.learnnishkaam.PyLove.yml');
    const installer = readRepoFile('install.sh');

    expect(manifest).toContain('--talk-name=org.freedesktop.Flatpak');
    expect(manifest).toContain('--socket=wayland');
    expect(manifest).toContain('--socket=fallback-x11');
    expect(manifest).toContain('--device=dri');

    expect(installer).toContain('< /dev/tty');
    expect(installer).toContain('sudo -v');
    expect(installer).toContain('sudo flatpak "$@"');
    expect(installer).toContain('--noninteractive --bundle --reinstall');
  });

  it('wires org GPG signing secrets in CI workflow and ships all three GitHub issue form templates', () => {
    const workflow = readRepoFile('.github/workflows/ci-and-release.yml');
    const bug = readRepoFile('.github/ISSUE_TEMPLATE/bug_report.yml');
    const feature = readRepoFile('.github/ISSUE_TEMPLATE/feature_request.yml');
    const lesson = readRepoFile('.github/ISSUE_TEMPLATE/lesson_request.yml');
    const config = readRepoFile('.github/ISSUE_TEMPLATE/config.yml');

    expect(workflow).toContain('secrets.FLATPAK_GPG_PRIVATE_KEY');
    expect(workflow).toContain('secrets.FLATPAK_GPG_KEY_ID');
    expect(workflow).toContain('secrets.FLATPAK_GPG_PASSPHRASE');
    expect(workflow).toContain('bash flatpak/build-flatpak.sh');

    expect(config).toContain('blank_issues_enabled: false');
    expect(bug).toContain('Linux (Flatpak)');
    expect(feature).toContain('Feature Request');
    expect(lesson).toContain('Lesson / Curriculum Request');
  });
});
