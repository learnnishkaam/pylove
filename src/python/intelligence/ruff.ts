import initRuff, {
  Workspace,
  PositionEncoding,
  type Diagnostic as RuffDiagnostic,
} from '@astral-sh/ruff-wasm-web';
import ruffWasmUrl from '@astral-sh/ruff-wasm-web/ruff_wasm_bg.wasm?url';
import { linter, lintGutter, type Diagnostic, type Action } from '@codemirror/lint';
import type { Extension } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';

let workspacePromise: Promise<Workspace> | null = null;

async function getRuffWorkspace(): Promise<Workspace> {
  if (!workspacePromise) {
    workspacePromise = (async () => {
      await initRuff({ module_or_path: ruffWasmUrl });
      const defaults = Workspace.defaultSettings() as Record<string, unknown>;
      const settings = {
        ...defaults,
        'line-length': 88,
        'indent-width': 4,
        lint: {
          ...((defaults.lint as Record<string, unknown> | undefined) ?? {}),
          select: ['E', 'F', 'W', 'B'],
          ignore: ['E501'],
        },
        format: {
          ...((defaults.format as Record<string, unknown> | undefined) ?? {}),
          'indent-style': 'space',
          'quote-style': 'double',
        },
      };
      return new Workspace(settings, PositionEncoding.Utf16);
    })().catch((err) => {
      workspacePromise = null;
      throw err;
    });
  }
  return workspacePromise;
}

/**
 * Formats Python source code using Astral's Ruff WASM formatter.
 */
export async function formatPythonCode(code: string): Promise<string> {
  const workspace = await getRuffWorkspace();
  return workspace.format(code);
}

function locationToOffset(
  view: EditorView,
  loc: { row: number; column: number },
): number {
  const doc = view.state.doc;
  const lineNum = Math.min(Math.max(1, loc.row), doc.lines);
  const line = doc.line(lineNum);
  const col = Math.max(0, loc.column - 1);
  return Math.min(line.from + col, line.to);
}

function isKnownGlobalUndefinedDiagnostic(
  item: RuffDiagnostic,
  knownGlobalsSet: ReadonlySet<string>,
): boolean {
  if (knownGlobalsSet.size === 0 || item.code !== 'F821') return false;
  const match = item.message.match(/Undefined name `([^`]+)`/);
  return Boolean(match && knownGlobalsSet.has(match[1]));
}

const ERROR_SEVERITY_CODES = new Set(['E999', 'F821', 'F822', 'F823']);

function mapRuffDiagnostic(view: EditorView, item: RuffDiagnostic): Diagnostic {
  const from = locationToOffset(view, item.start_location);
  const to = Math.max(from, locationToOffset(view, item.end_location));
  const isError = item.code === null || ERROR_SEVERITY_CODES.has(item.code);

  const actions: Action[] = [];
  if (item.fix && item.fix.edits.length > 0) {
    const fixEdits = item.fix.edits;
    actions.push({
      name: item.fix.message ?? 'Quick fix',
      apply(targetView) {
        const changes = fixEdits.map((edit) => ({
          from: locationToOffset(targetView, edit.location),
          to: locationToOffset(targetView, edit.end_location),
          insert: edit.content ?? '',
        }));
        targetView.dispatch({ changes });
      },
    });
  }

  return {
    from,
    to,
    severity: isError ? 'error' : 'warning',
    source: item.code ? `Ruff (${item.code})` : 'Ruff',
    message: item.message,
    actions: actions.length > 0 ? actions : undefined,
  };
}

export function createRuffLinterExtensions(knownGlobals: readonly string[] = []): Extension[] {
  const knownGlobalsSet = new Set(knownGlobals);

  const ruffLinter = linter(
    async (view) => {
      const code = view.state.doc.toString();
      if (!code.trim()) return [];
      try {
        const workspace = await getRuffWorkspace();
        const raw = workspace.check(code) as RuffDiagnostic[];
        if (!Array.isArray(raw)) return [];
        return raw
          .filter((d) => !isKnownGlobalUndefinedDiagnostic(d, knownGlobalsSet))
          .map((d) => mapRuffDiagnostic(view, d));
      } catch {
        return [];
      }
    },
    { delay: 350 },
  );

  return [ruffLinter, lintGutter()];
}
