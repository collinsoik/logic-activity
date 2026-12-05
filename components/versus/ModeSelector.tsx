'use client';

import { useRef } from 'react';
import { useStore } from '@/store';
import { useModalDialog } from '@/hooks/useModalDialog';

const INPUT_OPTIONS = [
  { count: 1 as const, label: 'A', description: '1 Input (2 rows)' },
  { count: 2 as const, label: 'A, B', description: '2 Inputs (4 rows)' },
  { count: 3 as const, label: 'A, B, C', description: '3 Inputs (8 rows)' },
];

export default function ModeSelector() {
  const versusInputCount = useStore((s) => s.versusInputCount);
  const setVersusInputCount = useStore((s) => s.setVersusInputCount);
  const startBuildPhase = useStore((s) => s.startBuildPhase);
  const exitVersusMode = useStore((s) => s.exitVersusMode);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Escape = "Back to Levels", the dialog's own way out.
  useModalDialog(dialogRef, { onEscape: exitVersusMode });

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="versus-setup-title"
      className="absolute inset-0 z-50 flex overflow-y-auto bg-black/70 backdrop-blur-sm compact:fixed compact:bg-black/85 compact:px-[max(0.75rem,env(safe-area-inset-left))] compact:py-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <div className="bg-surface border border-white/10 rounded-2xl p-8 max-w-md w-full m-auto shadow-2xl compact:p-5 landscape-compact:max-w-lg landscape-compact:py-4">
        <h2 id="versus-setup-title" className="text-2xl font-bold text-center mb-2 compact:text-xl compact:mb-1">Versus Mode</h2>
        <p className="text-sm text-foreground/50 text-center mb-6 compact:text-foreground/80 compact:mb-4">
          Build a circuit for others to solve!
        </p>

        <div className="mb-6 compact:mb-4">
          <p className="text-xs font-bold text-foreground/50 uppercase tracking-wider mb-3 compact:text-foreground/80 compact:mb-2">
            Choose inputs
          </p>
          <div className="flex gap-3 compact:flex-col compact:gap-2 landscape-compact:flex-row" role="group" aria-label="Number of inputs">
            {INPUT_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.count}
                onClick={() => setVersusInputCount(opt.count)}
                aria-pressed={versusInputCount === opt.count}
                className={`flex-1 min-w-0 p-3 rounded-lg border-2 transition-all compact:flex compact:min-h-12 compact:items-center compact:justify-between compact:gap-3 compact:px-4 compact:py-2 landscape-compact:block landscape-compact:px-2 ${
                  versusInputCount === opt.count
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-white/10 hover:border-white/20 text-foreground/70'
                }`}
              >
                <div className="font-mono font-bold text-lg">{opt.label}</div>
                <div className="text-xs mt-1 opacity-70 compact:mt-0 compact:opacity-90 landscape-compact:mt-1">{opt.description}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-autofocus
            onClick={startBuildPhase}
            className="w-full min-h-12 py-3 rounded-lg bg-accent hover:bg-accent/80 text-white font-bold text-sm transition-colors"
          >
            Start Building
          </button>
          <button
            type="button"
            onClick={exitVersusMode}
            className="w-full py-2 rounded-lg bg-surface-light hover:bg-white/10 text-foreground/50 text-sm transition-colors compact:min-h-12 compact:text-foreground/90"
          >
            Back to Levels
          </button>
        </div>
      </div>
    </div>
  );
}
