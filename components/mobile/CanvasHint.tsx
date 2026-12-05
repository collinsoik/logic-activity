'use client';

import { useStore } from '@/store';

/** First-step hint on an empty board (phone layout only). */
export default function CanvasHint() {
  const hasGates = useStore((s) => s.gates.length > 0);
  const appMode = useStore((s) => s.appMode);
  const versusPhase = useStore((s) => s.versusPhase);

  if (hasGates || (appMode === 'versus' && versusPhase === 'idle')) return null;

  const isGuess = appMode === 'versus' && versusPhase === 'guess';

  return (
    <div className="pointer-events-none absolute inset-x-3 top-1/2 z-10 hidden -translate-y-1/2 justify-center compact:flex">
      <p className="max-w-xs rounded-xl border border-white/10 bg-surface/90 px-4 py-3 text-center text-sm leading-snug text-foreground shadow-lg">
        {isGuess && (
          <>
            Your turn: open <b>Goal</b> (top right) to see the truth table to match.{' '}
          </>
        )}
        <span className="landscape-compact:hidden">Tap a gate below to add it.</span>
        <span className="hidden landscape-compact:inline">Tap a gate on the left to add it.</span>{' '}
        Then drag from dot to dot to connect wires and light the bulb.
      </p>
    </div>
  );
}
