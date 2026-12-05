'use client';

import { useCallback } from 'react';
import { useStore } from '@/store';
import { LEVELS } from '@/lib/levels';
import { runSimulation } from '@/lib/run-simulation';

/** Level-mode actions shared by the desktop toolbar and the phone layout. */
export function useLevelActions() {
  const setCurrentLevel = useStore((s) => s.setCurrentLevel);
  const clearCircuit = useStore((s) => s.clearCircuit);
  const setIsRunning = useStore((s) => s.setIsRunning);
  const setCurrentRunRow = useStore((s) => s.setCurrentRunRow);
  const setSwitchValues = useStore((s) => s.setSwitchValues);
  const setResults = useStore((s) => s.setResults);
  const resetResults = useStore((s) => s.resetResults);
  const markLevelComplete = useStore((s) => s.markLevelComplete);

  const handleRun = useCallback(async () => {
    const { gates, wires } = useStore.getState();
    const lvl = LEVELS.find((l) => l.id === useStore.getState().currentLevelId)!;

    const allCorrect = await runSimulation(
      gates,
      wires,
      lvl.inputs,
      lvl.expectedOutputs,
      { setSwitchValues, setCurrentRunRow, setResults, setIsRunning, resetResults }
    );

    if (allCorrect) {
      markLevelComplete(lvl.id);
    }
    return allCorrect;
  }, [setIsRunning, resetResults, setSwitchValues, setCurrentRunRow, setResults, markLevelComplete]);

  const handleClear = useCallback(() => {
    clearCircuit();
    resetResults();
    setSwitchValues({ A: false, B: false, C: false });
  }, [clearCircuit, resetResults, setSwitchValues]);

  const handleLevelChange = useCallback(
    (id: number) => {
      setCurrentLevel(id);
      clearCircuit();
      resetResults();
      setSwitchValues({ A: false, B: false, C: false });
    },
    [setCurrentLevel, clearCircuit, resetResults, setSwitchValues]
  );

  return { handleRun, handleClear, handleLevelChange };
}
