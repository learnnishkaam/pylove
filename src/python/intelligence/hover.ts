import { syntaxTree } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { hoverTooltip, type Tooltip } from '@codemirror/view';
import { PYTHON_BUILTINS_DOCS, TYPE_MEMBERS, type PythonSymbolDoc } from './catalog';
import {
  analyzePythonDocumentContext,
  findEnclosingClass,
  resolveQualifierMembers,
} from './context';

function lookupHoverDoc(
  docText: string,
  lineText: string,
  col: number,
  absPos: number,
  stateTree?: ReturnType<typeof syntaxTree>,
): PythonSymbolDoc | null {
  let start = col;
  let end = col;
  while (start > 0 && /[A-Za-z0-9_]/.test(lineText[start - 1])) start--;
  while (end < lineText.length && /[A-Za-z0-9_]/.test(lineText[end])) end++;
  const word = lineText.slice(start, end);
  if (!word) return null;

  const beforeWord = lineText.slice(0, start);
  const dotQual = beforeWord.match(/([A-Za-z_][A-Za-z0-9_.]*)\.$/);
  if (dotQual) {
    const qual = dotQual[1];
    const tree = stateTree && stateTree.length === docText.length && stateTree.type.name === 'Script'
      ? stateTree
      : undefined;
    const docCtx = analyzePythonDocumentContext(docText, tree);
    const enclosingClass = qual === 'self' ? findEnclosingClass(docText, absPos, tree) : null;
    const resolved = resolveQualifierMembers(docCtx, qual, enclosingClass);
    if (resolved) {
      const hit = resolved.members.find((s) => s.label === word);
      if (hit) return { ...hit, label: `${resolved.owner}.${hit.label}` };
    }
    for (const [typeName, members] of Object.entries(TYPE_MEMBERS)) {
      const hit = members.find((s) => s.label === word);
      if (hit) return { ...hit, label: `${typeName}.${hit.label}` };
    }
    return null;
  }

  return PYTHON_BUILTINS_DOCS.find((s) => s.label === word) ?? null;
}

export function createPythonHoverTooltip(): Extension {
  return hoverTooltip((view, pos): Tooltip | null => {
    const line = view.state.doc.lineAt(pos);
    const hit = lookupHoverDoc(
      view.state.doc.toString(),
      line.text,
      pos - line.from,
      pos,
      syntaxTree(view.state),
    );
    if (!hit) return null;

    return {
      pos,
      above: true,
      create() {
        const dom = document.createElement('div');
        dom.className = 'pylove-hover-card';
        const sig = document.createElement('div');
        sig.className = 'pylove-hover-sig';
        sig.textContent = `${hit.label}${hit.detail.startsWith('(') ? hit.detail : ` : ${hit.detail}`}`;
        const desc = document.createElement('div');
        desc.className = 'pylove-hover-desc';
        desc.textContent = hit.info;
        dom.appendChild(sig);
        dom.appendChild(desc);
        return { dom };
      },
    };
  });
}
