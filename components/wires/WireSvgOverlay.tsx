'use client';

import { useStore } from '@/store';
import { COLORS, GATE_HEIGHT, GATE_WIDTH } from '@/config/constants';
import { computeWirePath } from '@/lib/wire-routing';
import { getPortPositions } from '@/lib/gate-defs';
import { Gate } from '@/lib/types';
import { useId, useMemo } from 'react';

interface WireSvgOverlayProps {
  width: number;
  height: number;
  portValues: Map<string, boolean>;
  switchPositions: Record<string, { x: number; y: number }>;
  outputPosition: { x: number; y: number };
}

function getPortPosition(
  portId: string,
  gates: Gate[],
  switchPositions: Record<string, { x: number; y: number }>,
  outputPosition: { x: number; y: number }
): { x: number; y: number } | null {
  // Check switches
  if (portId.startsWith('switch-')) {
    return switchPositions[portId] ?? null;
  }

  // Check output
  if (portId === 'output-in-0') {
    return outputPosition;
  }

  // Find in gates
  for (const gate of gates) {
    const ports = getPortPositions(gate.id, gate.type, gate.x, gate.y);
    const port = ports.find((p) => p.id === portId);
    if (port) return { x: port.x, y: port.y };
  }

  return null;
}

export default function WireSvgOverlay({
  width,
  height,
  portValues,
  switchPositions,
  outputPosition,
}: WireSvgOverlayProps) {
  const wires = useStore((s) => s.wires);
  const gates = useStore((s) => s.gates);
  const selectedWireId = useStore((s) => s.selectedWireId);
  const selectWire = useStore((s) => s.selectWire);
  const draggingWireFrom = useStore((s) => s.draggingWireFrom);
  const draggingWireTo = useStore((s) => s.draggingWireTo);
  const draggingWireTarget = useStore((s) => s.draggingWireTarget);
  const clipId = `wire-hit-clip-${useId().replace(/:/g, '')}`;

  // The wide, invisible tap area of each wire is cut out over gates, so a
  // press on a gate that a wire crosses grabs the gate (Konva canvas below)
  // instead of selecting the wire. Wires stay selectable everywhere else.
  const hitClipPath = useMemo(() => {
    const holes = gates
      .map((g) => `M${g.x} ${g.y}h${GATE_WIDTH}v${GATE_HEIGHT}h${-GATE_WIDTH}Z`)
      .join('');
    return `M-10000 -10000H20000V20000H-10000Z${holes}`;
  }, [gates]);

  // Render completed wires
  const wireElements = useMemo(() => {
    return wires.map((wire) => {
      const from = getPortPosition(wire.fromPortId, gates, switchPositions, outputPosition);
      const to = getPortPosition(wire.toPortId, gates, switchPositions, outputPosition);

      if (!from || !to) return null;

      const path = computeWirePath(from.x, from.y, to.x, to.y);
      const signal = portValues.get(wire.fromPortId);
      const isSelected = selectedWireId === wire.id;

      // Dragging from a wire's end (it sits on a port) is handled by the
      // canvas' port hit test, which runs before this element sees the press.
      return (
        <g
          key={wire.id}
          className="wire-group"
          onClick={(e) => {
            e.stopPropagation();
            selectWire(wire.id);
          }}
        >
          {/* Invisible, wider stroke so a fingertip can tap a thin wire. */}
          <path d={path} className="wire-hit" fill="none" stroke="transparent" clipPath={`url(#${clipId})`} />
          <path
            d={path}
            fill="none"
            stroke={
              isSelected
                ? COLORS.selectedStroke
                : signal
                  ? COLORS.wireOn
                  : COLORS.wireOff
            }
            strokeWidth={signal ? 3 : 2}
            className="wire-path"
            strokeLinecap="round"
          />
        </g>
      );
    });
  }, [wires, gates, switchPositions, outputPosition, portValues, selectedWireId, selectWire, clipId]);

  // Render drag wire
  let dragWireElement = null;
  if (draggingWireFrom && draggingWireTo) {
    const from = getPortPosition(
      draggingWireFrom,
      gates,
      switchPositions,
      outputPosition
    );
    if (from) {
      const path = computeWirePath(
        from.x,
        from.y,
        draggingWireTo.x,
        draggingWireTo.y
      );
      const target = draggingWireTarget
        ? getPortPosition(draggingWireTarget, gates, switchPositions, outputPosition)
        : null;
      dragWireElement = (
        <>
          {/* Touch feedback (fingers have no hover): ring the port the wire
              starts from and the port it will connect to if released now. */}
          <circle cx={from.x} cy={from.y} r={13} fill="none" stroke={COLORS.wireDrag} strokeWidth={2} opacity={0.7} />
          {target && (
            <circle
              data-wire-snap-target={draggingWireTarget}
              cx={target.x}
              cy={target.y}
              r={16}
              fill={COLORS.portHoverValid}
              fillOpacity={0.2}
              stroke={COLORS.portHoverValid}
              strokeWidth={3}
            />
          )}
          <path
            d={path}
            fill="none"
            stroke={target ? COLORS.portHoverValid : COLORS.wireDrag}
            strokeWidth={target ? 3 : 2}
            strokeDasharray="6 3"
            opacity={0.8}
            strokeLinecap="round"
          />
        </>
      );
    }
  }

  return (
    <svg
      width={width}
      height={height}
      className="absolute top-0 left-0"
      style={{ pointerEvents: 'none' }}
    >
      <defs>
        <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
          <path d={hitClipPath} clipRule="evenodd" />
        </clipPath>
      </defs>
      <g style={{ pointerEvents: draggingWireFrom ? 'none' : 'auto' }}>{wireElements}</g>
      {dragWireElement}
    </svg>
  );
}
