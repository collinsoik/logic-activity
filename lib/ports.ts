import { Gate } from './types';
import { getPortPositions } from './gate-defs';
import { OUTPUT_PORT_ID } from '@/config/constants';
import type { Point } from './canvas-coords';

export interface PortPoint {
  id: string;
  /** Gate id, `switch-A`, or `output` — wires may not join two ports of the same owner. */
  owner: string;
  kind: 'input' | 'output';
  /** Radius of the visible port in stage units (used as the minimum hit radius). */
  visualRadius: number;
  x: number;
  y: number;
}

export function isInputPort(portId: string): boolean {
  return portId.includes('-in-');
}

export function portOwner(portId: string): string {
  if (portId.startsWith('switch-')) return portId.split('-out-')[0];
  if (portId === OUTPUT_PORT_ID) return 'output';
  return portId.split(isInputPort(portId) ? '-in-' : '-out-')[0];
}

/** Every port currently on the canvas, in stage coordinates. */
export function collectPorts(
  gates: Gate[],
  switchPositions: Record<string, Point>,
  outputPosition: Point
): PortPoint[] {
  const ports: PortPoint[] = [];
  for (const [id, pos] of Object.entries(switchPositions)) {
    ports.push({ id, owner: portOwner(id), kind: 'output', visualRadius: 15, x: pos.x, y: pos.y });
  }
  ports.push({
    id: OUTPUT_PORT_ID,
    owner: 'output',
    kind: 'input',
    visualRadius: 10,
    x: outputPosition.x,
    y: outputPosition.y,
  });
  for (const gate of gates) {
    for (const port of getPortPositions(gate.id, gate.type, gate.x, gate.y)) {
      ports.push({
        id: port.id,
        owner: gate.id,
        kind: port.type,
        visualRadius: 10,
        x: port.x,
        y: port.y,
      });
    }
  }
  return ports;
}

/** Whether a wire could be drawn between the two ports (in either drag direction). */
export function canPair(a: PortPoint, b: PortPoint): boolean {
  return a.id !== b.id && a.kind !== b.kind && a.owner !== b.owner;
}

/**
 * Nearest port to `point` whose distance is within its hit radius.
 * `radius` is the touch/mouse tolerance in stage units; a port is never harder
 * to hit than its own drawn size.
 */
export function findNearestPort(
  ports: PortPoint[],
  point: Point,
  radius: number,
  accept: (port: PortPoint) => boolean = () => true
): PortPoint | null {
  let best: PortPoint | null = null;
  let bestDist = Infinity;
  for (const port of ports) {
    if (!accept(port)) continue;
    const dist = Math.hypot(port.x - point.x, port.y - point.y);
    if (dist <= Math.max(radius, port.visualRadius) && dist < bestDist) {
      best = port;
      bestDist = dist;
    }
  }
  return best;
}
