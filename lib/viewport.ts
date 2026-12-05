import { Gate } from './types';
import { snapToGrid, enforceMinDistance } from './snap';
import {
  GATE_WIDTH,
  GATE_HEIGHT,
  GRID_SIZE,
  MIN_GATE_DISTANCE,
  MIN_CANVAS_SCALE,
  MIN_WORLD_WIDTH,
  MIN_WORLD_HEIGHT,
  MIN_WORLD_HEIGHT_WIDE,
  OUTPUT_NODE_Y,
} from '@/config/constants';

export interface CanvasView {
  /** Screen pixels per world unit (MIN_CANVAS_SCALE..1). */
  scale: number;
  /** Visible world size in world units. */
  worldWidth: number;
  worldHeight: number;
}

export interface WorldSize {
  width: number;
  height: number;
}

/**
 * Work out how to show the circuit inside a container of the given pixel size.
 *
 * - Desktop-sized containers get scale 1 and a world equal to the container,
 *   exactly as before.
 * - Containers smaller than MIN_WORLD_* are scaled down so the bulb, switches
 *   and a usable building area fit, but never below MIN_CANVAS_SCALE (ports
 *   and labels must stay readable and touchable).
 *
 * The scale depends only on the container: gates never zoom the board out.
 * Instead they are kept inside the visible world (see gateBounds), so the
 * board cannot "run away" as gates are dragged towards an edge.
 *
 * The world always fills the container exactly (no letterboxing):
 * worldWidth * scale === containerWidth.
 */
export function computeCanvasView(containerWidth: number, containerHeight: number): CanvasView {
  if (containerWidth <= 0 || containerHeight <= 0) {
    return {
      scale: 1,
      worldWidth: Math.max(containerWidth, 0),
      worldHeight: Math.max(containerHeight, 0),
    };
  }

  // A wide board (landscape phone) spreads gates sideways, so it needs less height.
  const minHeight = containerWidth > containerHeight ? MIN_WORLD_HEIGHT_WIDE : MIN_WORLD_HEIGHT;
  const fit = Math.min(1, containerWidth / MIN_WORLD_WIDTH, containerHeight / minHeight);
  const scale = Math.max(MIN_CANVAS_SCALE, fit);

  return {
    scale,
    worldWidth: containerWidth / scale,
    worldHeight: containerHeight / scale,
  };
}

// A gate's output port sits on its top edge and its input ports on its bottom
// edge, so the margins keep every port fully on the board.
const EDGE_MARGIN = 12;
// Room kept free above the A/B/C nodes (centred 30 units above the bottom
// edge, 15 units radius) so a gate's inputs never sit on top of them.
const SWITCH_ZONE = 56;
// Area around the output bulb that new gates are not placed in.
const BULB_HALF_WIDTH = 40;
const BULB_ZONE_BOTTOM = OUTPUT_NODE_Y + 24;

export interface GateBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Where a gate's top-left corner may be, in world units, so the whole gate
 * and all its ports are visible and clear of the A/B/C row. Snapped to the
 * grid so clamped gates stay on it.
 */
export function gateBounds(world: WorldSize): GateBounds {
  const minX = Math.ceil(EDGE_MARGIN / GRID_SIZE) * GRID_SIZE;
  const minY = Math.ceil(EDGE_MARGIN / GRID_SIZE) * GRID_SIZE;
  const maxX = Math.floor((world.width - GATE_WIDTH - EDGE_MARGIN) / GRID_SIZE) * GRID_SIZE;
  const maxY = Math.floor((world.height - SWITCH_ZONE - GATE_HEIGHT) / GRID_SIZE) * GRID_SIZE;
  return { minX, minY, maxX: Math.max(minX, maxX), maxY: Math.max(minY, maxY) };
}

/** True when the world is big enough to be a real, measured board. */
export function isUsableWorld(world: WorldSize): boolean {
  return world.width >= GATE_WIDTH + 2 * EDGE_MARGIN && world.height >= GATE_HEIGHT + SWITCH_ZONE;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

export function clampToBounds(x: number, y: number, b: GateBounds): { x: number; y: number } {
  return { x: clamp(x, b.minX, b.maxX), y: clamp(y, b.minY, b.maxY) };
}

const collides = (x: number, y: number, gates: Gate[]) =>
  gates.some((g) => Math.hypot(g.x - x, g.y - y) < MIN_GATE_DISTANCE);

function inBulbZone(x: number, y: number, world: WorldSize) {
  const cx = world.width / 2;
  return y < BULB_ZONE_BOTTOM && x < cx + BULB_HALF_WIDTH && x + GATE_WIDTH > cx - BULB_HALF_WIDTH;
}

/**
 * Grid spot inside `b` closest to (centerX, centerY) that keeps
 * MIN_GATE_DISTANCE from every gate, or null when there is none.
 */
function nearestFreeSpot(
  gates: Gate[],
  b: GateBounds,
  centerX: number,
  centerY: number,
  skip: (x: number, y: number) => boolean = () => false
): { x: number; y: number } | null {
  let best: { x: number; y: number; d: number } | null = null;
  for (let y = b.minY; y <= b.maxY; y += GRID_SIZE) {
    for (let x = b.minX; x <= b.maxX; x += GRID_SIZE) {
      if (skip(x, y) || collides(x, y, gates)) continue;
      const d = Math.hypot(x - centerX, y - centerY);
      if (!best || d < best.d) best = { x, y, d };
    }
  }
  return best && { x: best.x, y: best.y };
}

/** Grid spot inside `b` that is as far as possible from every gate (board full). */
function leastCrowdedSpot(gates: Gate[], b: GateBounds): { x: number; y: number } {
  let best = { x: b.minX, y: b.minY, d: -1 };
  for (let y = b.minY; y <= b.maxY; y += GRID_SIZE) {
    for (let x = b.minX; x <= b.maxX; x += GRID_SIZE) {
      const d = Math.min(...gates.map((g) => Math.hypot(g.x - x, g.y - y)));
      if (d > best.d) best = { x, y, d };
    }
  }
  return { x: best.x, y: best.y };
}

/**
 * Final position for a gate dropped/moved to (x, y): snapped, kept clear of
 * other gates as before (enforceMinDistance), and always inside the visible
 * board. If pushing it away from a neighbour would move it off the board, the
 * nearest free spot on the board is used instead.
 */
export function placeGate(
  x: number,
  y: number,
  gates: Gate[],
  world: WorldSize,
  excludeId?: string
): { x: number; y: number } {
  const others = excludeId ? gates.filter((g) => g.id !== excludeId) : gates;
  if (!isUsableWorld(world)) return enforceMinDistance(x, y, others);
  const b = gateBounds(world);
  const snapped = snapToGrid(x, y);
  const wanted = clampToBounds(snapped.x, snapped.y, b);
  const pushed = enforceMinDistance(wanted.x, wanted.y, others);
  const pos = clampToBounds(pushed.x, pushed.y, b);
  if (!collides(pos.x, pos.y, others)) return pos;
  return nearestFreeSpot(others, b, wanted.x, wanted.y) ?? pos;
}

/**
 * Find a free spot for a new gate, as close to the middle of the building
 * area as possible, clear of existing gates, the bulb and the A/B/C row. Used
 * when a gate is added by tapping (phone tray, keyboard) rather than dragging.
 * When the board is full the gate goes where it overlaps least; the board
 * never grows.
 */
export function findFreeGateSpot(gates: Gate[], world: WorldSize): { x: number; y: number } {
  const b = gateBounds(world);
  const centerX = (b.minX + b.maxX) / 2;
  // Aim below the bulb when there is room, otherwise the middle of the board.
  const top = b.maxY >= BULB_ZONE_BOTTOM ? BULB_ZONE_BOTTOM : b.minY;
  const centerY = (top + b.maxY) / 2;
  const skipBulb = (x: number, y: number) => inBulbZone(x, y, world);
  return (
    nearestFreeSpot(gates, b, centerX, centerY, skipBulb) ??
    nearestFreeSpot(gates, b, centerX, centerY) ??
    leastCrowdedSpot(gates, b)
  );
}

/**
 * After the board changes size (rotation, window resize) move gates that are
 * now off the board, in the A/B/C row or on top of the output bulb back onto
 * free spots (nearest first; if the board is full, where they overlap least).
 * Gates that are still fine stay exactly where they are, so small size changes
 * (a phone's address bar showing/hiding) don't shuffle the circuit. Returns
 * null when nothing needs to move.
 */
export function fitGatesToWorld(gates: Gate[], world: WorldSize): Gate[] | null {
  if (!isUsableWorld(world) || gates.length === 0) return null;
  const b = gateBounds(world);
  const fine = (g: Gate) =>
    g.x >= b.minX && g.x <= b.maxX && g.y >= b.minY && g.y <= b.maxY && !inBulbZone(g.x, g.y, world);
  const placed: Gate[] = gates.filter(fine);
  if (placed.length === gates.length) return null;

  const skipBulb = (x: number, y: number) => inBulbZone(x, y, world);
  const spotFor = (others: Gate[], g: Gate) => {
    const c = clampToBounds(g.x, g.y, b);
    return nearestFreeSpot(others, b, c.x, c.y, skipBulb) ?? nearestFreeSpot(others, b, c.x, c.y);
  };

  // Move only the gates that need it...
  let crowded = false;
  const moved = new Map<string, { x: number; y: number }>();
  for (const g of gates) {
    if (fine(g)) continue;
    let pos = spotFor(placed, g);
    if (!pos) {
      crowded = true;
      pos = leastCrowdedSpot(placed, b);
    }
    moved.set(g.id, pos);
    placed.push({ ...g, ...pos });
  }

  // ...unless that leaves gates on top of each other: then lay the whole
  // circuit out again, top to bottom, each gate as close as possible to where
  // it was, if that fits every gate without overlaps.
  if (crowded) {
    const repacked = new Map<string, { x: number; y: number }>();
    const laid: Gate[] = [];
    const order = [...gates].sort((p, q) => p.y - q.y || p.x - q.x);
    if (
      order.every((g) => {
        const pos = spotFor(laid, g);
        if (pos) {
          repacked.set(g.id, pos);
          laid.push({ ...g, ...pos });
        }
        return !!pos;
      })
    ) {
      return gates.map((g) => ({ ...g, ...repacked.get(g.id)! }));
    }
  }

  return gates.map((g) => {
    const pos = moved.get(g.id);
    return pos ? { ...g, ...pos } : g;
  });
}
