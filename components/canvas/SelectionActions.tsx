'use client';

import type Konva from 'konva';
import { useStore } from '@/store';
import { GATE_WIDTH } from '@/config/constants';
import { collectPorts } from '@/lib/ports';
import { stageToLocal, type Point } from '@/lib/canvas-coords';

interface SelectionActionsProps {
  stage: Konva.Stage | null;
  width: number;
  height: number;
  switchPositions: Record<string, Point>;
  outputPosition: Point;
}

const BUTTON_SIZE = 44;

/**
 * A visible delete button next to the selected gate or wire. Touchscreens have
 * no Delete key, right-click or hover, so tapping an item and then this button
 * is how students remove things (the keyboard shortcut still works too).
 */
export default function SelectionActions({
  stage,
  width,
  height,
  switchPositions,
  outputPosition,
}: SelectionActionsProps) {
  const gates = useStore((s) => s.gates);
  const wires = useStore((s) => s.wires);
  const selectedGateId = useStore((s) => s.selectedGateId);
  const selectedWireId = useStore((s) => s.selectedWireId);
  const draggingWireFrom = useStore((s) => s.draggingWireFrom);
  const draggingGateId = useStore((s) => s.draggingGateId);
  const removeGate = useStore((s) => s.removeGate);
  const removeWire = useStore((s) => s.removeWire);
  const selectGate = useStore((s) => s.selectGate);
  const selectWire = useStore((s) => s.selectWire);

  // Hidden while a wire or gate is being dragged: the button would be left
  // behind at the old position (or cover the finger).
  if (!stage || draggingWireFrom || draggingGateId) return null;

  let anchor: Point | null = null;
  let label = '';
  let onDelete: () => void = () => {};

  const gate = selectedGateId ? gates.find((g) => g.id === selectedGateId) : undefined;
  const wire = selectedWireId ? wires.find((w) => w.id === selectedWireId) : undefined;

  if (gate) {
    // Just outside the gate's top-right corner, clear of its output port.
    anchor = { x: gate.x + GATE_WIDTH + 14, y: gate.y + 4 };
    label = 'Delete gate';
    onDelete = () => {
      removeGate(gate.id);
      selectGate(null);
    };
  } else if (wire) {
    const ports = collectPorts(gates, switchPositions, outputPosition);
    const from = ports.find((p) => p.id === wire.fromPortId);
    const to = ports.find((p) => p.id === wire.toPortId);
    if (from && to) {
      // Midpoint of the wire's bezier (see computeWirePath), nudged to the side.
      const offset = Math.max(50, Math.abs(to.y - from.y) * 0.5);
      const mid = {
        x: (from.x + to.x) / 2,
        y: (from.y + 3 * (from.y - offset) + 3 * (to.y + offset) + to.y) / 8,
      };
      anchor = { x: mid.x + 30, y: mid.y };
      label = 'Delete wire';
      onDelete = () => {
        removeWire(wire.id);
        selectWire(null);
      };
    }
  }

  if (!anchor) return null;

  const local = stageToLocal(stage, anchor);
  const half = BUTTON_SIZE / 2;
  const left = Math.min(Math.max(local.x - half, 4), width - BUTTON_SIZE - 4);
  const top = Math.min(Math.max(local.y - half, 4), height - BUTTON_SIZE - 4);

  return (
    <button
      type="button"
      data-canvas-ui
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onDelete();
      }}
      className="absolute z-20 flex items-center justify-center rounded-full border-2 border-white/80 bg-danger text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
      style={{ left, top, width: BUTTON_SIZE, height: BUTTON_SIZE }}
    >
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="M19 6l-1 14H6L5 6" />
        <path d="M10 11v6M14 11v6" />
      </svg>
    </button>
  );
}
