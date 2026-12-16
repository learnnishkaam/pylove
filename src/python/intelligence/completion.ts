import {
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete';
import { syntaxTree } from '@codemirror/language';
import {
  ALL_MODULE_NAMES,
  MODULE_CATALOG,
  PYTHON_BUILTINS_DOCS,
  TYPE_MEMBERS,
  type PythonSymbolDoc,
} from './catalog';
import {
  analyzePythonDocumentContext,
  findEnclosingClass,
  resolveQualifierMembers,
} from './context';

function toCompletions(docs: readonly PythonSymbolDoc[], boost = 0): Completion[] {
  return docs.map((d) => ({
    label: d.label,
    type: d.type,
    detail: d.detail,
    info: d.info,
    boost,
  }));
}

const MODULE_COMPLETIONS: Completion[] = ALL_MODULE_NAMES.map((name) => ({
  label: name,
  type: 'namespace',
  detail: 'module',
  info: `Python module ${name}.`,
  boost: 15,
}));

const BUILTIN_COMPLETIONS: Completion[] = toCompletions(PYTHON_BUILTINS_DOCS, 5);

const FALLBACK_MEMBER_COMPLETIONS: Completion[] = (() => {
  const seen = new Set<string>();
  const merged: Completion[] = [];
  for (const group of ['str', 'list', 'dict', 'set'] as const) {
    for (const sym of TYPE_MEMBERS[group]) {
      if (!seen.has(sym.label)) {
        seen.add(sym.label);
        merged.push({
          label: sym.label,
          type: sym.type,
          detail: `${group}${sym.detail}`,
          info: sym.info,
          boost: -5,
        });
      }
    }
  }
  return merged;
})();

export function createPythonSmartCompletionSource(knownGlobals: readonly string[] = []) {
  const globalCompletions: Completion[] = knownGlobals.map((name) => ({
    label: name,
    type: 'variable',
    detail: 'pre-set lesson variable',
    info: `Variable "${name}" is pre-set by this lesson's test environment.`,
    boost: 30,
  }));

  return (context: CompletionContext): CompletionResult | null => {
    const docText = context.state.doc.toString();
    const line = context.state.doc.lineAt(context.pos);
    const linePrefix = line.text.slice(0, context.pos - line.from);

    // 1. `from <module> import <prefix>`
    const fromMatch = linePrefix.match(/^\s*from\s+([A-Za-z0-9_.]+)\s+import\s+([A-Za-z0-9_]*)$/);
    if (fromMatch) {
      const members = MODULE_CATALOG[fromMatch[1]];
      if (members) {
        return {
          from: context.pos - fromMatch[2].length,
          options: toCompletions(members, 20),
        };
      }
    }

    // 2. `import <prefix>` or `from <prefix>`
    const importMatch = linePrefix.match(/^\s*(?:import|from)\s+([A-Za-z0-9_.]*)$/);
    if (importMatch) {
      return {
        from: context.pos - importMatch[1].length,
        options: MODULE_COMPLETIONS,
      };
    }

    // 3. Dot-member completion: `<expr>.<prefix>`
    const dotMatch = linePrefix.match(/([A-Za-z_][A-Za-z0-9_.]*)\.([A-Za-z0-9_]*)$/);
    if (dotMatch) {
      const target = dotMatch[1];
      const prefix = dotMatch[2];
      const from = context.pos - prefix.length;
      const stateTree = syntaxTree(context.state);
      const tree = stateTree.length === docText.length && stateTree.type.name === 'Script'
        ? stateTree
        : undefined;
      const docCtx = analyzePythonDocumentContext(docText, tree);
      const enclosingClass = target === 'self' ? findEnclosingClass(docText, context.pos, tree) : null;
      const resolved = resolveQualifierMembers(docCtx, target, enclosingClass);

      if (resolved) {
        return { from, options: toCompletions(resolved.members, 25) };
      }

      if (prefix.length > 0 || context.explicit) {
        return { from, options: FALLBACK_MEMBER_COMPLETIONS };
      }
      return null;
    }

    // 4. Bare identifiers: pre-set lesson globals + documented builtins
    const word = context.matchBefore(/[A-Za-z_][A-Za-z0-9_]*/);
    if (!word || (word.from === word.to && !context.explicit)) return null;

    return {
      from: word.from,
      options: [...globalCompletions, ...BUILTIN_COMPLETIONS],
    };
  };
}
