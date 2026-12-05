/**
 * Tracks which pointers (fingers, pens, mouse) are currently pressed anywhere
 * on the page, so drag gestures can ignore a second finger instead of letting
 * it start a competing drag.
 */

const active = new Map<number, string>();
let installed = false;

function onDown(e: PointerEvent) {
  if (e.pointerType === 'touch' && e.isPrimary) {
    // A primary touch means no other finger is on the screen: drop any touch
    // whose pointerup/pointercancel never arrived so nothing can stay stuck.
    for (const [id, type] of active) {
      if (type === 'touch') active.delete(id);
    }
  }
  active.set(e.pointerId, e.pointerType);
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
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('pointercancel', onUp, true);
  window.addEventListener('blur', clear);
}

/** True when some pointer other than `pointerId` is currently pressed. */
export function otherPointersDown(pointerId: number): boolean {
  for (const id of active.keys()) {
    if (id !== pointerId) return true;
  }
  return false;
}
