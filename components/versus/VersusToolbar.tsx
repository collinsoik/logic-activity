'use client';

import { useStore } from '@/store';
import { useVersusActions } from '@/hooks/useVersusActions';
import Stopwatch from './Stopwatch';

export default function VersusToolbar() {
  const versusPhase = useStore((s) => s.versusPhase);
  const versusInputCount = useStore((s) => s.versusInputCount);
  const isRunning = useStore((s) => s.isRunning);
  const stopwatchElapsed = useStore((s) => s.stopwatchElapsed);

  const resetVersus = useStore((s) => s.resetVersus);
  const exitVersusMode = useStore((s) => s.exitVersusMode);

  const { handleDone, handleClear, handleRun, error } = useVersusActions();

  if (versusPhase === 'build') {
    return (
      <div className="flex items-center justify-between px-4 h-full bg-surface border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={resetVersus}
            className="px-3 py-1 rounded bg-surface-light hover:bg-white/10 text-sm text-foreground/70"
          >
            &larr; Back
          </button>
          <span className="text-sm font-bold text-accent">Build Phase</span>
          <span className="px-2 py-0.5 rounded bg-accent/20 text-accent text-xs font-mono">
            {versusInputCount === 1 ? 'A' : versusInputCount === 2 ? 'A, B' : 'A, B, C'}
          </span>
        </div>

        <div className="text-sm font-bold text-foreground/50 absolute left-1/2 -translate-x-1/2">
          Versus Mode
        </div>

        <div className="flex items-center gap-2">
          {error && (
            <span role="alert" className="text-xs text-danger mr-2">{error}</span>
          )}
          <button
            type="button"
            onClick={handleClear}
            className="px-3 py-1 rounded bg-surface-light hover:bg-white/10 text-sm"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={handleDone}
            className="px-4 py-1 rounded bg-accent hover:bg-accent/80 text-white text-sm font-medium"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  if (versusPhase === 'guess') {
    const isSolved = stopwatchElapsed !== null;

    return (
      <div className="flex items-center justify-between px-4 h-full bg-surface border-b border-white/10">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-accent">Guess Phase</span>
          <Stopwatch />
        </div>

        <div className="text-sm font-bold text-foreground/50 absolute left-1/2 -translate-x-1/2">
          Versus Mode
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetVersus}
            className="px-3 py-1 rounded bg-surface-light hover:bg-white/10 text-sm"
          >
            New Challenge
          </button>
          <button
            type="button"
            onClick={exitVersusMode}
            className="px-3 py-1 rounded bg-surface-light hover:bg-white/10 text-sm text-foreground/70"
          >
            Levels
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={isRunning || isSolved}
            className="px-4 py-1 rounded bg-accent hover:bg-accent/80 disabled:opacity-50 text-white text-sm font-medium"
          >
            {isRunning ? 'Running...' : isSolved ? 'Solved!' : 'Run'}
          </button>
        </div>
      </div>
    );
  }

  return null;
}
