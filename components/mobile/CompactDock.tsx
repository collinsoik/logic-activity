'use client';

import { useMemo } from 'react';
import { useStore } from '@/store';
import { InputLabel } from '@/lib/types';
import { useActiveInputs } from '@/hooks/useActiveInputs';
import { useLevelActions } from '@/hooks/useLevelActions';
import { useVersusActions } from '@/hooks/useVersusActions';
import { evaluateCircuit } from '@/lib/circuit-eval';
import Led from '@/components/shared/Led';
import { CheckIcon, CloseIcon, PlayIcon } from './icons';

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
      className={`flex min-h-[52px] w-12 flex-col items-center justify-center gap-1 rounded-lg border-2 font-mono text-sm font-bold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 landscape-compact:min-h-11 landscape-compact:w-[4.25rem] landscape-compact:flex-row landscape-compact:gap-1.5 ${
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
    <div className="flex w-10 flex-col items-center gap-1" role="status" aria-label={`Output ${text}`}>
      <span className="font-mono text-[11px] font-bold text-foreground/80" aria-hidden="true">
        Out
      </span>
      <Led on={output} size={16} />
    </div>
  );
}

const primaryBtn =
  'inline-flex min-h-12 min-w-[5.5rem] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-base font-bold text-white shadow hover:bg-blue-500 active:bg-blue-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 landscape-compact:min-w-0 landscape-compact:w-[4.25rem] landscape-compact:px-2';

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

function VersusErrorToast() {
  const { error, setError } = useVersusActions();
  if (!error) return null;
  return (
    <div
      role="alert"
      className="absolute bottom-full left-2 right-2 z-20 mb-2 flex items-start gap-2 rounded-xl bg-red-700 p-3 text-sm font-medium text-white shadow-xl landscape-compact:bottom-2 landscape-compact:left-auto landscape-compact:right-full landscape-compact:mb-0 landscape-compact:mr-2 landscape-compact:w-64"
    >
      <p className="flex-1 pt-1">{error}</p>
      <button
        type="button"
        onClick={() => setError(null)}
        aria-label="Dismiss message"
        className="-m-1 inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
      >
        <CloseIcon />
      </button>
    </div>
  );
}

/**
 * Phone control dock: input switches, output light and the main action
 * (Run / Done). A row under the canvas in portrait, a right-hand rail in
 * landscape.
 */
export default function CompactDock() {
  const appMode = useStore((s) => s.appMode);
  const inputs = useActiveInputs();

  return (
    <div className="relative flex h-full items-center gap-2 border-t border-white/10 bg-surface px-2 py-1.5 landscape-compact:flex-col landscape-compact:border-l landscape-compact:border-t-0 landscape-compact:py-2">
      <div
        role="group"
        aria-label="Input switches"
        className="flex gap-1.5 landscape-compact:flex-col"
      >
        {inputs.map((label) => (
          <SwitchButton key={label} label={label} />
        ))}
      </div>
      <OutputIndicator />
      <div className="flex-1" />
      {appMode === 'levels' ? <LevelRunButton /> : <VersusPrimaryButton />}
      {appMode === 'versus' && <VersusErrorToast />}
    </div>
  );
}
