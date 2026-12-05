'use client';

import { useCallback } from 'react';
import { useStore } from '@/store';
import { useActiveInputs } from '@/hooks/useActiveInputs';
import { isCircuitComplete, generateTruthTableFromCircuit } from '@/lib/circuit-eval';
import { runSimulation } from '@/lib/run-simulation';

/** Versus-mode actions shared by the desktop toolbar and the phone layout. */
export function useVersusActions() {
  const versusChallenge = useStore((s) => s.versusChallenge);
  const stopwatchStartTime = useStore((s) => s.stopwatchStartTime);
  const error = useStore((s) => s.versusError);
  const setError = useStore((s) => s.setVersusError);

  const clearCircuit = useStore((s) => s.clearCircuit);
  const resetResults = useStore((s) => s.resetResults);
  const setSwitchValues = useStore((s) => s.setSwitchValues);
  const setIsRunning = useStore((s) => s.setIsRunning);
  const setCurrentRunRow = useStore((s) => s.setCurrentRunRow);
  const setResults = useStore((s) => s.setResults);
  const finishBuildPhase = useStore((s) => s.finishBuildPhase);
  const stopStopwatch = useStore((s) => s.stopStopwatch);

  const inputs = useActiveInputs();

  const handleDone = useCallback(() => {
    const { gates, wires } = useStore.getState();
    const result = isCircuitComplete(gates, wires, inputs);

    if (!result.complete) {
      setError(result.reason ?? 'Circuit is incomplete');
      return false;
    }

    const expectedOutputs = generateTruthTableFromCircuit(gates, wires, inputs);
    if (!expectedOutputs) {
      setError('Could not generate truth table');
      return false;
    }

    setError(null);
    finishBuildPhase({ inputs, expectedOutputs });
    return true;
  }, [inputs, finishBuildPhase, setError]);

  const handleClear = useCallback(() => {
    clearCircuit();
    resetResults();
    setSwitchValues({ A: false, B: false, C: false });
    setError(null);
  }, [clearCircuit, resetResults, setSwitchValues, setError]);

  const handleRun = useCallback(async () => {
    if (!versusChallenge) return false;
    const { gates, wires } = useStore.getState();

    const allCorrect = await runSimulation(
      gates,
      wires,
      versusChallenge.inputs,
      versusChallenge.expectedOutputs,
      { setSwitchValues, setCurrentRunRow, setResults, setIsRunning, resetResults }
    );

    if (allCorrect && stopwatchStartTime) {
      stopStopwatch(Date.now() - stopwatchStartTime);
    }
    return allCorrect;
  }, [versusChallenge, setSwitchValues, setCurrentRunRow, setResults, setIsRunning, resetResults, stopwatchStartTime, stopStopwatch]);

  return { handleDone, handleClear, handleRun, error, setError };
}
