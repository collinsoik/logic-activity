'use client';

import { useEffect, useRef } from 'react';
import { useStore } from '@/store';
import { LEVELS } from '@/lib/levels';
import { useActiveInputs } from '@/hooks/useActiveInputs';
import { useLevelActions } from '@/hooks/useLevelActions';
import TruthTable from '@/components/truthtable/TruthTable';
import { GOAL_SHEET_ID } from './GoalButton';
import { ChevronRightIcon, CloseIcon } from './icons';

const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

function SheetFooter({ onClose }: { onClose: () => void }) {
  const appMode = useStore((s) => s.appMode);
  const versusPhase = useStore((s) => s.versusPhase);
  const currentLevelId = useStore((s) => s.currentLevelId);
  const results = useStore((s) => s.results);
  const isRunning = useStore((s) => s.isRunning);
  const currentRunRow = useStore((s) => s.currentRunRow);
  const stopwatchElapsed = useStore((s) => s.stopwatchElapsed);
  const { handleLevelChange } = useLevelActions();
  const inputs = useActiveInputs();
  const rowCount = Math.pow(2, inputs.length);

  const finished = !isRunning && results.length === rowCount;
  const allCorrect =
    finished && results.every((r) => r.actual !== null && r.actual === r.expected);

  const secondary =
    'inline-flex min-h-11 items-center justify-center rounded-lg bg-surface-light px-4 text-base font-semibold text-foreground hover:bg-white/10';
  const primary =
    'inline-flex min-h-11 items-center justify-center gap-1 rounded-lg bg-blue-600 px-4 text-base font-bold text-white hover:bg-blue-500';

  let message: React.ReactNode;
  let actions: React.ReactNode = (
    <button type="button" onClick={onClose} className={secondary}>
      Back to circuit
    </button>
  );

  if (isRunning) {
    message = `Testing row ${(currentRunRow ?? 0) + 1} of ${rowCount}…`;
  } else if (appMode === 'versus' && versusPhase === 'build') {
    message = 'This is what your circuit does right now. Tap Done when it is ready.';
  } else if (allCorrect && appMode === 'levels') {
    const hasNext = currentLevelId < LEVELS.length;
    message = hasNext ? '✓ Level complete! Every row matches.' : '✓ You finished the last level!';
    if (hasNext) {
      actions = (
        <>
          <button type="button" onClick={onClose} className={secondary}>
            Stay
          </button>
          <button
            type="button"
            data-autofocus
            onClick={() => {
              handleLevelChange(currentLevelId + 1);
              onClose();
            }}
            className={primary}
          >
            Next level <ChevronRightIcon />
          </button>
        </>
      );
    }
  } else if (appMode === 'versus' && stopwatchElapsed !== null) {
    message = `✓ Solved in ${(stopwatchElapsed / 1000).toFixed(1)} s!`;
  } else if (finished) {
    message = "✗ Not quite: some rows don't match. Fix your circuit and Run again.";
  } else {
    message = 'Build a circuit so the light matches the Goal column in every row, then tap Run.';
  }

  return (
    <div className="flex flex-col gap-2 border-t border-white/10 px-4 pt-3 landscape-compact:gap-1.5 landscape-compact:pt-2">
      <p
        className={`text-sm font-medium ${
          allCorrect || (appMode === 'versus' && stopwatchElapsed !== null)
            ? 'text-green-300'
            : finished && !(appMode === 'versus' && versusPhase === 'build')
              ? 'text-red-300'
              : 'text-foreground'
        }`}
        aria-live="polite"
      >
        {message}
      </p>
      <div className="flex justify-end gap-2">{actions}</div>
    </div>
  );
}

/**
 * Phone goal sheet: the truth table as a bottom sheet (portrait) or a right
 * side sheet (landscape). Modal dialog: focus is trapped inside, Escape or a
 * tap on the dimmed area closes it, and focus returns to what opened it.
 */
export default function GoalSheet() {
  const open = useStore((s) => s.goalSheetOpen);
  const setOpen = useStore((s) => s.setGoalSheetOpen);
  const appMode = useStore((s) => s.appMode);
  const versusPhase = useStore((s) => s.versusPhase);
  const currentLevelId = useStore((s) => s.currentLevelId);
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const target =
      dialog?.querySelector<HTMLElement>('[data-autofocus]') ??
      dialog?.querySelector<HTMLElement>(FOCUSABLE);
    target?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const back = returnFocusRef.current;
      if (back && document.contains(back)) back.focus();
    };
  }, [open, setOpen]);

  if (!open) return null;

  const close = () => setOpen(false);
  const isBuild = appMode === 'versus' && versusPhase === 'build';
  const title = isBuild
    ? 'Your circuit'
    : appMode === 'versus'
      ? 'Challenge goal'
      : `Level ${currentLevelId} goal`;

  // Keep Tab inside the dialog.
  const trapTab = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const items = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)
    );
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="hidden compact:block">
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={close}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        id={GOAL_SHEET_ID}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${GOAL_SHEET_ID}-title`}
        onKeyDown={trapTab}
        className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-white/15 bg-surface pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl landscape-compact:inset-x-auto landscape-compact:right-0 landscape-compact:top-0 landscape-compact:max-h-none landscape-compact:w-[min(22rem,60vw)] landscape-compact:rounded-none landscape-compact:rounded-l-2xl landscape-compact:border-l landscape-compact:border-t-0 landscape-compact:pb-[max(0.5rem,env(safe-area-inset-bottom))] landscape-compact:pr-[env(safe-area-inset-right)] landscape-compact:pt-[env(safe-area-inset-top)]"
      >
        <div className="flex items-center gap-2 py-1 pl-4 pr-1 landscape-compact:py-0">
          <h2 id={`${GOAL_SHEET_ID}-title`} className="flex-1 text-lg font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="inline-flex size-11 items-center justify-center rounded-lg text-foreground hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blue-300"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <TruthTable variant="sheet" />
        </div>
        <SheetFooter onClose={close} />
      </div>
    </div>
  );
}
