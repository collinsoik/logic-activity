'use client';

import { useStore } from '@/store';
import { TableIcon } from './icons';

export const GOAL_SHEET_ID = 'goal-sheet';

/** Opens the goal / truth-table sheet. Shows a ✓ / ✗ badge after a run. */
export default function GoalButton({ label = 'Goal' }: { label?: string }) {
  const open = useStore((s) => s.goalSheetOpen);
  const setOpen = useStore((s) => s.setGoalSheetOpen);
  const results = useStore((s) => s.results);
  const isRunning = useStore((s) => s.isRunning);
  const appMode = useStore((s) => s.appMode);
  const versusPhase = useStore((s) => s.versusPhase);

  const showsResult =
    !isRunning &&
    results.length > 0 &&
    !(appMode === 'versus' && versusPhase === 'build');
  const allCorrect =
    showsResult && results.every((r) => r.actual !== null && r.actual === r.expected);

  return (
    <button
      type="button"
      onClick={() => setOpen(!open)}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={GOAL_SHEET_ID}
      aria-label={
        showsResult
          ? `${label} truth table, last run ${allCorrect ? 'all correct' : 'has mistakes'}`
          : `${label} truth table`
      }
      className="relative inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-surface-light px-2.5 text-sm font-semibold text-foreground hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-blue-300"
    >
      <TableIcon />
      <span>{label}</span>
      {showsResult && (
        <span
          aria-hidden="true"
          className={`absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full text-[11px] font-bold text-white ${
            allCorrect ? 'bg-green-700' : 'bg-red-700'
          }`}
        >
          {allCorrect ? '✓' : '✗'}
        </span>
      )}
    </button>
  );
}
