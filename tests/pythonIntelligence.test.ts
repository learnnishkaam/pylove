import { describe, expect, it } from 'vitest';
import { EditorState } from '@codemirror/state';
import { CompletionContext } from '@codemirror/autocomplete';
import {
  analyzePythonDocumentContext,
  createPythonSmartCompletionSource,
} from '@/python/intelligence';

function completeAt(code: string, knownGlobals: string[] = []) {
  const state = EditorState.create({ doc: code });
  const ctx = new CompletionContext(state, code.length, true);
  const source = createPythonSmartCompletionSource(knownGlobals);
  return source(ctx);
}

describe('pythonIntelligence', () => {
  it('infers variable types, module aliases, and class members from Python code', () => {
    const code = [
      'import json as j',
      'nums = [1, 2, 3]',
      'name = "Ada"',
      'resp = requests.get("https://haydermuhib.me")',
      'class Robot:',
      '    def __init__(self, label):',
      '        self.label = label',
      '    def speak(self, msg):',
      '        return msg',
      'bot = Robot("R2")',
    ].join('\n');

    const ctx = analyzePythonDocumentContext(code);
    expect(ctx.moduleAliases.get('j')).toBe('json');
    expect(ctx.varTypes.get('nums')).toBe('list');
    expect(ctx.varTypes.get('name')).toBe('str');
    expect(ctx.varTypes.get('resp')).toBe('response');
    expect(ctx.varTypes.get('bot')).toBe('class:Robot');
    expect(ctx.classMembers.get('Robot')?.map((m) => m.label)).toEqual(['label', 'speak']);
  });

  it('provides dot-member completions for built-in types, modules, classes, and lesson globals', () => {
    const listRes = completeAt('nums = []\nnums.app');
    expect(listRes?.options.some((o) => o.label === 'append')).toBe(true);

    const modRes = completeAt('import json as j\nj.lo');
    expect(modRes?.options.some((o) => o.label === 'loads')).toBe(true);

    const fromRes = completeAt('from collections import Cou');
    expect(fromRes?.options.some((o) => o.label === 'Counter')).toBe(true);

    const importRes = completeAt('import req');
    expect(importRes?.options.some((o) => o.label === 'requests')).toBe(true);

    const globalRes = completeAt('wi', ['wind', 'status']);
    expect(globalRes?.options.some((o) => o.label === 'wind')).toBe(true);
  });
});
