'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';

/**
 * Small disclosure/popover helper: tracks open state, closes on Escape and
 * on outside pointer-down, moves focus into the panel when it opens and back
 * to the trigger when it is dismissed with the keyboard.
 *
 * Put `data-autofocus` on the element that should receive focus on open;
 * otherwise the first focusable element in the panel is used.
 */
export function usePopover<T extends HTMLElement = HTMLButtonElement>() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<T>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  const toggle = useCallback(() => setOpen((o) => !o), []);

  useEffect(() => {
    if (!open) return;

    const panel = panelRef.current;
    const target =
      panel?.querySelector<HTMLElement>('[data-autofocus]') ??
      panel?.querySelector<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
    target?.focus({ preventScroll: false });
    target?.scrollIntoView?.({ block: 'nearest' });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (!t) return;
      if (panelRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      close(false);
    };
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as Node | null;
      if (!t) return;
      if (panelRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      close(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [open, close]);

  return { open, setOpen, toggle, close, triggerRef, panelRef, panelId };
}

/** Arrow-key / Home / End navigation between the items of a list or menu. */
export function handleListKeyDown(
  e: React.KeyboardEvent<HTMLElement>,
  itemSelector = '[role="menuitem"], button'
) {
  const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
  if (!keys.includes(e.key)) return;
  const items = Array.from(
    e.currentTarget.querySelectorAll<HTMLElement>(itemSelector)
  ).filter((el) => !el.hasAttribute('disabled'));
  if (items.length === 0) return;
  e.preventDefault();
  const index = items.indexOf(document.activeElement as HTMLElement);
  let next = 0;
  if (e.key === 'ArrowDown') next = index < 0 ? 0 : (index + 1) % items.length;
  if (e.key === 'ArrowUp') next = index < 0 ? items.length - 1 : (index - 1 + items.length) % items.length;
  if (e.key === 'End') next = items.length - 1;
  items[next].focus();
}
