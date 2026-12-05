'use client';

import dynamic from 'next/dynamic';
import Toolbar from '@/components/controls/Toolbar';
import FullscreenButton from '@/components/controls/FullscreenButton';
import SelectionActions from '@/components/controls/SelectionActions';
import GatePalette from '@/components/sidebar/GatePalette';
import SwitchPanel from '@/components/switches/SwitchPanel';
import TruthTable from '@/components/truthtable/TruthTable';
import ModeSelector from '@/components/versus/ModeSelector';
import VersusOverlay from '@/components/versus/VersusOverlay';
import CompactHeader from '@/components/mobile/CompactHeader';
import CompactDock from '@/components/mobile/CompactDock';
import GateTray from '@/components/mobile/GateTray';
import GoalSheet from '@/components/mobile/GoalSheet';
import CanvasHint from '@/components/mobile/CanvasHint';
import { useStore } from '@/store';
import { useEffect } from 'react';

const CircuitCanvas = dynamic(
  () => import('@/components/canvas/CircuitCanvas'),
  { ssr: false }
);

/*
 * Layout is pure CSS (see .app-shell in globals.css) so there is no flash or
 * remount when crossing breakpoints / rotating:
 * - Desktop & tablet: toolbar / truth table | canvas | gate palette / switches.
 * - Phones ("compact"): header / canvas / switch dock / gate tray; in
 *   landscape the gate tray and switch dock become side rails. The truth table
 *   lives in a goal sheet opened from the header.
 * Desktop-only parts carry `compact:hidden`; phone-only parts `hidden compact:*`.
 */
export default function Home() {
  const loadProgress = useStore((s) => s.loadProgress);
  const appMode = useStore((s) => s.appMode);
  const versusPhase = useStore((s) => s.versusPhase);
  const versusChallenge = useStore((s) => s.versusChallenge);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const showModeSelector = appMode === 'versus' && versusPhase === 'idle';
  const showHandoff = appMode === 'versus' && versusChallenge !== null && versusPhase === 'build';

  return (
    <div className="app-shell">
      {/* Desktop / tablet */}
      <div className="ga-toolbar relative flex min-w-0 bg-surface compact:hidden">
        <div className="min-w-0 flex-1">
          <Toolbar />
        </div>
        <FullscreenButton />
      </div>
      <div className="ga-table min-h-0 min-w-0 compact:hidden">
        <TruthTable />
      </div>

      {/* Phones */}
      <header className="ga-header hidden min-w-0 compact:block">
        <CompactHeader />
      </header>

      {/* Shared play area */}
      <main className="ga-canvas relative min-h-0 min-w-0" aria-label="Circuit board">
        <CircuitCanvas />
        <SelectionActions />
        <CanvasHint />
        {showModeSelector && <ModeSelector />}
        {showHandoff && <VersusOverlay />}
      </main>

      {/* Desktop / tablet */}
      <div className="ga-palette min-h-0 min-w-0 compact:hidden">
        <GatePalette />
      </div>
      <div className="ga-switches compact:hidden">
        <SwitchPanel />
      </div>

      {/* Phones */}
      <div className="ga-dock hidden min-w-0 compact:block">
        <CompactDock />
      </div>
      <div className="ga-tray hidden min-w-0 compact:block">
        <GateTray />
      </div>
      <GoalSheet />
    </div>
  );
}
