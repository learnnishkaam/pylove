const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]):not([type="file"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusable(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
}

export interface ModalFocusOptions {
  onClose: () => void;
  onKeydown?: (e: KeyboardEvent) => boolean;
}

/**
 * Canonical Svelte action for modal dialogs:
 * focuses the dialog on mount, traps Tab/Shift+Tab inside it, handles Escape,
 * and restores focus to the trigger element on destroy.
 */
export function trapModalFocus(node: HTMLElement, options: ModalFocusOptions) {
  let opts = options;
  const previouslyFocused =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  node.focus();

  const handleKeydown = (e: KeyboardEvent) => {
    if (opts.onKeydown?.(e)) {
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      opts.onClose();
      return;
    }

    if (e.key === 'Tab') {
      const focusables = getFocusable(node);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  window.addEventListener('keydown', handleKeydown, true);

  return {
    update(next: ModalFocusOptions) {
      opts = next;
    },
    destroy() {
      window.removeEventListener('keydown', handleKeydown, true);
      previouslyFocused?.focus();
    },
  };
}

export function portalToBody(node: HTMLElement) {
  if (typeof document !== 'undefined' && document.body) {
    document.body.appendChild(node);
  }
  return {
    destroy() {
      node.remove();
    },
  };
}
