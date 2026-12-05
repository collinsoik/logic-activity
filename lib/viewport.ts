import { Gate } from './types';
import {
  GATE_WIDTH,
  GATE_HEIGHT,
  GRID_SIZE,
  MIN_GATE_DISTANCE,
  MIN_WORLD_WIDTH,
  MIN_WORLD_HEIGHT,
} from '@/config/constants';

export interface CanvasView {
  /** Screen pixels per world unit (<= 1). */
  scale: number;
  /** Visible world size in world units. */
  worldWidth: number;
  worldHeight: number;
}

// Room kept around gates when shrinking to fit them on screen.
const FIT_MARGIN_X = 8;
const FIT_MARGIN_Y = 20;

/**
 * Work out how to show the circuit inside a container of the given pixel size.
 *
 * - Desktop-sized containers get scale 1 and a world equal to the container,
 *   exactly as before.
 * - Containers smaller than MIN_WORLD_* are scaled down so the bulb, switches
 *   and a usable building area always fit.
 * - If gates sit beyond the visible area (e.g. after rotating a phone from
 *   portrait to landscape) the scale shrinks further so nothing is lost
 *   off-screen.
 *
 * The world always fills the container exactly (no letterboxing):
 * worldWidth * scale === containerWidth.
 */
export function computeCanvasView(
  containerWidth: number,
  containerHeight: number,
  gates: Gate[]
): CanvasView {
  if (containerWidth <= 0 || containerHeight <= 0) {
    return {
      scale: 1,
      worldWidth: Math.max(containerWidth, 0),
      worldHeight: Math.max(containerHeight, 0),
    };
  }

  let scale = Math.min(
    1,
    containerWidth / MIN_WORLD_WIDTH,
    containerHeight / MIN_WORLD_HEIGHT
  );

  let neededWidth = 0;
  let neededHeight = 0;
  for (const gate of gates) {
    neededWidth = Math.max(neededWidth, gate.x + GATE_WIDTH + FIT_MARGIN_X);
    neededHeight = Math.max(neededHeight, gate.y + GATE_HEIGHT + FIT_MARGIN_Y);
  }
  if (neededWidth > 0) scale = Math.min(scale, containerWidth / neededWidth);
  if (neededHeight > 0) scale = Math.min(scale, containerHeight / neededHeight);

  return {
    scale,
    worldWidth: containerWidth / scale,
    worldHeight: containerHeight / scale,
  };
}

// Keep new gates clear of the output bulb (top) and the A/B/C nodes (bottom):
// a gate's output port sits at its top edge, its input ports at its bottom.
const BULB_ZONE = 140;
const SWITCH_ZONE = 56;
const SIDE_MARGIN = 16;

function nearestFreeSpot(
  gates: Gate[],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  centerX: number,
  centerY: number
): { x: number; y: number } | null {
  let best: { x: number; y: number; d: number } | null = null;
  const startX = Math.ceil(minX / GRID_SIZE) * GRID_SIZE;
  const startY = Math.ceil(minY / GRID_SIZE) * GRID_SIZE;
  for (let y = startY; y <= maxY; y += GRID_SIZE) {
    for (let x = startX; x <= maxX; x += GRID_SIZE) {
      const free = gates.every(
        (g) => Math.hypot(g.x - x, g.y - y) >= MIN_GATE_DISTANCE
      );
      if (!free) continue;
      const d = Math.hypot(x - centerX, y - centerY);
      if (!best || d < best.d) best = { x, y, d };
    }
  }
  return best && { x: best.x, y: best.y };
}

/**
 * Find a free spot for a new gate, as close to the middle of the building
 * area as possible, that does not overlap existing gates. Used when a gate is
 * added by tapping (phones) rather than dragging. If the visible board is
 * full, the gate goes just to the right of it and the canvas zooms out to show it
 * (see computeCanvasView).
 */
export function findFreeGateSpot(
  gates: Gate[],
  worldWidth: number,
  worldHeight: number
): { x: number; y: number } {
  const minX = SIDE_MARGIN;
  const maxX = Math.max(minX, worldWidth - GATE_WIDTH - SIDE_MARGIN);
  const minY = BULB_ZONE;
  const maxY = Math.max(minY, worldHeight - SWITCH_ZONE - GATE_HEIGHT);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const visible = nearestFreeSpot(gates, minX, maxX, minY, maxY, centerX, centerY);
  if (visible) return visible;

  // Board full: extend to the right by a few gate slots (never downwards,
  // which would push gates into the A/B/C row once the canvas zooms out).
  const extra = MIN_GATE_DISTANCE * 3;
  const beyond = nearestFreeSpot(
    gates, minX, maxX + extra, minY, maxY, centerX, centerY
  );
  if (beyond) return beyond;

  // Practically unreachable (needs dozens of gates); addGate nudges it.
  return { x: maxX + extra + MIN_GATE_DISTANCE, y: centerY };
}
