'use client';

import { useStore } from '@/store';
import { LEVELS } from '@/lib/levels';
import { useCallback } from 'react';
import VersusToolbar from '@/components/versus/VersusToolbar';
import { useLevelActions } from '@/hooks/useLevelActions';
import { usePopover, handleListKeyDown } from '@/hooks/usePopover';

export default function Toolbar() {
  const appMode = useStore((s) => s.appMode);
  const enterVersusMode = useStore((s) => s.enterVersusMode);

  const currentLevelId = useStore((s) => s.currentLevelId);
  const isRunning = useStore((s) => s.isRunning);
  const progress = useStore((s) => s.progress);
  const { handleRun, handleClear, handleLevelChange: changeLevel } = useLevelActions();
  const {
    open: lsOpen,
    setOpen: lsSetOpen,
    close: lsClose,
    toggle: lsToggle,
    triggerRef: lsTriggerRef,
    panelRef: lsPanelRef,
    panelId: lsPanelId,
  } = usePopover();

  const isComplete = progress[currentLevelId]?.completed;

  const handleLevelChange = useCallback(
    (id: number) => {
      changeLevel(id);
      lsSetOpen(false);
    },
    [changeLevel, lsSetOpen]
  );
  // Picked from the list: focus goes back to the level button (not <body>).
  const pickLevel = (id: number) => {
    changeLevel(id);
    lsClose(true);
  };

  if (appMode === 'versus') return <VersusToolbar />;

  return (
    <div className="flex items-center justify-between px-4 h-full bg-surface border-b border-white/10">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => handleLevelChange(Math.max(1, currentLevelId - 1))}
          disabled={currentLevelId <= 1 || isRunning}
          aria-label="Previous level"
          className="px-2 py-1 rounded bg-surface-light hover:bg-white/10 disabled:opacity-30 text-sm"
        >
          &larr;
        </button>

        <div className="relative">
          <button
            type="button"
            ref={lsTriggerRef}
            onClick={lsToggle}
            aria-expanded={lsOpen}
            aria-controls={lsPanelId}
            aria-label={`Level ${currentLevelId}${isComplete ? ', completed' : ''}. Choose level`}
            className="flex items-center gap-2 px-3 py-1 rounded bg-surface-light hover:bg-white/10 text-sm font-mono"
          >
            <span className="text-accent font-bold">Level {currentLevelId}</span>
            {isComplete && <span className="text-success" aria-hidden="true">&#10003;</span>}
          </button>

          {lsOpen && (
            <div
              ref={lsPanelRef}
              id={lsPanelId}
              onKeyDown={(e) => handleListKeyDown(e, 'button')}
              className="absolute top-full left-0 mt-1 bg-surface border border-white/10 rounded-lg shadow-xl z-50 max-h-80 overflow-y-auto w-64"
            >
              {LEVELS.map((l) => (
                <button
                  type="button"
                  key={l.id}
                  onClick={() => pickLevel(l.id)}
                  aria-current={l.id === currentLevelId ? 'true' : undefined}
                  data-autofocus={l.id === currentLevelId ? '' : undefined}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-white/5 flex items-center gap-2 ${
                    l.id === currentLevelId ? 'bg-accent/20' : ''
                  }`}
                >
                  <span className="text-accent font-mono w-6">
                    {l.id}.
                  </span>
                  <span className="font-mono flex-1">{l.expression}</span>
                  {progress[l.id]?.completed && (
                    <span className="text-success" aria-label="completed">&#10003;</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            handleLevelChange(Math.min(LEVELS.length, currentLevelId + 1))
          }
          disabled={currentLevelId >= LEVELS.length || isRunning}
          aria-label="Next level"
          className="px-2 py-1 rounded bg-surface-light hover:bg-white/10 disabled:opacity-30 text-sm"
        >
          &rarr;
        </button>
      </div>

      <div className="text-sm font-bold text-foreground/50 absolute left-1/2 -translate-x-1/2">
        Logic Gate Lab
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={enterVersusMode}
          disabled={isRunning}
          aria-label="Versus mode"
          className="px-3 py-1 rounded bg-purple-600/80 hover:bg-purple-600 disabled:opacity-30 text-white text-sm font-bold"
        >
          VS
        </button>
        <button
          type="button"
          onClick={handleClear}
          disabled={isRunning}
          className="px-3 py-1 rounded bg-surface-light hover:bg-white/10 disabled:opacity-30 text-sm"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={handleRun}
          disabled={isRunning}
          className="px-4 py-1 rounded bg-accent hover:bg-accent/80 disabled:opacity-50 text-white text-sm font-medium"
        >
          {isRunning ? 'Running...' : 'Run'}
        </button>
      </div>
    </div>
  );
}
