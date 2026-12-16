import { pythonLanguage } from '@codemirror/lang-python';
import type { SyntaxNode, Tree } from '@lezer/common';
import { MODULE_CATALOG, TYPE_MEMBERS, type PythonSymbolDoc } from './catalog';

export interface PythonDocumentContext {
  moduleAliases: Map<string, string>;
  varTypes: Map<string, string>;
  classMembers: Map<string, PythonSymbolDoc[]>;
}

const ANNOTATION_TYPE_PREFIXES: ReadonlyArray<readonly [string, string]> = [
  ['list', 'list'],
  ['dict', 'dict'],
  ['set', 'set'],
  ['str', 'str'],
  ['tuple', 'tuple'],
];

const CALL_TYPE_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/^(?:str|input)\s*\(/, 'str'],
  [/^list\s*\(/, 'list'],
  [/^dict\s*\(/, 'dict'],
  [/^set\s*\(/, 'set'],
  [/^tuple\s*\(/, 'tuple'],
  [/^open\s*\(/, 'file'],
  [/^requests\.(?:get|post|put|patch|delete|head|request)\s*\(/, 'response'],
  [/^(?:pathlib\.)?Path\s*\(/, 'path'],
  [/^sqlite3\.connect\s*\(/, 'connection'],
];

const LITERAL_NODE_TYPES: Readonly<Record<string, string>> = {
  String: 'str',
  FormatString: 'str',
  ArrayExpression: 'list',
  ArrayComprehensionExpression: 'list',
  DictionaryExpression: 'dict',
  DictionaryComprehensionExpression: 'dict',
  SetExpression: 'set',
  SetComprehensionExpression: 'set',
  TupleExpression: 'tuple',
};

function slice(code: string, node: SyntaxNode): string {
  return code.slice(node.from, node.to);
}

function parseImportStatement(
  code: string,
  node: SyntaxNode,
  moduleAliases: Map<string, string>,
): void {
  const text = slice(code, node).trim();

  const fromMatch = text.match(/^from\s+([A-Za-z0-9_.]+)\s+import\s+(.+)$/s);
  if (fromMatch) {
    const baseMod = fromMatch[1];
    const items = fromMatch[2].replace(/[()]/g, '').split(',');
    for (const raw of items) {
      const pair = raw.trim().match(/^([A-Za-z_][A-Za-z0-9_]*)(?:\s+as\s+([A-Za-z_][A-Za-z0-9_]*))?$/);
      if (!pair) continue;
      const imported = pair[1];
      const alias = pair[2] ?? imported;
      const fullMod = `${baseMod}.${imported}`;
      if (MODULE_CATALOG[fullMod]) {
        moduleAliases.set(alias, fullMod);
      }
    }
    return;
  }

  const impMatch = text.match(/^import\s+(.+)$/s);
  if (!impMatch) return;
  for (const raw of impMatch[1].split(',')) {
    const pair = raw.trim().match(/^([A-Za-z0-9_.]+)(?:\s+as\s+([A-Za-z_][A-Za-z0-9_]*))?$/);
    if (!pair) continue;
    const mod = pair[1];
    const alias = pair[2] ?? mod.split('.')[0];
    moduleAliases.set(alias, mod);
  }
}

function parseClassDefinition(
  code: string,
  node: SyntaxNode,
  classMembers: Map<string, PythonSymbolDoc[]>,
): void {
  const nameNode = node.getChild('VariableName');
  const bodyNode = node.getChild('Body');
  if (!nameNode || !bodyNode) return;

  const className = slice(code, nameNode);
  const members = classMembers.get(className) ?? [];
  classMembers.set(className, members);

  const pushUnique = (doc: PythonSymbolDoc) => {
    if (!members.some((m) => m.label === doc.label)) {
      members.push(doc);
    }
  };

  for (let child = bodyNode.firstChild; child; child = child.nextSibling) {
    if (child.name !== 'FunctionDefinition') continue;

    const fnNameNode = child.getChild('VariableName');
    const paramListNode = child.getChild('ParamList');
    const fnName = fnNameNode ? slice(code, fnNameNode) : '';

    if (fnName && !fnName.startsWith('__')) {
      const rawParams = paramListNode ? slice(code, paramListNode).slice(1, -1) : '';
      const params = rawParams
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p && p !== 'self' && p !== 'cls')
        .join(', ');
      pushUnique({
        label: fnName,
        type: 'method',
        detail: `(${params})`,
        info: `Method of ${className}.`,
      });
    }

    const fnBody = child.getChild('Body');
    if (fnBody) {
      const cursor = fnBody.cursor();
      do {
        if (cursor.name === 'AssignStatement') {
          const target = cursor.node.firstChild;
          if (target?.name === 'MemberExpression') {
            const targetText = slice(code, target);
            const attrMatch = targetText.match(/^self\.([A-Za-z_][A-Za-z0-9_]*)$/);
            if (attrMatch) {
              pushUnique({
                label: attrMatch[1],
                type: 'property',
                detail: `${className} attribute`,
                info: `Instance attribute on ${className}.`,
              });
            }
          }
        }
      } while (cursor.next() && cursor.from < fnBody.to);
    }
  }
}

function inferTypeFromAssignment(
  code: string,
  node: SyntaxNode,
  classMembers: Map<string, PythonSymbolDoc[]>,
): [string, string] | null {
  const lhs = node.firstChild;
  if (!lhs || lhs.name !== 'VariableName') return null;
  const varName = slice(code, lhs);

  // 1. Explicit type annotation (`nums: list[int] = ...`)
  const typeDef = node.getChild('TypeDef');
  if (typeDef) {
    const annText = slice(code, typeDef).replace(/^:\s*/, '').trim().toLowerCase();
    for (const [prefix, resolved] of ANNOTATION_TYPE_PREFIXES) {
      if (annText.startsWith(prefix)) {
        return [varName, resolved];
      }
    }
  }

  // 2. Right-hand side expression node (child after AssignOp)
  const assignOp = node.getChild('AssignOp');
  const rhs = assignOp?.nextSibling;
  if (!rhs) return null;

  const literalType = LITERAL_NODE_TYPES[rhs.name];
  if (literalType) {
    return [varName, literalType];
  }

  if (rhs.name === 'CallExpression') {
    const rhsText = slice(code, rhs).trim();
    for (const [pattern, resolved] of CALL_TYPE_PATTERNS) {
      if (pattern.test(rhsText)) {
        return [varName, resolved];
      }
    }
    const ctorMatch = rhsText.match(/^([A-Z][A-Za-z0-9_]*)\s*\(/);
    if (ctorMatch && classMembers.has(ctorMatch[1])) {
      return [varName, `class:${ctorMatch[1]}`];
    }
  }

  return null;
}

/**
 * Extracts imports, inferred variable types, and user-defined class members
 * using the real `@lezer/python` syntax tree (immune to comments and strings).
 */
export function analyzePythonDocumentContext(
  code: string,
  existingTree?: Tree,
): PythonDocumentContext {
  const tree = existingTree ?? pythonLanguage.parser.parse(code);
  const moduleAliases = new Map<string, string>();
  const varTypes = new Map<string, string>();
  const classMembers = new Map<string, PythonSymbolDoc[]>();

  // Pass 1: collect imports and class definitions first so constructor calls resolve accurately
  const cursor = tree.cursor();
  do {
    if (cursor.name === 'ImportStatement') {
      parseImportStatement(code, cursor.node, moduleAliases);
    } else if (cursor.name === 'ClassDefinition') {
      parseClassDefinition(code, cursor.node, classMembers);
    }
  } while (cursor.next());

  // Pass 2: collect variable assignments and `with open(...) as f:` bindings
  const cursor2 = tree.cursor();
  do {
    if (cursor2.name === 'AssignStatement') {
      const inferred = inferTypeFromAssignment(code, cursor2.node, classMembers);
      if (inferred) {
        varTypes.set(inferred[0], inferred[1]);
      }
    } else if (cursor2.name === 'WithStatement') {
      const callNode = cursor2.node.getChild('CallExpression');
      const asNode = cursor2.node.getChild('as');
      const aliasNode = asNode?.nextSibling;
      if (
        callNode &&
        aliasNode?.name === 'VariableName' &&
        /^open\s*\(/.test(slice(code, callNode).trim())
      ) {
        varTypes.set(slice(code, aliasNode), 'file');
      }
    }
  } while (cursor2.next());

  return { moduleAliases, varTypes, classMembers };
}

export function findEnclosingClass(code: string, pos: number, tree?: Tree): string | null {
  const activeTree = tree ?? pythonLanguage.parser.parse(code);
  let node: SyntaxNode | null = activeTree.resolveInner(pos, -1);
  while (node) {
    if (node.name === 'ClassDefinition') {
      const nameNode = node.getChild('VariableName');
      return nameNode ? slice(code, nameNode) : null;
    }
    node = node.parent;
  }
  return null;
}

/**
 * Canonical member resolver shared by both dot-completion and hover tooltips.
 */
export function resolveQualifierMembers(
  ctx: PythonDocumentContext,
  qualifier: string,
  enclosingClass: string | null = null,
): { owner: string; members: PythonSymbolDoc[] } | null {
  const modName = ctx.moduleAliases.get(qualifier) ?? (MODULE_CATALOG[qualifier] ? qualifier : null);
  if (modName && MODULE_CATALOG[modName]) {
    return { owner: modName, members: MODULE_CATALOG[modName] };
  }

  if (qualifier === 'self' && enclosingClass && ctx.classMembers.has(enclosingClass)) {
    return { owner: enclosingClass, members: ctx.classMembers.get(enclosingClass)! };
  }

  const inferred = ctx.varTypes.get(qualifier);
  if (inferred) {
    if (inferred.startsWith('class:')) {
      const clsName = inferred.slice(6);
      const members = ctx.classMembers.get(clsName);
      if (members && members.length > 0) {
        return { owner: clsName, members };
      }
    } else if (TYPE_MEMBERS[inferred]) {
      return { owner: inferred, members: TYPE_MEMBERS[inferred] };
    }
  }

  if (ctx.classMembers.has(qualifier)) {
    return { owner: qualifier, members: ctx.classMembers.get(qualifier)! };
  }

  return null;
}
