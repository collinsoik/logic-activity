'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { GateType } from '@/lib/types';
import { GATE_DEFINITIONS } from '@/lib/gate-defs';
import { GateSymbol } from '@/components/sidebar/GateCard';
import { beginPaletteDrag, suppressNativeTouch } from '@/lib/palette-drag';

const GATE_TYPES: GateType[] = ['AND', 'OR', 'NOT', 'XOR'];

/**
 * Phone gate palette. TAP a gate to drop it into a free spot on the board, or
 * drag it (finger or mouse) onto the canvas like the desktop palette.
 */
export default function GateTray() {
  const addGateAtFreeSpot = useStore((s) => s.addGateAtFreeSpot);
  const selectGate = useStore((s) => s.selectGate);
  const setDraggedGateType = useStore((s) => s.setDraggedGateType);
  const [announcement, setAnnouncement] = useState('');

  const addGate = (type: GateType) => {
    const { gates } = useStore.getState();
    const id = addGateAtFreeSpot(type);
    // Highlight the new gate so it is easy to spot.
    selectGate(id);
    setAnnouncement(`${type} gate added. ${gates.length + 1} on the board.`);
  };

  return (
    <div
      role="group"
      aria-label="Add a gate"
      // Portrait: a row under the board. Landscape: a left rail. Short
      // landscape: a 2 x 2 grid so all four gates fit down to ~220px tall.
      className="flex h-full gap-1.5 border-t border-white/10 bg-surface px-2 pb-2 pt-1.5 landscape-compact:h-auto landscape-compact:min-h-full landscape-compact:flex-col landscape-compact:justify-center landscape-compact:border-r landscape-compact:border-t-0 landscape-compact:py-2 landscape-short:grid landscape-short:grid-cols-2 landscape-short:content-center landscape-short:gap-1 landscape-short:py-1.5"
    >
      {GATE_TYPES.map((type) => (
        <button
          key={type}
          ref={suppressNativeTouch}
          type="button"
          // Tap adds the gate at a free spot; dragging (finger or mouse) drops
          // it where released, using the same pointer drag as the desktop palette.
          onPointerDown={(e) =>
            beginPaletteDrag(e.nativeEvent, {
              type,
              source: e.currentTarget,
              onTap: () => addGate(type),
              onDragChange: (dragging) => setDraggedGateType(dragging ? type : null),
            })
          }
          onDragStart={(e) => e.preventDefault()}
          // Pointer taps are handled by onTap above; only keyboard activation
          // (Enter/Space, which reports detail 0) comes through here.
          onClick={(e) => {
            if (e.detail === 0) addGate(type);
          }}
          aria-label={`Add ${type} gate`}
          title={GATE_DEFINITIONS[type].description}
          className="flex touch-none select-none [-webkit-touch-callout:none] min-h-12 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg border border-white/10 bg-surface-light/70 px-1 text-sm font-bold text-foreground hover:border-blue-400/50 hover:bg-surface-light active:bg-white/15 focus-visible:outline-2 focus-visible:outline-blue-300 landscape-compact:min-h-14 landscape-compact:w-16 landscape-compact:flex-none landscape-compact:flex-col landscape-compact:gap-0 landscape-short:min-h-12 landscape-short:w-[3.25rem] landscape-short:text-xs"
        >
          <span aria-hidden="true" className="[&_svg]:size-7 landscape-compact:[&_svg]:size-6 landscape-short:[&_svg]:size-5">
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
