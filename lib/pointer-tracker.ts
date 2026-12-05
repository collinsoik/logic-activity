/**
 * Tracks which pointers (fingers, pens, mouse) are currently pressed anywhere
 * on the page, so drag gestures can ignore a second finger instead of letting
 * it start a competing drag.
 */

const active = new Map<number, string>();
let installed = false;

function onDown(e: PointerEvent) {
  // Only primary-button mouse presses count; a right-click (context menu) is
  // not a drag and its pointerup often never arrives.
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.pointerType === 'touch' && e.isPrimary) {
    // A primary touch means no other finger is on the screen: drop any touch
    // whose pointerup/pointercancel never arrived so nothing can stay stuck.
    for (const [id, type] of active) {
      if (type === 'touch') active.delete(id);
    }
  }
  active.set(e.pointerId, e.pointerType);
}

function onMove(e: PointerEvent) {
  // A mouse that moves with no button held is not pressed, whatever we missed.
  if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) active.delete(e.pointerId);
}

function onUp(e: PointerEvent) {
  active.delete(e.pointerId);
}

function clear() {
  active.clear();
}

export function installPointerTracker() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove, true);
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('pointercancel', onUp, true);
  window.addEventListener('blur', clear);
}

/**
 * True when some pointer other than `pointerId` is currently pressed. For a
 * touch or pen press, mouse buttons are ignored: a mouse is never a "second
 * finger", and a mouse press whose pointerup went missing must not block touch.
 */
export function otherPointersDown(pointerId: number, pointerType?: string): boolean {
  for (const [id, type] of active) {
    if (id === pointerId) continue;
    if (type === 'mouse' && pointerType !== undefined && pointerType !== 'mouse') continue;
    return true;
  }
  return false;
}
