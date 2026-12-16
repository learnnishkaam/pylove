<script lang="ts">
  import { onMount, onDestroy, untrack } from 'svelte';
  import { EditorView, basicSetup } from 'codemirror';
  import { EditorState, Compartment, Annotation } from '@codemirror/state';
  import { python } from '@codemirror/lang-python';
  import { oneDark } from '@codemirror/theme-one-dark';
  import { createPythonIntelligenceExtensions } from '@/python/intelligence';
  import { EDITOR_FONT_SIZE } from './shortcuts';

  interface Props {
    docKey: string;
    value: string;
    dark: boolean;
    fontSize?: number;
    knownGlobals?: readonly string[];
    onChange: (nextCode: string) => void;
    onChangeFontSize?: (nextSize: number) => void;
  }

  let {
    docKey,
    value,
    dark,
    fontSize = EDITOR_FONT_SIZE.default,
    knownGlobals = [],
    onChange,
    onChangeFontSize,
  }: Props = $props();

  const ExternalSync = Annotation.define<boolean>();
  const themeCompartment = new Compartment();
  const fontSizeCompartment = new Compartment();
  const intelligenceCompartment = new Compartment();

  function handleEditorWheel(e: WheelEvent) {
    if (!onChangeFontSize || (!e.ctrlKey && !e.metaKey) || e.deltaY === 0) return;
    e.preventDefault();
    e.stopPropagation();
    onChangeFontSize(fontSize + (e.deltaY < 0 ? 1 : -1));
  }

  let containerEl = $state<HTMLDivElement | null>(null);
  let view = $state<EditorView | null>(null);
  let activeDocKey = '';

  function buildFontSizeTheme(size: number) {
    const px = `${size}px`;
    const gutterPx = `${Math.min(13, Math.max(11, Math.round(size * 0.8)))}px`;
    return EditorView.theme({
      '&': {
        height: '100%',
        fontSize: px,
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      },
      '.cm-scroller': {
        overflow: 'auto',
        lineHeight: '1.6',
        fontSize: px,
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      },
      '.cm-content': {
        fontSize: px,
      },
      '.cm-gutters': {
        fontSize: gutterPx,
        lineHeight: '1.6',
      },
      '.cm-lineNumbers .cm-gutterElement': {
        minWidth: '28px',
        padding: '0 6px 0 8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
      },
      '.cm-foldGutter': {
        width: '14px',
      },
      '.cm-foldGutter .cm-gutterElement': {
        padding: '0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      },
      '.cm-gutter-lint': {
        width: '12px',
      },
      '.cm-gutter-lint .cm-gutterElement': {
        padding: '0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      },
    });
  }

  const fictionLightTheme = EditorView.theme({
    '&': {
      backgroundColor: '#FFFFFF',
      color: '#111827',
    },
    '.cm-gutters': {
      backgroundColor: '#FFF5E6',
      color: '#3F3F46',
      borderRight: '2px solid #222222',
    },
    '.cm-activeLine': {
      backgroundColor: '#FFF5E6',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#FFE9CE',
      fontWeight: '700',
    },
  });

  const fictionDarkBase = EditorView.theme({
    '.cm-gutters': {
      borderRight: '2px solid #F5E6D3',
    },
  });

  function buildEditorState(
    docText: string,
    isDark: boolean,
    globalsList: readonly string[],
    size: number,
  ): EditorState {
    return EditorState.create({
      doc: docText,
      extensions: [
        basicSetup,
        python(),
        intelligenceCompartment.of(createPythonIntelligenceExtensions({ knownGlobals: globalsList })),
        themeCompartment.of(isDark ? [oneDark, fictionDarkBase] : fictionLightTheme),
        fontSizeCompartment.of(buildFontSizeTheme(size)),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          if (update.transactions.some((tr) => tr.annotation(ExternalSync))) return;
          onChange(update.state.doc.toString());
        }),
      ],
    });
  }

  onMount(() => {
    if (!containerEl) return;
    activeDocKey = docKey;
    view = new EditorView({
      state: buildEditorState(value, dark, knownGlobals, fontSize),
      parent: containerEl,
    });
    containerEl.addEventListener('wheel', handleEditorWheel, { passive: false });
    return () => {
      containerEl?.removeEventListener('wheel', handleEditorWheel);
    };
  });

  // Reset full EditorState (clearing undo history) when switching docKey, or sync external replacements
  $effect(() => {
    const currentView = view;
    const nextKey = docKey;
    const nextValue = value;
    if (!currentView) return;

    if (nextKey !== activeDocKey) {
      activeDocKey = nextKey;
      const snapshot = untrack(() => ({ isDark: dark, globals: knownGlobals, size: fontSize }));
      currentView.setState(buildEditorState(nextValue, snapshot.isDark, snapshot.globals, snapshot.size));
      return;
    }

    const currentText = currentView.state.doc.toString();
    if (nextValue !== currentText) {
      currentView.dispatch({
        changes: { from: 0, to: currentText.length, insert: nextValue },
        annotations: ExternalSync.of(true),
      });
    }
  });

  $effect(() => {
    const currentView = view;
    const isDark = dark;
    if (!currentView) return;
    currentView.dispatch({
      effects: themeCompartment.reconfigure(isDark ? [oneDark, fictionDarkBase] : fictionLightTheme),
    });
  });

  $effect(() => {
    const currentView = view;
    const nextSize = fontSize;
    if (!currentView) return;
    currentView.dispatch({
      effects: fontSizeCompartment.reconfigure(buildFontSizeTheme(nextSize)),
    });
    requestAnimationFrame(() => currentView.requestMeasure());
  });

  // Reconfigure IntelliSense/Ruff globals independently so shared project series update cleanly
  const globalsSignature = $derived(knownGlobals.join(','));
  $effect(() => {
    const currentView = view;
    void globalsSignature;
    const globalsList = untrack(() => knownGlobals);
    if (!currentView) return;
    currentView.dispatch({
      effects: intelligenceCompartment.reconfigure(
        createPythonIntelligenceExtensions({ knownGlobals: globalsList }),
      ),
    });
  });

  onDestroy(() => {
    view?.destroy();
    view = null;
  });
</script>

<div bind:this={containerEl} class="h-full w-full overflow-hidden"></div>
