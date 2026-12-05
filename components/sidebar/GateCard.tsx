'use client';

import { useState } from 'react';
import { GateType } from '@/lib/types';
import { GATE_DEFINITIONS } from '@/lib/gate-defs';
import { beginPaletteDrag, suppressNativeTouch } from '@/lib/palette-drag';
import { useStore } from '@/store';

interface GateCardProps {
  type: GateType;
}

// Gate symbols oriented upward: inputs at bottom, output at top
export function GateSymbol({ type }: { type: GateType }) {
  const w = 50;
  const h = 50;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {type === 'AND' && (
        <>
          {/* Flat bottom, curved top */}
          <path
            d={`M 5 45 L 5 25 A 20 20 0 0 1 45 25 L 45 45 Z`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={2}
          />
          {/* Input lines at bottom */}
          <line x1={17} y1={45} x2={17} y2={50} stroke="#64748b" strokeWidth={2} />
          <line x1={33} y1={45} x2={33} y2={50} stroke="#64748b" strokeWidth={2} />
          {/* Output line at top */}
          <line x1={25} y1={5} x2={25} y2={0} stroke="#64748b" strokeWidth={2} />
        </>
      )}
      {type === 'OR' && (
        <>
          {/* Curved body pointing up */}
          <path
            d={`M 5 45 Q 5 25 25 5 Q 45 25 45 45 Q 25 38 5 45 Z`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={2}
          />
          <line x1={17} y1={43} x2={17} y2={50} stroke="#64748b" strokeWidth={2} />
          <line x1={33} y1={43} x2={33} y2={50} stroke="#64748b" strokeWidth={2} />
          <line x1={25} y1={5} x2={25} y2={0} stroke="#64748b" strokeWidth={2} />
        </>
      )}
      {type === 'NOT' && (
        <>
          {/* Triangle pointing up */}
          <path
            d={`M 5 45 L 25 15 L 45 45 Z`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={2}
          />
          {/* Bubble at top */}
          <circle cx={25} cy={10} r={4} fill="none" stroke="#94a3b8" strokeWidth={2} />
          <line x1={25} y1={45} x2={25} y2={50} stroke="#64748b" strokeWidth={2} />
          <line x1={25} y1={6} x2={25} y2={0} stroke="#64748b" strokeWidth={2} />
        </>
      )}
      {type === 'XOR' && (
        <>
          {/* Main body */}
          <path
            d={`M 5 45 Q 5 25 25 5 Q 45 25 45 45 Q 25 38 5 45 Z`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={2}
          />
          {/* Extra curve at bottom */}
          <path
            d={`M 5 49 Q 25 42 45 49`}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={2}
          />
          <line x1={17} y1={47} x2={17} y2={50} stroke="#64748b" strokeWidth={2} />
          <line x1={33} y1={47} x2={33} y2={50} stroke="#64748b" strokeWidth={2} />
          <line x1={25} y1={5} x2={25} y2={0} stroke="#64748b" strokeWidth={2} />
        </>
      )}
    </svg>
  );
}

export default function GateCard({ type }: GateCardProps) {
  const def = GATE_DEFINITIONS[type];
  const pendingGateType = useStore((s) => s.pendingGateType);
  const setPendingGateType = useStore((s) => s.setPendingGateType);
  const setDraggedGateType = useStore((s) => s.setDraggedGateType);
  const [lifted, setLifted] = useState(false);
  const isPending = pendingGateType === type;

  const togglePending = () => {
    const current = useStore.getState().pendingGateType;
    setPendingGateType(current === type ? null : type);
  };

  // Keyboard / assistive tech: toggle, then move focus to the board's
  // "Place in the middle" button so the gate can be placed without a pointer.
  const activateFromKeyboard = () => {
    togglePending();
    if (useStore.getState().pendingGateType === type) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[data-place-pending]')?.focus()
      );
    }
  };

  // Pointer Events drag (mouse, finger or pen) instead of HTML5 drag-and-drop,
  // which iOS Safari never starts from touch. A tap/click without dragging
  // selects the gate for tap-to-place: the next tap on the canvas places it.
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    beginPaletteDrag(e.nativeEvent, {
      type,
      source: e.currentTarget,
      onTap: togglePending,
      onDragChange: (dragging) => {
        setLifted(dragging);
        setDraggedGateType(dragging ? type : null);
        if (dragging) setPendingGateType(null);
      },
    });
  };

  return (
    <div
      ref={suppressNativeTouch}
      role="button"
      tabIndex={0}
      aria-pressed={isPending}
      aria-label={`${def.label} gate: drag onto the board, or select it and then choose a spot on the board`}
      data-gate-type={type}
      onPointerDown={handlePointerDown}
      // Pointer taps are handled by onTap above; only keyboard / assistive
      // tech activation (which reports detail 0) comes through here.
      onClick={(e) => {
        if (e.detail === 0) activateFromKeyboard();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.repeat) {
          e.preventDefault();
          activateFromKeyboard();
        } else if (e.key === ' ') {
          e.preventDefault(); // no page scroll; activates on keyup like a button
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ') {
          e.preventDefault();
          activateFromKeyboard();
        }
      }}
      onDragStart={(e) => e.preventDefault()}
      className={`flex flex-col items-center gap-1 p-3 rounded-lg border cursor-grab focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 active:cursor-grabbing transition-all touch-none select-none [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent] ${
        isPending
          ? 'border-accent bg-accent/15 ring-2 ring-accent/60'
          : 'bg-surface-light/50 border-white/5 hover:border-accent/30 hover:bg-surface-light'
      } ${lifted ? 'opacity-40 scale-95' : ''}`}
    >
      <GateSymbol type={type} />
      <span className="text-xs font-bold text-foreground/80">{def.label}</span>
      <span className="text-[10px] text-foreground/40 text-center leading-tight">
        {def.inputCount}in / {def.outputCount}out
      </span>
    </div>
  );
}
