'use client';

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Where focus goes when the element that opened a dialog is gone. */
const FALLBACK_FOCUS = '.ga-header button:not([disabled]), .ga-toolbar button:not([disabled])';

const isShown = (el: HTMLElement) => el.getClientRects().length > 0;

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isShown);
}

interface ModalDialogOptions {
  /** Escape calls this. Leave it out where Escape must not close the dialog. */
  onEscape?: () => void;
  /** Defaults to true; pass false while the dialog is mounted but closed. */
  active?: boolean;
}

/**
 * Modal dialog behaviour for `ref`'s element:
 * - focus moves into it (`[data-autofocus]`, else its first focusable element),
 * - Tab / Shift+Tab cycle inside it,
 * - everything outside it is made `inert` (unreachable by keyboard, pointer
 *   and assistive tech), except elements marked `data-dialog-backdrop`,
 * - Escape calls `onEscape` when given,
 * - on close, focus returns to what had it before (or to the first control
 *   in the header/toolbar if that is gone).
 */
export function useModalDialog(
  ref: RefObject<HTMLElement | null>,
  { onEscape, active = true }: ModalDialogOptions = {}
) {
  const onEscapeRef = useRef(onEscape);
  useLayoutEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!active || !dialog) return;
    // The opener may already be gone (e.g. entering versus mode swaps the
    // toolbar), leaving focus on <body>; that is not a place to return to.
    const opener = document.activeElement;
    const returnTo =
      opener instanceof HTMLElement && opener !== document.body ? opener : null;

    // Inert the siblings of the dialog and of each of its ancestors.
    const inerted: HTMLElement[] = [];
    for (let node: HTMLElement = dialog; node.parentElement && node !== document.body; node = node.parentElement) {
      for (const sibling of Array.from(node.parentElement.children)) {
        if (sibling === node || !(sibling instanceof HTMLElement) || sibling.inert) continue;
        // Leave scripts and framework elements (route announcer, dev overlay) alone.
        if (/^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(sibling.tagName) || sibling.tagName.includes('-')) continue;
        if (sibling.hasAttribute('data-dialog-backdrop')) continue;
        sibling.inert = true;
        inerted.push(sibling);
      }
    }

    const initial =
      dialog.querySelector<HTMLElement>('[data-autofocus]') ?? focusables(dialog)[0] ?? dialog;
    if (initial === dialog && !dialog.hasAttribute('tabindex')) dialog.tabIndex = -1;
    initial.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onEscapeRef.current?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables(dialog);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (e.shiftKey && (current === first || !dialog.contains(current))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !dialog.contains(current))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      for (const el of inerted) el.inert = false;
      const restoreFocus = () => {
        const back =
          returnTo && returnTo.isConnected && isShown(returnTo) && !returnTo.closest('[inert]')
            ? returnTo
            : Array.from(document.querySelectorAll<HTMLElement>(FALLBACK_FOCUS)).find(isShown);
        back?.focus();
      };
      restoreFocus();
      // Closing a dialog can come with other UI swapping out in a later commit
      // (e.g. leaving versus mode replaces the toolbar that just got focus).
      // Check again once that has settled, and only if focus was dropped.
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (!active || active === document.body) restoreFocus();
      });
    };
  }, [active, ref]);
}
