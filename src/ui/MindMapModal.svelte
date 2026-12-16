<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { Transformer } from 'markmap-lib';
  import { Markmap } from 'markmap-view';
  import type { IPureNode } from 'markmap-common';
  import {
    X,
    ZoomIn,
    ZoomOut,
    Maximize2,
    ChevronsDown,
    ChevronsUp,
    GitBranch,
    Copy,
    Check,
  } from '@lucide/svelte';
  import {
    buildMindMapMarkdown,
    handleMindMapKeyZoom,
    handleMindMapWheelZoom,
    listenToNativeZoom,
    type MindMapConfig,
    type MindMapEntry,
  } from '@/curriculum/mindMap';
  import Button from './Button.svelte';
  import { portalToBody, trapModalFocus } from './modalFocusTrap';
  import { playSound } from '@/desktop/sound';

  interface Props {
    config: MindMapConfig;
    open: boolean;
    onClose: () => void;
  }

  let { config, open = false, onClose }: Props = $props();

  let svgEl = $state<SVGSVGElement | null>(null);
  let mm: Markmap | null = null;
  let rootNode: IPureNode | null = null;
  let selectedItem = $state<MindMapEntry | null>(null);
  let copiedExample = $state(false);

  const transformer = new Transformer();

  function findItemByText(text: string): MindMapEntry | null {
    for (const cat of config.categories) {
      for (const item of cat.items) {
        if (text.includes(item.key) || text.includes(item.label)) return item;
      }
    }
    return null;
  }

  function applyFoldLevel(node: IPureNode, depth: number, maxOpenDepth: number) {
    if (!node.payload) node.payload = {};
    node.payload.fold = depth >= maxOpenDepth && (node.children?.length ?? 0) > 0 ? 1 : 0;

    if (node.children) {
      for (const child of node.children) {
        applyFoldLevel(child, depth + 1, maxOpenDepth);
      }
    }
  }

  function destroyMarkmap() {
    if (mm) {
      mm.destroy();
      mm = null;
    }
    rootNode = null;
  }

  async function initMarkmap() {
    await tick();
    if (!svgEl) return;

    destroyMarkmap();
    selectedItem = null;
    copiedExample = false;

    const markdown = buildMindMapMarkdown(config);
    const { root } = transformer.transform(markdown);
    rootNode = root;

    const { accent, palette } = config.theme;

    mm = Markmap.create(
      svgEl,
      {
        initialExpandLevel: 2,
        duration: 300,
        maxWidth: 280,
        paddingX: 16,
        spacingHorizontal: 76,
        spacingVertical: 8,
        zoom: true,
        pan: true,
        autoFit: true,
        color: (node) => {
          const d = node.state?.depth ?? 0;
          if (d === 0) return accent;
          return palette[(node.state?.id ?? 0) % palette.length];
        },
      },
      root,
    );
  }

  function applyImmediateZoom(factor: number) {
    if (!mm || !Number.isFinite(factor) || factor <= 0) return;
    if (mm.svg && mm.zoom) {
      mm.svg.call(mm.zoom.scaleBy, factor);
    } else {
      void mm.rescale(factor);
    }
  }

  function handleWindowWheel(e: WheelEvent) {
    if (!open) return;
    handleMindMapWheelZoom(e, (factor) => applyImmediateZoom(factor));
  }

  function handleWindowGesture(e: Event) {
    if (!open) return;
    e.preventDefault();
    e.stopPropagation();
  }

  $effect(() => {
    const _configId = config.id;
    let unlistenNativeZoom: (() => void) | null = null;
    let disposed = false;

    if (typeof window !== 'undefined' && open) {
      window.addEventListener('wheel', handleWindowWheel, { passive: false, capture: true });
      window.addEventListener('gesturestart', handleWindowGesture, { passive: false, capture: true });
      window.addEventListener('gesturechange', handleWindowGesture, { passive: false, capture: true });
      window.addEventListener('gestureend', handleWindowGesture, { passive: false, capture: true });

      void listenToNativeZoom((factor) => {
        if (!disposed && open) {
          applyImmediateZoom(factor);
        }
      }).then((unlisten) => {
        if (disposed) {
          unlisten();
        } else {
          unlistenNativeZoom = unlisten;
        }
      });
    }

    if (open && svgEl && _configId) {
      void initMarkmap();
    } else if (!open) {
      destroyMarkmap();
    }

    return () => {
      disposed = true;
      if (unlistenNativeZoom) {
        unlistenNativeZoom();
        unlistenNativeZoom = null;
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('wheel', handleWindowWheel, { capture: true });
        window.removeEventListener('gesturestart', handleWindowGesture, { capture: true });
        window.removeEventListener('gesturechange', handleWindowGesture, { capture: true });
        window.removeEventListener('gestureend', handleWindowGesture, { capture: true });
      }
    };
  });

  onDestroy(() => {
    destroyMarkmap();
  });

  function handleSvgClick(e: MouseEvent) {
    const target = e.target as HTMLElement | null;
    const fo = target?.closest('foreignObject');
    const text = fo?.textContent || '';
    const matched = findItemByText(text);
    if (matched) {
      selectedItem = matched;
      copiedExample = false;
    }
  }

  async function expandAll() {
    if (!mm || !rootNode) return;
    applyFoldLevel(rootNode, 0, 99);
    await mm.setData(rootNode, { initialExpandLevel: -1 });
    await mm.fit();
  }

  async function collapseToCategories() {
    if (!mm || !rootNode) return;
    applyFoldLevel(rootNode, 0, 2);
    await mm.setData(rootNode, { initialExpandLevel: 2 });
    await mm.fit();
  }

  async function copySelectedExample() {
    if (!selectedItem?.example) return;
    try {
      await navigator.clipboard.writeText(selectedItem.example);
      copiedExample = true;
      playSound('pop');
      setTimeout(() => (copiedExample = false), 1500);
    } catch {
      copiedExample = false;
    }
  }

  function handleModalKeydown(e: KeyboardEvent): boolean {
    return handleMindMapKeyZoom(e, {
      rescale: (factor) => mm?.rescale(factor),
      fit: () => mm?.fit(),
    });
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }
</script>

{#if open}
  <div
    use:portalToBody
    onclick={handleBackdropClick}
    class="fixed inset-0 z-[9999] bg-[#222222]/65 flex items-center justify-center p-2 sm:p-5"
    role="presentation"
  >
    <div
      use:trapModalFocus={{ onClose, onKeydown: handleModalKeydown }}
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-label={config.title}
      class="w-full max-w-7xl h-[90vh] bg-[var(--color-surface)] text-[var(--color-text)] border-[3px] border-[var(--border-ink)] rounded-[24px] flex flex-col overflow-hidden outline-none"
    >
      <!-- Header -->
      <div class="px-5 py-3 bg-[var(--color-canvas-soft)] border-b-2 border-[var(--border-ink)] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="w-9 h-9 rounded-[12px] border-2 border-[var(--border-ink)] text-white flex items-center justify-center shrink-0"
            style:background-color={config.theme.accent}
          >
            <GitBranch size={18} />
          </div>
          <div class="min-w-0">
            <h2 class="text-base sm:text-lg font-black leading-tight m-0 truncate">
              {config.title}
            </h2>
            <p class="text-[11px] font-mono text-[var(--color-text-muted)] m-0 mt-0.5">
              Click any node to inspect code · Drag to pan · Scroll to zoom
            </p>
          </div>
        </div>

        <!-- Mind Map Controls -->
        <div class="flex flex-wrap items-center gap-1.5">
          <Button variant="secondary" size="sm" dataSound="tick" ariaLabel="Zoom in" onclick={() => mm?.rescale(1.25)}>
            <ZoomIn size={15} />
          </Button>
          <Button variant="secondary" size="sm" dataSound="tick" ariaLabel="Zoom out" onclick={() => mm?.rescale(0.8)}>
            <ZoomOut size={15} />
          </Button>
          <Button variant="secondary" size="sm" dataSound="tick" ariaLabel="Fit to screen" onclick={() => mm?.fit()}>
            <Maximize2 size={14} />
            <span class="hidden md:inline">Fit</span>
          </Button>
          <Button variant="secondary" size="sm" dataSound="tick" ariaLabel="Expand all branches" onclick={expandAll}>
            <ChevronsDown size={15} />
            <span class="hidden md:inline">Expand All</span>
          </Button>
          <Button variant="secondary" size="sm" dataSound="tick" ariaLabel="Collapse to categories" onclick={collapseToCategories}>
            <ChevronsUp size={15} />
            <span class="hidden md:inline">Collapse</span>
          </Button>
          <Button variant="primary" size="sm" dataSound="tick" ariaLabel="Close mind map" onclick={onClose}>
            <X size={15} />
            <span class="hidden sm:inline">Close</span>
          </Button>
        </div>
      </div>

      <!-- Interactive Markmap SVG Canvas -->
      <div
        class="relative flex-1 min-h-0 bg-[var(--color-canvas)] overflow-hidden"
        style:--mm-code-bg={config.theme.codeBg}
        style:--mm-code-text={config.theme.codeText}
        style:--mm-code-border={config.theme.codeBorder}
      >
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <svg
          bind:this={svgEl}
          onclick={handleSvgClick}
          class="w-full h-full select-none markmap-canvas"
        ></svg>

        <!-- Floating Quick Snippet Bar when a node is clicked -->
        {#if selectedItem}
          <div class="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-[440px] bg-[var(--color-surface)] border-[3px] border-[var(--border-ink)] rounded-[18px] p-3.5 z-10">
            <div class="flex items-center justify-between gap-2 mb-2">
              <div class="flex items-center gap-2 min-w-0">
                <code
                  class="text-xs font-mono font-black truncate"
                  style:color={config.theme.accent}
                >
                  {selectedItem.key}
                </code>
                <span class="text-xs font-bold text-[var(--color-text-muted)] truncate">
                  {selectedItem.label}
                </span>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  data-sound="none"
                  onclick={copySelectedExample}
                  class="text-[11px] font-mono font-bold px-2.5 py-1 rounded-[10px] border-2 border-[var(--border-ink)] bg-[var(--color-canvas-soft)] hover:bg-[#FFD43B] hover:text-[#111827] flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {#if copiedExample}
                    <Check size={12} class="text-[#16A34A]" />
                    <span>Copied</span>
                  {:else}
                    <Copy size={12} />
                    <span>Copy</span>
                  {/if}
                </button>
                <button
                  type="button"
                  data-sound="tick"
                  onclick={() => (selectedItem = null)}
                  class="p-1 rounded-[8px] text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
                  aria-label="Dismiss snippet"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            <pre class="m-0 p-3 rounded-[12px] border-2 border-[var(--border-ink)] bg-[#1C1A18] text-[#FAF5EE] font-mono text-xs overflow-x-auto leading-relaxed"><code>{selectedItem.example}</code></pre>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  :global(.markmap-canvas .markmap-node) {
    cursor: pointer;
  }
  :global(.markmap-canvas .markmap-foreign) {
    font-family: 'Nunito', system-ui, sans-serif;
    font-size: 13px;
    color: var(--color-text);
  }
  :global(.markmap-canvas .markmap-foreign code) {
    font-family: 'JetBrains Mono', ui-monospace, monospace;
    font-size: 12px;
    font-weight: 700;
    background: var(--mm-code-bg, #eff6ff);
    color: var(--mm-code-text, #1e40af);
    padding: 1px 5px;
    border-radius: 5px;
    border: 1px solid var(--mm-code-border, #bfdbfe);
  }
</style>
