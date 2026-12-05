'use client';

import { useMemo } from 'react';
import { useStore } from '@/store';
import { InputLabel } from '@/lib/types';
import { useActiveInputs } from '@/hooks/useActiveInputs';
import { useLevelActions } from '@/hooks/useLevelActions';
import { useVersusActions } from '@/hooks/useVersusActions';
import { evaluateCircuit } from '@/lib/circuit-eval';
import Led from '@/components/shared/Led';
import { CheckIcon, PlayIcon } from './icons';

/** Big, labelled A/B/C toggle (the desktop toggles are too small to tap). */
function SwitchButton({ label }: { label: InputLabel }) {
  const value = useStore((s) => s.switchValues[label]);
  const toggleSwitch = useStore((s) => s.toggleSwitch);
  const isRunning = useStore((s) => s.isRunning);

  return (
    <button
      type="button"
      onClick={() => toggleSwitch(label)}
      disabled={isRunning}
      aria-pressed={value}
      aria-label={`Switch ${label}`}
      className={`flex min-h-[52px] w-12 flex-col items-center justify-center gap-1 rounded-lg border-2 font-mono text-sm font-bold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 landscape-compact:min-h-11 landscape-compact:w-[4.25rem] landscape-compact:flex-row landscape-compact:gap-1.5 landscape-short:w-[3.25rem] landscape-short:gap-1 ${
        value
          ? 'border-success bg-success/15 text-green-300'
          : 'border-danger bg-danger/15 text-red-300'
      }`}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`relative h-4 w-7 rounded-full transition-colors ${value ? 'bg-success' : 'bg-danger'}`}
      >
        <span
          className={`absolute top-0.5 size-3 rounded-full bg-white shadow transition-all ${
            value ? 'left-3.5' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  );
}

function OutputIndicator() {
  const gates = useStore((s) => s.gates);
  const wires = useStore((s) => s.wires);
  const switchValues = useStore((s) => s.switchValues);
  const { output } = useMemo(
    () => evaluateCircuit({ gates, wires, switchValues }),
    [gates, wires, switchValues]
  );
  const text = output === null ? 'not connected' : output ? '1, light on' : '0, light off';

  return (
    <div className="flex w-10 shrink-0 flex-col items-center gap-1" role="status" aria-label={`Output ${text}`}>
      <span className="font-mono text-[11px] font-bold text-foreground/80" aria-hidden="true">
        Out
      </span>
      <Led on={output} size={16} />
    </div>
  );
}

// In the landscape rail the button is narrow, so its icon sits above the label;
// in the two-column short rail it shares a row with the output light.
const primaryBtn =
  'inline-flex min-h-12 min-w-[5.5rem] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-base font-bold text-white shadow hover:bg-blue-500 active:bg-blue-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 [&_svg]:shrink-0 landscape-compact:min-w-0 landscape-compact:w-[4.25rem] landscape-compact:flex-col landscape-compact:gap-0.5 landscape-compact:px-1 landscape-compact:text-sm landscape-short:min-h-11 landscape-short:w-auto landscape-short:flex-1 landscape-short:flex-row landscape-short:gap-1';

function LevelRunButton() {
  const isRunning = useStore((s) => s.isRunning);
  const setGoalSheetOpen = useStore((s) => s.setGoalSheetOpen);
  const { handleRun } = useLevelActions();

  return (
    <button
      type="button"
      onClick={() => {
        // Show the truth table while the test runs so students see each row.
        setGoalSheetOpen(true);
        void handleRun();
      }}
      disabled={isRunning}
      className={primaryBtn}
    >
      {!isRunning && <PlayIcon />}
      {isRunning ? 'Testing…' : 'Run'}
    </button>
  );
}

function VersusPrimaryButton() {
  const versusPhase = useStore((s) => s.versusPhase);
  const isRunning = useStore((s) => s.isRunning);
  const stopwatchElapsed = useStore((s) => s.stopwatchElapsed);
  const setGoalSheetOpen = useStore((s) => s.setGoalSheetOpen);
  const { handleDone, handleRun } = useVersusActions();

  if (versusPhase === 'build') {
    return (
      <button
        type="button"
        onClick={() => {
          if (handleDone()) setGoalSheetOpen(false);
        }}
        className={primaryBtn}
      >
        <CheckIcon />
        Done
      </button>
    );
  }

  if (versusPhase === 'guess') {
    const isSolved = stopwatchElapsed !== null;
    return (
      <button
        type="button"
        onClick={() => {
          setGoalSheetOpen(true);
          void handleRun();
        }}
        disabled={isRunning || isSolved}
        className={primaryBtn}
      >
        {!isRunning && !isSolved && <PlayIcon />}
        {isRunning ? 'Testing…' : isSolved ? 'Solved!' : 'Run'}
      </button>
    );
  }

  return null;
}

/**
 * Phone control dock: input switches, output light and the main action
 * (Run / Done). A row under the canvas in portrait, a right-hand rail in
 * landscape.
 */
export default function CompactDock() {
  const appMode = useStore((s) => s.appMode);
  const inputs = useActiveInputs();

  // Portrait: one row under the board. Landscape: a right-hand rail with the
  // switches stacked and Run at the bottom. Short landscape: the switches go
  // two per row and Run shares the last row with the output light, so
  // everything fits down to ~220px tall screens.
  return (
    <div className="flex h-full items-center gap-2 border-t border-white/10 bg-surface px-2 py-1.5 landscape-compact:min-h-full landscape-compact:h-auto landscape-compact:flex-col landscape-compact:border-l landscape-compact:border-t-0 landscape-compact:py-2 landscape-short:gap-1.5 landscape-short:py-1.5">
      <div
        role="group"
        aria-label="Input switches"
        className="flex gap-1.5 landscape-compact:flex-col landscape-short:grid landscape-short:grid-cols-2 landscape-short:gap-1"
      >
        {inputs.map((label) => (
          <SwitchButton key={label} label={label} />
        ))}
      </div>
      <div className="contents landscape-short:mt-auto landscape-short:flex landscape-short:w-full landscape-short:items-center landscape-short:gap-1">
        <OutputIndicator />
        <div className="flex-1 landscape-short:hidden" />
        {appMode === 'levels' ? <LevelRunButton /> : <VersusPrimaryButton />}
      </div>
    </div>
  );
}
