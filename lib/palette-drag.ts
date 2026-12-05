import type { GateType } from './types';
import { otherPointersDown } from './pointer-tracker';

/**
 * Palette -> canvas drag built on Pointer Events, so it works the same with a
 * mouse, a finger (iOS Safari never starts HTML5 drag-and-drop from touch) or
 * a pen. The controller is plain DOM code with window listeners: the drag
 * survives even if the palette re-renders or is hidden while dragging (e.g. a
 * drawer that closes to reveal the canvas).
 */

export interface PaletteDropTarget {
  /** Drops only count when released over this element (overlays on top of it are excluded). */
  element: HTMLElement;
  /** Place a gate; returns true when a gate was added. */
  drop: (type: GateType, clientX: number, clientY: number, pointerType: string) => boolean;
  /** On-screen size of a placed gate, so the ghost previews the real size. */
  gateScreenSize: () => { width: number; height: number };
}

let dropTarget: PaletteDropTarget | null = null;

export function setPaletteDropTarget(target: PaletteDropTarget): () => void {
  dropTarget = target;
  return () => {
    if (dropTarget === target) dropTarget = null;
  };
}

export function isOverDropTarget(clientX: number, clientY: number): boolean {
  if (!dropTarget || typeof document === 'undefined') return false;
  const el = document.elementFromPoint(clientX, clientY);
  return !!el && dropTarget.element.contains(el);
}

interface PaletteDragOptions {
  type: GateType;
  /** The palette card; its SVG symbol is cloned into the drag ghost. */
  source: HTMLElement;
  /** Pressed without dragging (tap / click). */
  onTap: () => void;
  /** Called with true when the gate lifts off the palette, false when the drag ends. */
  onDragChange: (dragging: boolean) => void;
}

interface ActiveDrag {
  pointerId: number;
  pointerType: string;
  cancel: () => void;
}

let current: ActiveDrag | null = null;

/** Movement (px) before a press becomes a drag; fingers wobble more than mice. */
function dragThreshold(pointerType: string) {
  return pointerType === 'mouse' ? 4 : 8;
}

function scrollableAncestor(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    const canY = /(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1;
    const canX = /(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth + 1;
    if (canX || canY) return node;
  }
  return null;
}

function createGhost(source: HTMLElement, size: { width: number; height: number }) {
  const ghost = document.createElement('div');
  ghost.setAttribute('data-drag-ghost', '');
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position: 'fixed',
    left: '0px',
    top: '0px',
    width: `${size.width}px`,
    height: `${size.height}px`,
    pointerEvents: 'none',
    zIndex: '1000',
    borderRadius: '8px',
    background: 'rgba(30, 41, 59, 0.85)',
    border: '2px solid #3b82f6',
    boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'opacity 80ms linear',
    willChange: 'transform',
  } satisfies Partial<CSSStyleDeclaration>);
  const svg = source.querySelector('svg');
  if (svg) {
    const clone = svg.cloneNode(true) as SVGElement;
    clone.setAttribute('width', String(Math.round(size.width * 0.7)));
    clone.setAttribute('height', String(Math.round(size.height * 0.85)));
    clone.setAttribute('preserveAspectRatio', 'none');
    ghost.appendChild(clone);
  }
  document.body.appendChild(ghost);
  return ghost;
}

/** Start tracking a press on a palette card. Call from the card's pointerdown. */
export function beginPaletteDrag(e: PointerEvent, options: PaletteDragOptions) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (current) {
    // A new first finger (or a new mouse press) means the previous press
    // ended without telling us, e.g. its pointerup went to a context menu.
    if (e.isPrimary) current.cancel();
    else return;
  }
  if (otherPointersDown(e.pointerId, e.pointerType)) return;
  if (e.pointerType === 'mouse') {
    // No text selection or native drag image while dragging with a mouse.
    e.preventDefault();
  }

  const { type, source, onTap, onDragChange } = options;
  const pointerId = e.pointerId;
  const pointerType = e.pointerType;
  const start = { x: e.clientX, y: e.clientY };
  const scroller = pointerType === 'mouse' ? null : scrollableAncestor(source);
  let mode: 'pending' | 'drag' | 'scroll' = 'pending';
  let last = { ...start };
  let ghost: HTMLDivElement | null = null;
  let ghostSize = { width: 100, height: 80 };

  const placeGhost = (x: number, y: number) => {
    if (!ghost) return;
    // Mouse: gate's top-left follows the cursor (as with the old HTML5 drop).
    // Touch/pen: gate is centred under the finger.
    const left = pointerType === 'mouse' ? x : x - ghostSize.width / 2;
    const top = pointerType === 'mouse' ? y : y - ghostSize.height / 2;
    ghost.style.transform = `translate(${left}px, ${top}px)`;
    ghost.style.opacity = isOverDropTarget(x, y) ? '0.95' : '0.5';
  };

  const cleanup = () => {
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', onUp, true);
    window.removeEventListener('pointercancel', onCancel, true);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('blur', cancel);
    document.removeEventListener('visibilitychange', onVisibility);
    ghost?.remove();
    ghost = null;
    if (current?.pointerId === pointerId) current = null;
    if (mode === 'drag') onDragChange(false);
  };

  function cancel() {
    cleanup();
  }

  function onMove(ev: PointerEvent) {
    if (ev.pointerId !== pointerId) return;
    if (mode === 'pending') {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (Math.hypot(dx, dy) < dragThreshold(pointerType)) return;
      const vertical = Math.abs(dy) > Math.abs(dx) * 2;
      const horizontal = Math.abs(dx) > Math.abs(dy) * 2;
      // In a palette that overflows, swiping along its scroll direction
      // scrolls it (cards use touch-action: none, so we scroll by hand).
      const canScrollY = !!scroller && scroller.scrollHeight > scroller.clientHeight + 1;
      const canScrollX = !!scroller && scroller.scrollWidth > scroller.clientWidth + 1;
      if ((vertical && canScrollY) || (horizontal && canScrollX)) {
        mode = 'scroll';
      } else {
        mode = 'drag';
        ghostSize = dropTarget?.gateScreenSize() ?? ghostSize;
        ghost = createGhost(source, ghostSize);
        onDragChange(true);
      }
    }
    if (mode === 'scroll' && scroller) {
      scroller.scrollTop -= ev.clientY - last.y;
      scroller.scrollLeft -= ev.clientX - last.x;
    } else if (mode === 'drag') {
      placeGhost(ev.clientX, ev.clientY);
    }
    last = { x: ev.clientX, y: ev.clientY };
    if (ev.cancelable) ev.preventDefault();
  }

  function onUp(ev: PointerEvent) {
    if (ev.pointerId !== pointerId) return;
    const wasMode = mode;
    cleanup();
    if (wasMode === 'pending') {
      onTap();
    } else if (wasMode === 'drag' && dropTarget && isOverDropTarget(ev.clientX, ev.clientY)) {
      dropTarget.drop(type, ev.clientX, ev.clientY, pointerType);
    }
  }

  function onCancel(ev: PointerEvent) {
    if (ev.pointerId === pointerId) cancel();
  }

  function onKey(ev: KeyboardEvent) {
    if (ev.key === 'Escape') cancel();
  }

  function onVisibility() {
    if (document.visibilityState === 'hidden') cancel();
  }

  window.addEventListener('pointermove', onMove, true);
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('pointercancel', onCancel, true);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', onVisibility);
  current = { pointerId, pointerType, cancel };
}

/**
 * Ref callback for palette cards / tray buttons: cancel the browser's own
 * handling of touches that start on them. Without this, after a finger drag
 * from a card the browser swallows the `click` of the next tap anywhere for a
 * moment (switches, Run, Done would not respond). Pointer events still fire,
 * so tap / drag / scroll keep working (scrolling is done by hand above), and
 * keyboard activation is unaffected.
 */
export function suppressNativeTouch(el: HTMLElement | null) {
  if (!el) return;
  const onTouchStart = (e: TouchEvent) => {
    if (e.cancelable) e.preventDefault();
  };
  el.addEventListener('touchstart', onTouchStart, { passive: false });
  return () => el.removeEventListener('touchstart', onTouchStart);
}

/** True while a palette card is being pressed or dragged. */
export function isPaletteDragActive() {
  return current !== null;
}
