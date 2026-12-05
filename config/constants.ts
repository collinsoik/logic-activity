export const GRID_SIZE = 20;
export const MIN_GATE_DISTANCE = 120;
export const GATE_WIDTH = 100;
export const GATE_HEIGHT = 80;
export const PORT_RADIUS = 8;
// Mouse: how close (screen px) a release must be to a port to connect a wire.
export const PORT_HIT_RADIUS = 15;
// Touch/pen: fingertip-sized hit radius (screen px) for starting a wire on a port.
export const TOUCH_PORT_START_RADIUS = 24;
// Touch/pen: inside a gate's body a finger must be this close (screen px) to a
// port to start a wire; further in, it moves the gate instead.
export const TOUCH_PORT_BODY_RADIUS = 14;
// Touch/pen: how far (screen px) a released wire end snaps to the nearest compatible port.
export const TOUCH_PORT_SNAP_RADIUS = 40;

export const COLORS = {
  grid: '#1e293b',
  gridDot: '#334155',
  gateBody: '#1e293b',
  gateStroke: '#475569',
  gateText: '#e2e8f0',
  portFill: '#ef4444',
  portStroke: '#94a3b8',
  portHoverValid: '#22c55e',
  portHoverInvalid: '#ef4444',
  wireOn: '#22c55e',
  wireOff: '#ef4444',
  wireDrag: '#3b82f6',
  wireDragInvalid: '#ef4444',
  selectedStroke: '#3b82f6',
  ledOn: '#22c55e',
  ledOff: '#ef4444',
  switchOn: '#22c55e',
  switchOff: '#ef4444',
};

export const SIMULATION_DELAY_MS = 400;

export const SWITCH_PORT_IDS = {
  A: 'switch-A-out-0',
  B: 'switch-B-out-0',
  C: 'switch-C-out-0',
} as const;

export const OUTPUT_PORT_ID = 'output-in-0';

// Smallest logical ("world") canvas the circuit is designed for. When the
// on-screen canvas is smaller than this (phones), the whole stage is scaled
// down to fit instead of clipping or scrolling. Desktop canvases are larger,
// so they keep a 1:1 scale. A wide (landscape) board needs less height
// because gates can spread out sideways.
export const MIN_WORLD_WIDTH = 340;
export const MIN_WORLD_HEIGHT = 380;
export const MIN_WORLD_HEIGHT_WIDE = 300;
// Never shrink the board further than this: below it gate labels and ports
// get too small to read and touch. Gates are kept on the visible board
// instead of zooming out to show them.
export const MIN_CANVAS_SCALE = 0.72;

// World y of the output bulb's connection node (the bulb is drawn above it).
export const OUTPUT_NODE_Y = 110;
