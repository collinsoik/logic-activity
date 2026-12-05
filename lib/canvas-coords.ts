import type Konva from 'konva';

export interface Point {
  x: number;
  y: number;
}

/**
 * Coordinate helpers for the circuit stage.
 *
 * "Client" points are viewport pixels (PointerEvent.clientX/Y).
 * "Stage" points are the circuit's own coordinates (gate.x/gate.y, port
 * positions, wire paths). Converting through the stage's absolute transform
 * (and any CSS scale applied to the stage element) keeps pointer input correct
 * even when the stage is scaled or offset to fit a smaller screen.
 */

function contentBox(stage: Konva.Stage) {
  const el: HTMLElement = stage.content ?? stage.container();
  const rect = el.getBoundingClientRect();
  return {
    rect,
    cssScaleX: (el.clientWidth && rect.width / el.clientWidth) || 1,
    cssScaleY: (el.clientHeight && rect.height / el.clientHeight) || 1,
  };
}

/** Viewport point -> stage (circuit) coordinates. */
export function clientToStage(stage: Konva.Stage, clientX: number, clientY: number): Point {
  const { rect, cssScaleX, cssScaleY } = contentBox(stage);
  const local = {
    x: (clientX - rect.left) / cssScaleX,
    y: (clientY - rect.top) / cssScaleY,
  };
  return stage.getAbsoluteTransform().copy().invert().point(local);
}

/**
 * Stage (circuit) coordinates -> pixels relative to the stage's own element,
 * for absolutely positioned HTML placed next to the stage in its container.
 */
export function stageToLocal(stage: Konva.Stage, point: Point): Point {
  return stage.getAbsoluteTransform().point(point);
}

/** Stage (circuit) coordinates -> viewport point. */
export function stageToClient(stage: Konva.Stage, point: Point): Point {
  const { rect, cssScaleX, cssScaleY } = contentBox(stage);
  const local = stageToLocal(stage, point);
  return { x: rect.left + local.x * cssScaleX, y: rect.top + local.y * cssScaleY };
}

/** How many screen pixels one stage unit currently occupies (average of x/y). */
export function stageScreenScale(stage: Konva.Stage): number {
  const { cssScaleX, cssScaleY } = contentBox(stage);
  const scale = stage.getAbsoluteScale();
  const sx = Math.abs(scale.x * cssScaleX) || 1;
  const sy = Math.abs(scale.y * cssScaleY) || 1;
  return (sx + sy) / 2;
}

/** Converts a distance in screen pixels (e.g. a fingertip radius) into stage units. */
export function screenToStageDistance(stage: Konva.Stage, px: number): number {
  return px / stageScreenScale(stage);
}
