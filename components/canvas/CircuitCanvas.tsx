'use client';

import { useRef, useCallback, useMemo, useEffect, useState } from 'react';
import { Stage, Layer } from 'react-konva';
import type Konva from 'konva';
import { useCanvasSize } from '@/hooks/useCanvasSize';
import { useStore } from '@/store';
import GridLayer from './GridLayer';
import GatesLayer from './GatesLayer';
import WireSvgOverlay from '../wires/WireSvgOverlay';
import SelectionActions from './SelectionActions';
import { evaluateCircuit } from '@/lib/circuit-eval';
import { useActiveInputs } from '@/hooks/useActiveInputs';
import { useCanvasPointerInput } from '@/hooks/useCanvasPointerInput';
import { GATE_DEFINITIONS } from '@/lib/gate-defs';
import { KonvaEventObject } from 'konva/lib/Node';
import { computeCanvasView } from '@/lib/viewport';
import { OUTPUT_NODE_Y } from '@/config/constants';

export default function CircuitCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { width: containerWidth, height: containerHeight } = useCanvasSize(containerRef);
  // Element/stage kept in state (not only refs) so input handlers can be
  // attached once they exist and overlays re-render with the stage transform.
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [stage, setStage] = useState<Konva.Stage | null>(null);
  const setContainerRef = useCallback((el: HTMLDivElement | null) => {
    containerRef.current = el;
    setContainer(el);
  }, []);

  const gates = useStore((s) => s.gates);

  // Fit the circuit to the container. `width`/`height` below are WORLD units
  // (what gates, wires, switches and the bulb are laid out in); `scale`
  // converts world -> screen pixels. On desktop scale is 1 and world ===
  // container, so nothing changes there. The scale depends only on the
  // container size; gates are kept on the board instead (see lib/viewport).
  const { scale, worldWidth: width, worldHeight: height } = useMemo(
    () => computeCanvasView(containerWidth, containerHeight),
    [containerWidth, containerHeight]
  );
  const setCanvasWorld = useStore((s) => s.setCanvasWorld);
  const fitGatesToWorld = useStore((s) => s.fitGatesToWorld);
  useEffect(() => {
    setCanvasWorld({ width, height });
    // After a resize/rotation, bring gates that are now off the board (or in
    // the A/B/C row) back on. Wait for the size to settle first: rotating
    // can report a few intermediate sizes.
    const timer = window.setTimeout(() => fitGatesToWorld({ width, height }), 200);
    return () => window.clearTimeout(timer);
  }, [width, height, setCanvasWorld, fitGatesToWorld]);

  const wires = useStore((s) => s.wires);
  const switchValues = useStore((s) => s.switchValues);
  const selectGate = useStore((s) => s.selectGate);
  const selectWire = useStore((s) => s.selectWire);
  const removeGate = useStore((s) => s.removeGate);
  const removeWire = useStore((s) => s.removeWire);
  const selectedGateId = useStore((s) => s.selectedGateId);
  const selectedWireId = useStore((s) => s.selectedWireId);

  const endWireDrag = useStore((s) => s.endWireDrag);
  const draggedGateType = useStore((s) => s.draggedGateType);
  const pendingGateType = useStore((s) => s.pendingGateType);
  const setPendingGateType = useStore((s) => s.setPendingGateType);
  const addGateAtFreeSpot = useStore((s) => s.addGateAtFreeSpot);

  const inputs = useActiveInputs();

  // Switch positions at the bottom of the canvas
  const switchPositions = useMemo(() => {
    const spacing = width / (inputs.length + 1);
    const y = height - 30;
    const positions: Record<string, { x: number; y: number }> = {};
    inputs.forEach((label, i) => {
      positions[`switch-${label}-out-0`] = {
        x: spacing * (i + 1),
        y,
      };
    });
    return positions;
  }, [inputs, width, height]);

  // Output node position (where wires attach, beneath the bulb)
  const outputPosition = useMemo(() => ({ x: width / 2, y: OUTPUT_NODE_Y }), [width]);

  // Evaluate circuit
  const { portValues } = useMemo(
    () => evaluateCircuit({ gates, wires, switchValues }),
    [gates, wires, switchValues]
  );

  // Wiring, palette drops, tap-to-place and multi-touch handling.
  useCanvasPointerInput(container, stage, { switchPositions, outputPosition });

  const handleStageClick = useCallback(
    (e: KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (e.target === e.target.getStage()) {
        selectGate(null);
        selectWire(null);
      }
    },
    [selectGate, selectWire]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Keys pressed inside a dialog or menu belong to it, not to the board.
      if (e.target instanceof Element && e.target.closest('[role="dialog"], [role="menu"]')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedGateId) {
          removeGate(selectedGateId);
          selectGate(null);
        } else if (selectedWireId) {
          removeWire(selectedWireId);
          selectWire(null);
        }
      }
      if (e.key === 'Escape') {
        endWireDrag();
        selectGate(null);
        selectWire(null);
        setPendingGateType(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedGateId,
    selectedWireId,
    removeGate,
    removeWire,
    selectGate,
    selectWire,
    endWireDrag,
    setPendingGateType,
  ]);

  return (
    <div
      ref={setContainerRef}
      data-circuit-canvas
      // touch-none: the browser must not scroll/zoom while a finger drags on
      // the canvas; no text selection, iOS callout or tap flash either.
      className="relative w-full h-full overflow-hidden bg-background select-none touch-none [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent]"
    >
      <Stage
        ref={setStage}
        width={containerWidth}
        height={containerHeight}
        scaleX={scale}
        scaleY={scale}
        onClick={handleStageClick}
        onTap={handleStageClick}
      >
        <Layer listening={false}>
          <GridLayer width={width} height={height} />
        </Layer>
        <GatesLayer portValues={portValues} />
      </Stage>

      {/* HTML/SVG overlays share the stage's world coordinates via one CSS scale. */}
      <div
        className="absolute left-0 top-0"
        style={{
          width,
          height,
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: '0 0',
          pointerEvents: 'none',
        }}
      >
      <WireSvgOverlay
        width={width}
        height={height}
        portValues={portValues}
        switchPositions={switchPositions}
        outputPosition={outputPosition}
      />

      {/* Switch connection points rendered on canvas */}
      {inputs.map((label) => {
        const pos = switchPositions[`switch-${label}-out-0`];
        if (!pos) return null;
        const isOn = switchValues[label];
        return (
          // Wires to/from this port are handled by useCanvasPointerInput's
          // port hit test (works for mouse, touch and pen alike).
          <div
            key={label}
            data-port-id={`switch-${label}-out-0`}
            className="absolute flex flex-col items-center"
            style={{
              left: pos.x - 15,
              top: pos.y - 15,
              pointerEvents: 'auto',
            }}
          >
            <div
              className="w-[30px] h-[30px] rounded-full border-2 flex items-center justify-center text-xs font-bold cursor-crosshair transition-all"
              style={{
                backgroundColor: isOn ? '#22c55e33' : '#ef444433',
                borderColor: isOn ? '#22c55e' : '#ef4444',
                color: isOn ? '#22c55e' : '#ef4444',
              }}
            >
              {label}
            </div>
          </div>
        );
      })}

      {/* Output light bulb at top center */}
      {(() => {
        const outputWire = wires.find((w) => w.toPortId === 'output-in-0');
        const isOn = outputWire ? portValues.get(outputWire.fromPortId) === true : false;
        return (
          <div
            className="absolute flex flex-col items-center gap-1"
            style={{
              left: outputPosition.x - 22,
              top: outputPosition.y - 95,
              pointerEvents: 'auto',
            }}
          >
            {/* Bulb */}
            <div
              className="relative cursor-crosshair transition-all duration-300"
              style={{ width: 44, height: 56 }}
            >
              <svg width={44} height={56} viewBox="0 0 44 56">
                {/* Glow behind bulb (only when on) */}
                {isOn && (
                  <circle cx={22} cy={22} r={22} fill="#22c55e" opacity={0.15} />
                )}
                {/* Bulb glass */}
                <path
                  d={`M 14 34 Q 14 22 10 18 Q 6 12 10 6 Q 14 0 22 0 Q 30 0 34 6 Q 38 12 34 18 Q 30 22 30 34 Z`}
                  fill={isOn ? '#22c55e' : '#1e293b'}
                  stroke={isOn ? '#4ade80' : '#475569'}
                  strokeWidth={1.5}
                  style={{ transition: 'fill 0.3s, stroke 0.3s' }}
                />
                {isOn && (
                  <path
                    d={`M 14 34 Q 14 22 10 18 Q 6 12 10 6 Q 14 0 22 0 Q 30 0 34 6 Q 38 12 34 18 Q 30 22 30 34 Z`}
                    fill="none"
                    stroke="#22c55e"
                    strokeWidth={2}
                    filter="url(#bulbGlow)"
                  />
                )}
                {/* Base / screw */}
                <rect x={14} y={34} width={16} height={4} rx={1} fill="#94a3b8" />
                <rect x={15} y={38} width={14} height={3} rx={1} fill="#64748b" />
                <rect x={16} y={41} width={12} height={3} rx={1} fill="#94a3b8" />
                <rect x={17} y={44} width={10} height={2} rx={1} fill="#64748b" />
                {/* Filament lines when off */}
                {!isOn && (
                  <>
                    <line x1={18} y1={28} x2={18} y2={16} stroke="#475569" strokeWidth={1} />
                    <line x1={26} y1={28} x2={26} y2={16} stroke="#475569" strokeWidth={1} />
                    <path d="M 18 16 Q 22 10 26 16" fill="none" stroke="#475569" strokeWidth={1} />
                  </>
                )}
                {/* Glow filter */}
                <defs>
                  <filter id="bulbGlow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
              </svg>
            </div>
            <span className="text-[10px] font-mono font-bold" style={{ color: isOn ? '#22c55e' : '#64748b' }}>
              OUTPUT
            </span>
            {/* Connection node beneath the bulb */}
            <div
              data-port-id="output-in-0"
              className="w-[16px] h-[16px] rounded-full border-2 cursor-crosshair transition-all hover:scale-125"
              style={{
                backgroundColor: isOn ? '#22c55e' : '#64748b',
                borderColor: isOn ? '#4ade80' : '#94a3b8',
                boxShadow: isOn ? '0 0 6px #22c55e' : 'none',
              }}
            />
          </div>
        );
      })()}
      </div>

      <SelectionActions stage={stage} width={containerWidth} height={containerHeight} switchPositions={switchPositions} outputPosition={outputPosition} />

      {/* Drop highlight while a gate is dragged from the palette. */}
      {draggedGateType && (
        <div className="pointer-events-none absolute inset-2 rounded-xl border-2 border-dashed border-accent/60 bg-accent/5" />
      )}

      {/* Tap-to-place hint: shown after choosing a palette card. Kept left of
          the OUTPUT bulb (or below it on a narrow board). "Place in the middle"
          is the keyboard / switch-access way to put the gate on the board. */}
      {pendingGateType && !draggedGateType && (() => {
        const beside = containerWidth / 2 - 30 * scale - 20;
        const style =
          beside >= 170
            ? { left: 12, top: 12, maxWidth: beside }
            : { left: 12, top: (OUTPUT_NODE_Y + 18) * scale, maxWidth: containerWidth - 24 };
        const placeInMiddle = () => {
          const type = pendingGateType;
          const fromKeyboard = document.activeElement?.hasAttribute('data-place-pending');
          const id = addGateAtFreeSpot(type);
          setPendingGateType(null);
          selectGate(id);
          if (fromKeyboard) {
            document.querySelector<HTMLElement>(`[data-gate-type="${type}"]`)?.focus();
          }
        };
        return (
          <div
            data-canvas-ui
            role="status"
            className="absolute z-20 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-accent/40 bg-surface/95 py-1 pl-3 pr-1 text-sm shadow-lg"
            style={style}
          >
            <span className="py-1">
              Choose a spot on the board for <b className="text-accent">{GATE_DEFINITIONS[pendingGateType].label}</b>
            </span>
            <span className="ml-auto flex items-center gap-1">
              <button
                type="button"
                data-place-pending
                onClick={placeInMiddle}
                aria-label={`Place ${GATE_DEFINITIONS[pendingGateType].label} in the middle of the board`}
                className="min-h-9 whitespace-nowrap rounded-full bg-accent px-2.5 text-sm font-semibold text-white hover:bg-accent/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
              >
                Place in middle
              </button>
              <button
                type="button"
                onClick={() => setPendingGateType(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-light text-lg leading-none hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blue-300"
                aria-label="Cancel placing gate"
              >
                &times;
              </button>
            </span>
          </div>
        );
      })()}
    </div>
  );
}
