'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import type Konva from 'konva';
import { useStore } from '@/store';
import { hasCycle } from '@/lib/circuit-eval';
import {
  clientToStage,
  screenToStageDistance,
  stageScreenScale,
  stageToLocal,
  type Point,
} from '@/lib/canvas-coords';
import { canPair, collectPorts, findNearestPort, type PortPoint } from '@/lib/ports';
import { installPointerTracker, otherPointersDown } from '@/lib/pointer-tracker';
import { setPaletteDropTarget } from '@/lib/palette-drag';
import {
  GATE_HEIGHT,
  GATE_WIDTH,
  PORT_HIT_RADIUS,
  TOUCH_PORT_BODY_RADIUS,
  TOUCH_PORT_SNAP_RADIUS,
  TOUCH_PORT_START_RADIUS,
} from '@/config/constants';

interface Geometry {
  switchPositions: Record<string, Point>;
  outputPosition: Point;
}

interface WireGesture {
  pointerId: number;
  pointerType: string;
  startPortId: string;
  startClient: Point;
  moved: boolean;
  cleanup: () => void;
}

const isTouchLike = (pointerType: string) => pointerType !== 'mouse';

/** Screen distance a press must travel before releasing it can create a wire. */
const moveThreshold = (pointerType: string) => (isTouchLike(pointerType) ? 8 : 3);

/**
 * Connect two ports, following the classroom rules: either drag direction,
 * output -> input only, replacing the input's existing wire, while invalid
 * connections leave the existing wire alone.
 */
function connectPorts(a: PortPoint, b: PortPoint) {
  if (!canPair(a, b)) return;
  const from = a.kind === 'output' ? a : b;
  const to = a.kind === 'output' ? b : a;
  const { gates, wires, addWire, removeWire } = useStore.getState();
  const existing = wires.find((w) => w.toPortId === to.id);
  if (existing?.fromPortId === from.id) return;
  if (hasCycle(gates, wires.filter((w) => w.id !== existing?.id), from.id, to.id)) return;
  if (existing) removeWire(existing.id);
  addWire(from.id, to.id);
}

/**
 * All pointer input on the circuit canvas that is not plain Konva gate
 * dragging: starting/finishing wires with generous finger-sized hit areas,
 * tap-to-place for a palette gate, palette drops, and ignoring extra fingers.
 *
 * Wire drags are hit-tested geometrically against port positions (rather than
 * relying on each port's own mouse events), so a fingertip that lands near a
 * port starts a wire, the wire end follows the finger and snaps to the nearest
 * compatible port, and the gate underneath is not dragged instead.
 */
export function useCanvasPointerInput(
  container: HTMLDivElement | null,
  stage: Konva.Stage | null,
  geometry: Geometry
) {
  const geometryRef = useRef(geometry);
  useLayoutEffect(() => {
    geometryRef.current = geometry;
  });

  const gestureRef = useRef<WireGesture | null>(null);

  useEffect(() => {
    if (!container || !stage) return;
    installPointerTracker();

    const ports = () => {
      const { switchPositions, outputPosition } = geometryRef.current;
      return collectPorts(useStore.getState().gates, switchPositions, outputPosition);
    };

    const portAt = (clientX: number, clientY: number, pointerType: string) => {
      const p = clientToStage(stage, clientX, clientY);
      // Mouse keeps the precise, drawn port size.
      if (!isTouchLike(pointerType)) return findNearestPort(ports(), p, 0);
      // Fingers get a fingertip-sized radius (in screen px, whatever the
      // board's scale) around ports, except over a gate's body: there only a
      // press right on a port starts a wire, so the gate's top and bottom
      // edges can still be grabbed to move it.
      const radius = screenToStageDistance(stage, TOUCH_PORT_START_RADIUS);
      const bodyRadius = screenToStageDistance(stage, TOUCH_PORT_BODY_RADIUS);
      const overGate = useStore
        .getState()
        .gates.some((g) => p.x >= g.x && p.x <= g.x + GATE_WIDTH && p.y >= g.y && p.y <= g.y + GATE_HEIGHT);
      return findNearestPort(
        ports(),
        p,
        radius,
        (port) => !overGate || Math.hypot(port.x - p.x, port.y - p.y) <= bodyRadius
      );
    };

    const isCanvasUi = (target: EventTarget | null) =>
      target instanceof Element && !!target.closest('[data-canvas-ui]');

    // ---- Wire gestures -------------------------------------------------------

    const endWire = () => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      gestureRef.current = null;
      gesture.cleanup();
      const state = useStore.getState();
      if (state.draggingWireFrom === gesture.startPortId) state.endWireDrag();
    };

    const snapTarget = (gesture: WireGesture, clientX: number, clientY: number) => {
      const all = ports();
      const start = all.find((p) => p.id === gesture.startPortId);
      if (!start) return { start: null, target: null, point: clientToStage(stage, clientX, clientY) };
      const point = clientToStage(stage, clientX, clientY);
      const radius = screenToStageDistance(
        stage,
        isTouchLike(gesture.pointerType) ? TOUCH_PORT_SNAP_RADIUS : PORT_HIT_RADIUS
      );
      const target = gesture.moved ? findNearestPort(all, point, radius, (p) => canPair(start, p)) : null;
      return { start, target, point };
    };

    // The gesture is abandoned if something else ended it (Escape, level change, Clear).
    const stillActive = (gesture: WireGesture) =>
      useStore.getState().draggingWireFrom === gesture.startPortId;

    const beginWire = (e: PointerEvent, port: PortPoint) => {
      const onMove = (ev: PointerEvent) => {
        const gesture = gestureRef.current;
        if (!gesture || ev.pointerId !== gesture.pointerId) return;
        if (!stillActive(gesture)) return endWire();
        if (
          !gesture.moved &&
          Math.hypot(ev.clientX - gesture.startClient.x, ev.clientY - gesture.startClient.y) >=
            moveThreshold(gesture.pointerType)
        ) {
          gesture.moved = true;
        }
        const { start, target, point } = snapTarget(gesture, ev.clientX, ev.clientY);
        if (!start) return endWire();
        const end = target ?? point;
        useStore.getState().updateWireDrag(end.x, end.y, target?.id ?? null);
        if (ev.cancelable) ev.preventDefault();
      };
      const onUp = (ev: PointerEvent) => {
        const gesture = gestureRef.current;
        if (!gesture || ev.pointerId !== gesture.pointerId) return;
        if (stillActive(gesture)) {
          const { start, target } = snapTarget(gesture, ev.clientX, ev.clientY);
          if (start && target) connectPorts(start, target);
        }
        endWire();
      };
      const onCancel = (ev: PointerEvent) => {
        if (ev.pointerId === gestureRef.current?.pointerId) endWire();
      };
      const onVisibility = () => {
        if (document.visibilityState === 'hidden') endWire();
      };
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onCancel, true);
      window.addEventListener('blur', endWire);
      document.addEventListener('visibilitychange', onVisibility);

      gestureRef.current = {
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startPortId: port.id,
        startClient: { x: e.clientX, y: e.clientY },
        moved: false,
        cleanup: () => {
          window.removeEventListener('pointermove', onMove, true);
          window.removeEventListener('pointerup', onUp, true);
          window.removeEventListener('pointercancel', onCancel, true);
          window.removeEventListener('blur', endWire);
          document.removeEventListener('visibilitychange', onVisibility);
        },
      };
      const state = useStore.getState();
      state.startWireDrag(port.id);
      state.updateWireDrag(port.x, port.y, null);
    };

    // ---- Tap-to-place ---------------------------------------------------------

    let tapCandidate: { pointerId: number; x: number; y: number; pointerType: string } | null = null;

    const isEmptyCanvas = (e: PointerEvent) => {
      if (!(e.target instanceof HTMLCanvasElement)) return false;
      const local = stageToLocal(stage, clientToStage(stage, e.clientX, e.clientY));
      const shape = stage.getIntersection(local);
      return !shape || !shape.findAncestor('.gate');
    };

    const placePendingGate = (clientX: number, clientY: number) => {
      const { pendingGateType, addGate, setPendingGateType } = useStore.getState();
      if (!pendingGateType) return;
      const p = clientToStage(stage, clientX, clientY);
      addGate(pendingGateType, p.x - GATE_WIDTH / 2, p.y - GATE_HEIGHT / 2);
      setPendingGateType(null);
    };

    // ---- Native listeners ------------------------------------------------------

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (isCanvasUi(e.target)) return;
      if (gestureRef.current) {
        // A new first finger means the old touch vanished without pointerup.
        if (e.pointerType === 'touch' && e.isPrimary) endWire();
        else {
          e.stopPropagation();
          return;
        }
      }
      if (otherPointersDown(e.pointerId, e.pointerType)) {
        // Second finger while something is being dragged: ignore it entirely.
        e.stopPropagation();
        return;
      }
      const port = portAt(e.clientX, e.clientY, e.pointerType);
      if (port) {
        // Keep Konva from also starting a gate drag / selection for this press.
        e.stopPropagation();
        e.preventDefault();
        beginWire(e, port);
        return;
      }
      tapCandidate =
        useStore.getState().pendingGateType && isEmptyCanvas(e)
          ? { pointerId: e.pointerId, x: e.clientX, y: e.clientY, pointerType: e.pointerType }
          : null;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (isCanvasUi(e.target)) return;
      const extraFinger = e.touches.length > e.changedTouches.length;
      const t = e.changedTouches[0];
      const onPort = !!t && portAt(t.clientX, t.clientY, 'touch') !== null;
      if (extraFinger || gestureRef.current || onPort) {
        // Konva would otherwise start dragging the gate under the finger.
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (gestureRef.current) e.stopPropagation();
    };

    const onWindowPointerUp = (e: PointerEvent) => {
      const candidate = tapCandidate;
      if (!candidate || candidate.pointerId !== e.pointerId) return;
      tapCandidate = null;
      const slop = isTouchLike(candidate.pointerType) ? 12 : 5;
      if (Math.hypot(e.clientX - candidate.x, e.clientY - candidate.y) <= slop) {
        placePendingGate(e.clientX, e.clientY);
      }
    };
    const onWindowPointerCancel = (e: PointerEvent) => {
      if (tapCandidate?.pointerId === e.pointerId) tapCandidate = null;
    };

    container.addEventListener('pointerdown', onPointerDown, true);
    container.addEventListener('touchstart', onTouchStart, { capture: true, passive: false });
    container.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);

    const unregisterDrop = setPaletteDropTarget({
      element: container,
      drop: (type, clientX, clientY, pointerType) => {
        const p = clientToStage(stage, clientX, clientY);
        const { addGate, setPendingGateType } = useStore.getState();
        // Mouse drops keep the original behaviour (gate's top-left at the cursor);
        // a finger drop centres the gate under the fingertip, matching the ghost.
        if (pointerType === 'mouse') addGate(type, p.x, p.y);
        else addGate(type, p.x - GATE_WIDTH / 2, p.y - GATE_HEIGHT / 2);
        setPendingGateType(null);
        return true;
      },
      gateScreenSize: () => {
        const scale = stageScreenScale(stage);
        return { width: GATE_WIDTH * scale, height: GATE_HEIGHT * scale };
      },
    });

    return () => {
      container.removeEventListener('pointerdown', onPointerDown, true);
      container.removeEventListener('touchstart', onTouchStart, { capture: true });
      container.removeEventListener('mousedown', onMouseDown, true);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
      unregisterDrop();
      endWire();
    };
  }, [container, stage]);
}
