'use client';

import { useRef } from 'react';
import { useStore } from '@/store';
import { useModalDialog } from '@/hooks/useModalDialog';

export default function VersusOverlay() {
  const startGuessPhase = useStore((s) => s.startGuessPhase);
  const dialogRef = useRef<HTMLDivElement>(null);
  // No Escape: the hand-off must not be skipped by accident; focus stays inside.
  useModalDialog(dialogRef);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="versus-handoff-title"
      className="absolute inset-0 z-50 flex overflow-y-auto bg-black/80 backdrop-blur-sm compact:fixed compact:bg-black/90 compact:px-[max(0.75rem,env(safe-area-inset-left))] compact:py-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <div className="bg-surface border border-white/10 rounded-2xl p-8 max-w-sm w-full m-auto shadow-2xl text-center compact:p-5">
        <div className="text-5xl mb-4 compact:text-4xl compact:mb-2" aria-hidden="true">&#127919;</div>
        <h2 id="versus-handoff-title" className="text-xl font-bold mb-2">Challenge Created!</h2>
        <p className="text-sm text-foreground/50 mb-6 compact:text-foreground/80 compact:mb-4">
          Pass the device to the guesser. They will see the truth table and need
          to build a circuit that matches the expected outputs.
        </p>
        <button
          type="button"
          data-autofocus
          onClick={startGuessPhase}
          className="w-full min-h-12 py-3 rounded-lg bg-accent hover:bg-accent/80 text-white font-bold text-sm transition-colors"
        >
          Ready - Start Guessing!
        </button>
      </div>
    </div>
  );
}
