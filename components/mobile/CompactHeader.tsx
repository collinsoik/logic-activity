'use client';

import { useStore } from '@/store';
import { LEVELS } from '@/lib/levels';
import { useLevelActions } from '@/hooks/useLevelActions';
import { useVersusActions } from '@/hooks/useVersusActions';
import { useFullscreen } from '@/hooks/useFullscreen';
import { usePopover, handleListKeyDown } from '@/hooks/usePopover';
import Stopwatch from '@/components/versus/Stopwatch';
import OverflowMenu, { MenuItem } from './OverflowMenu';
import GoalButton from './GoalButton';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './icons';

const iconBtn =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface-light text-foreground hover:bg-white/10 active:bg-white/15 disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-blue-300';

const segBtn =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-white/10 active:bg-white/15 disabled:opacity-35 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-300';

/** Fullscreen menu entry, only where the browser supports it (not iPhone Safari). */
function useFullscreenItem(): MenuItem[] {
  const { isFullscreen, isSupported, toggleFullscreen } = useFullscreen();
  if (!isSupported) return [];
  return [
    {
      key: 'fullscreen',
      label: isFullscreen ? 'Exit fullscreen' : 'Fullscreen',
      onSelect: () => void toggleFullscreen(),
    },
  ];
}

/** Destructive, so it is listed last and asks for a second tap. */
function clearItem(onSelect: () => void, disabled: boolean): MenuItem {
  return {
    key: 'clear',
    label: 'Clear circuit',
    confirmLabel: 'Confirm: clear everything',
    onSelect,
    disabled,
    tone: 'danger',
  };
}

function LevelsHeader() {
  const currentLevelId = useStore((s) => s.currentLevelId);
  const isRunning = useStore((s) => s.isRunning);
  const progress = useStore((s) => s.progress);
  const enterVersusMode = useStore((s) => s.enterVersusMode);
  const setGoalSheetOpen = useStore((s) => s.setGoalSheetOpen);
  const { handleClear, handleLevelChange } = useLevelActions();
  const {
    open: pickerOpen,
    setOpen: pickerSetOpen,
    close: pickerClose,
    toggle: pickerToggle,
    triggerRef: pickerTriggerRef,
    panelRef: pickerPanelRef,
    panelId: pickerPanelId,
  } = usePopover();
  const fullscreenItem = useFullscreenItem();

  const isComplete = progress[currentLevelId]?.completed;
  const changeLevel = (id: number) => {
    handleLevelChange(id);
    pickerSetOpen(false);
  };
  // Picked from the list: focus goes back to the level button (not <body>).
  const pickLevel = (id: number) => {
    handleLevelChange(id);
    pickerClose(true);
  };

  return (
    <>
      {/* One segmented control: ‹ Level N › (fits 320px-wide phones). */}
      <div className="flex min-w-0 items-stretch rounded-lg bg-surface-light">
        <button
          type="button"
          className={segBtn}
          onClick={() => changeLevel(Math.max(1, currentLevelId - 1))}
          disabled={currentLevelId <= 1 || isRunning}
          aria-label="Previous level"
        >
          <ChevronLeftIcon />
        </button>
        <button
          type="button"
          ref={pickerTriggerRef}
          onClick={pickerToggle}
          disabled={isRunning}
          aria-expanded={pickerOpen}
          aria-controls={pickerPanelId}
          aria-label={`Level ${currentLevelId} of ${LEVELS.length}${isComplete ? ', completed' : ''}. Choose a level`}
          className="inline-flex min-h-11 min-w-0 items-center gap-1 border-x border-white/10 px-2 text-sm font-bold text-blue-300 hover:bg-white/10 active:bg-white/15 disabled:opacity-60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-300"
        >
          <span className="whitespace-nowrap">Level {currentLevelId}</span>
          {isComplete && (
            <span className="text-green-400" aria-hidden="true">
              &#10003;
            </span>
          )}
          <span className="hidden min-[360px]:inline">
            <ChevronDownIcon />
          </span>
        </button>
        <button
          type="button"
          className={segBtn}
          onClick={() => changeLevel(Math.min(LEVELS.length, currentLevelId + 1))}
          disabled={currentLevelId >= LEVELS.length || isRunning}
          aria-label="Next level"
        >
          <ChevronRightIcon />
        </button>
      </div>

      <div className="flex-1" />

      <GoalButton />
      <OverflowMenu
        items={[
          {
            key: 'versus',
            label: 'Versus mode (2 players)',
            onSelect: () => {
              setGoalSheetOpen(false);
              enterVersusMode();
            },
            disabled: isRunning,
            tone: 'accent',
          },
          ...fullscreenItem,
          clearItem(handleClear, isRunning),
        ]}
      />

      {pickerOpen && (
        <div
          ref={pickerPanelRef}
          id={pickerPanelId}
          onKeyDown={(e) => handleListKeyDown(e, 'button')}
          className="absolute left-2 top-full z-40 mt-1 max-h-[calc(100dvh-5rem)] w-[min(20rem,calc(100%-1rem))] overflow-y-auto overscroll-contain rounded-xl border border-white/15 bg-surface py-1 shadow-2xl"
        >
          <p className="px-4 pb-1 pt-2 text-xs font-bold uppercase tracking-wider text-foreground/70">
            Choose a level
          </p>
          {LEVELS.map((l) => (
            <button
              type="button"
              key={l.id}
              onClick={() => pickLevel(l.id)}
              aria-current={l.id === currentLevelId ? 'true' : undefined}
              data-autofocus={l.id === currentLevelId ? '' : undefined}
              className={`flex min-h-12 w-full items-center gap-3 px-4 text-left text-base hover:bg-white/5 focus-visible:bg-white/10 focus-visible:outline-none ${
                l.id === currentLevelId ? 'bg-accent/20' : ''
              }`}
            >
              <span className="w-12 font-mono font-bold text-blue-300">{l.id}.</span>
              <span className="flex-1 font-mono">{l.expression}</span>
              {progress[l.id]?.completed && (
                <span className="text-green-400" aria-label="completed">
                  &#10003;
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function VersusHeader() {
  const versusPhase = useStore((s) => s.versusPhase);
  const versusInputCount = useStore((s) => s.versusInputCount);
  const isRunning = useStore((s) => s.isRunning);
  const resetVersus = useStore((s) => s.resetVersus);
  const exitVersusMode = useStore((s) => s.exitVersusMode);
  const setGoalSheetOpen = useStore((s) => s.setGoalSheetOpen);
  const { handleClear } = useVersusActions();
  const fullscreenItem = useFullscreenItem();

  const backToLevels: MenuItem = {
    key: 'levels',
    label: 'Back to levels',
    onSelect: () => {
      setGoalSheetOpen(false);
      exitVersusMode();
    },
    disabled: isRunning,
  };

  if (versusPhase === 'build') {
    return (
      <>
        <button
          type="button"
          className={iconBtn}
          onClick={() => {
            setGoalSheetOpen(false);
            resetVersus();
          }}
          aria-label="Back to versus setup"
        >
          <ChevronLeftIcon />
        </button>
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="text-sm font-bold text-blue-300">Build</span>
          <span className="truncate font-mono text-xs text-foreground/80">
            {versusInputCount === 1 ? 'A' : versusInputCount === 2 ? 'A, B' : 'A, B, C'}
          </span>
        </div>
        <div className="flex-1" />
        <GoalButton label="Table" />
        <OverflowMenu items={[backToLevels, ...fullscreenItem, clearItem(handleClear, false)]} />
      </>
    );
  }

  if (versusPhase === 'guess') {
    return (
      <>
        <span className="text-sm font-bold text-blue-300">Guess</span>
        <Stopwatch />
        <div className="flex-1" />
        <GoalButton />
        <OverflowMenu
          items={[
            {
              key: 'new',
              label: 'New challenge',
              onSelect: () => {
                setGoalSheetOpen(false);
                resetVersus();
              },
              disabled: isRunning,
              tone: 'accent',
            },
            backToLevels,
            ...fullscreenItem,
            clearItem(handleClear, isRunning),
          ]}
        />
      </>
    );
  }

  // Idle: the versus setup dialog covers the screen.
  return (
    <>
      <span className="px-2 text-sm font-bold text-foreground">Versus mode</span>
      <div className="flex-1" />
      <OverflowMenu items={[backToLevels, ...fullscreenItem]} />
    </>
  );
}

/**
 * "Done" on an incomplete versus circuit. Shown over the header (not over the
 * board) so the circuit, the A/B/C nodes and the controls stay visible while
 * the student fixes it.
 */
function VersusErrorToast() {
  const { error, setError } = useVersusActions();
  if (!error) return null;
  return (
    <div
      role="alert"
      className="absolute inset-x-0 top-0 z-50 flex min-h-full items-center gap-2 bg-red-700 py-0.5 pl-3 pr-1 text-sm font-medium text-white shadow-xl"
    >
      <p className="flex-1">{error}</p>
      <button
        type="button"
        onClick={() => setError(null)}
        aria-label="Dismiss message"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
      >
        <CloseIcon />
      </button>
    </div>
  );
}

/** Phone header: level navigation + goal + overflow menu (or versus status). */
export default function CompactHeader() {
  const appMode = useStore((s) => s.appMode);

  return (
    <div className="relative z-30 flex h-12 items-center gap-1.5 border-b border-white/10 bg-surface px-2">
      {appMode === 'levels' ? <LevelsHeader /> : <VersusHeader />}
      {appMode === 'versus' && <VersusErrorToast />}
    </div>
  );
}
