'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { GateType } from '@/lib/types';
import { GATE_DEFINITIONS } from '@/lib/gate-defs';
import { GateSymbol } from '@/components/sidebar/GateCard';

const GATE_TYPES: GateType[] = ['AND', 'OR', 'NOT', 'XOR'];

/**
 * Phone gate palette. TAP a gate to drop it into a free spot on the board
 * (the reliable path on touch screens); with a mouse it can also be dragged
 * onto the canvas like the desktop palette.
 */
export default function GateTray() {
  const addGateAtFreeSpot = useStore((s) => s.addGateAtFreeSpot);
  const selectGate = useStore((s) => s.selectGate);
  const [announcement, setAnnouncement] = useState('');

  const addGate = (type: GateType) => {
    const { canvasWorld, gates } = useStore.getState();
    const id = addGateAtFreeSpot(type, canvasWorld);
    // Highlight the new gate so it is easy to spot.
    selectGate(id);
    setAnnouncement(`${type} gate added. ${gates.length + 1} on the board.`);
  };

  return (
    <div
      role="group"
      aria-label="Add a gate"
      className="flex h-full gap-1.5 border-t border-white/10 bg-surface px-2 pb-2 pt-1.5 landscape-compact:flex-col landscape-compact:justify-center landscape-compact:border-r landscape-compact:border-t-0 landscape-compact:py-2"
    >
      {GATE_TYPES.map((type) => (
        <button
          key={type}
          type="button"
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('gateType', type);
            e.dataTransfer.effectAllowed = 'copy';
          }}
          onClick={() => addGate(type)}
          aria-label={`Add ${type} gate`}
          title={GATE_DEFINITIONS[type].description}
          className="flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-surface-light/70 px-1 text-sm font-bold text-foreground hover:border-blue-400/50 hover:bg-surface-light active:bg-white/15 focus-visible:outline-2 focus-visible:outline-blue-300 landscape-compact:min-h-14 landscape-compact:w-16 landscape-compact:flex-none landscape-compact:flex-col landscape-compact:gap-0"
        >
          <span aria-hidden="true" className="[&_svg]:size-7 landscape-compact:[&_svg]:size-6">
            <GateSymbol type={type} />
          </span>
          <span>{type}</span>
        </button>
      ))}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
