export interface MindMapDetail {
  name: string;
  values: string;
  note: string;
}

export interface MindMapEntry {
  key: string;
  label: string;
  summary: string;
  details: MindMapDetail[];
  example: string;
}

export interface MindMapCategory {
  id: string;
  title: string;
  color: string;
  description: string;
  items: MindMapEntry[];
}

export interface MindMapTheme {
  accent: string;
  accentBorder: string;
  codeBg: string;
  codeText: string;
  codeBorder: string;
  palette: string[];
}

export type PythonMindMapId =
  | 'fundamentals'
  | 'collections'
  | 'oop'
  | 'essentials'
  | 'functional'
  | 'apis_data'
  | 'modern_craft';

export interface MindMapConfig {
  id: PythonMindMapId;
  rootTitle: string;
  title: string;
  buttonLabel: string;
  shortLabel: string;
  tooltip: string;
  detailSectionLabel: string;
  emptyDetailsNote?: string;
  theme: MindMapTheme;
  categories: MindMapCategory[];
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function buildMindMapMarkdown(config: MindMapConfig): string {
  const lines: string[] = [`# <strong>${escapeHtml(config.rootTitle)}</strong>`];

  for (const cat of config.categories) {
    lines.push(`## ${escapeHtml(cat.title)}`);

    for (const item of cat.items) {
      lines.push(`### <code>${escapeHtml(item.key)}</code> · ${escapeHtml(item.label)}`);
      lines.push(`- ${escapeHtml(item.summary)}`);

      if (item.details.length > 0) {
        lines.push(`- **${escapeHtml(config.detailSectionLabel)}**`);
        for (const detail of item.details) {
          lines.push(
            `  - <code>${escapeHtml(detail.name)}</code> (${escapeHtml(detail.values)}): ${escapeHtml(detail.note)}`,
          );
        }
      } else if (config.emptyDetailsNote) {
        lines.push(`- ${config.emptyDetailsNote}`);
      }
    }
  }

  return lines.join('\n');
}

export function handleMindMapWheelZoom(
  event: Pick<WheelEvent, 'ctrlKey' | 'metaKey' | 'deltaY' | 'preventDefault' | 'stopPropagation'>,
  rescale?: (factor: number) => void,
): boolean {
  if (!event.ctrlKey && !event.metaKey) return false;

  event.preventDefault();
  event.stopPropagation();

  if (rescale && event.deltaY !== 0) {
    rescale(event.deltaY < 0 ? 1.12 : 0.89);
  }

  return true;
}

export function handleMindMapKeyZoom(
  event: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey' | 'key' | 'preventDefault' | 'stopPropagation'>,
  actions: { rescale?: (factor: number) => void; fit?: () => void },
): boolean {
  if (!event.ctrlKey && !event.metaKey) return false;

  if (event.key === '+' || event.key === '=') {
    event.preventDefault();
    event.stopPropagation();
    actions.rescale?.(1.2);
    return true;
  }

  if (event.key === '-' || event.key === '_') {
    event.preventDefault();
    event.stopPropagation();
    actions.rescale?.(0.83);
    return true;
  }

  if (event.key === '0') {
    event.preventDefault();
    event.stopPropagation();
    actions.fit?.();
    return true;
  }

  return false;
}

interface TauriEventInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  transformCallback?: (callback: (payload: { payload?: number }) => void) => number;
}

export async function listenToNativeZoom(onZoom: (factor: number) => void): Promise<() => void> {
  if (typeof window === 'undefined') return () => {};

  const internals = (window as unknown as { __TAURI_INTERNALS__?: TauriEventInternals })
    .__TAURI_INTERNALS__;

  if (
    !internals ||
    typeof internals.invoke !== 'function' ||
    typeof internals.transformCallback !== 'function'
  ) {
    return () => {};
  }

  try {
    const handlerId = internals.transformCallback((event) => {
      const factor = event?.payload;
      if (typeof factor === 'number' && Number.isFinite(factor) && factor > 0) {
        onZoom(factor);
      }
    });

    const eventId = await internals.invoke<number>('plugin:event|listen', {
      event: 'native-zoom',
      target: { kind: 'Any' },
      handler: handlerId,
    });

    return () => {
      internals.invoke('plugin:event|unlisten', { event: 'native-zoom', eventId }).catch(() => {});
    };
  } catch {
    return () => {};
  }
}
