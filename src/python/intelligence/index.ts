import { autocompletion } from '@codemirror/autocomplete';
import { globalCompletion, localCompletionSource } from '@codemirror/lang-python';
import type { Extension } from '@codemirror/state';
import { createPythonSmartCompletionSource } from './completion';
import { createPythonHoverTooltip } from './hover';
import { createRuffLinterExtensions } from './ruff';

export { formatPythonCode } from './ruff';
export { analyzePythonDocumentContext } from './context';
export { createPythonSmartCompletionSource } from './completion';

export interface PythonIntelligenceOptions {
  knownGlobals?: readonly string[];
}

/**
 * Returns CodeMirror 6 extensions providing:
 * 1. Lezer AST-backed type/module/class IntelliSense + builtins
 * 2. Hover signature & documentation cards
 * 3. Real-time Ruff WASM static diagnostics & quick-fix actions (aware of lesson globals)
 */
export function createPythonIntelligenceExtensions(
  options: PythonIntelligenceOptions = {},
): Extension[] {
  const knownGlobals = options.knownGlobals ?? [];

  return [
    autocompletion({
      activateOnTyping: true,
      icons: true,
      override: [
        createPythonSmartCompletionSource(knownGlobals),
        localCompletionSource,
        globalCompletion,
      ],
    }),
    createPythonHoverTooltip(),
    ...createRuffLinterExtensions(knownGlobals),
  ];
}
