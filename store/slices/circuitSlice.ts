import { StateCreator } from 'zustand';
import { Gate, Wire, GateType } from '@/lib/types';
import { findFreeGateSpot, fitGatesToWorld, placeGate, type WorldSize } from '@/lib/viewport';
import type { AppStore } from '@/store';

export interface CircuitSlice {
  gates: Gate[];
  wires: Wire[];
  /** Add a gate near (x, y); it is kept on the visible board and clear of other gates. */
  addGate: (type: GateType, x: number, y: number) => string;
  /** Add a gate at a free spot near the middle of the visible board. */
  addGateAtFreeSpot: (type: GateType) => string;
  moveGate: (id: string, x: number, y: number) => void;
  /** Move gates that ended up off the board (e.g. after rotating) back onto it. */
  fitGatesToWorld: (world: WorldSize) => void;
  removeGate: (id: string) => void;
  addWire: (fromPortId: string, toPortId: string) => string;
  removeWire: (id: string) => void;
  /** Remove every gate and wire, and anything selected or waiting to be placed. */
  clearCircuit: () => void;
  loadCircuit: (gates: Gate[], wires: Wire[]) => void;
}

export const createCircuitSlice: StateCreator<AppStore, [], [], CircuitSlice> = (
  set,
  get
) => ({
  gates: [],
  wires: [],

  addGate: (type, x, y) => {
    const id = `gate-${crypto.randomUUID().slice(0, 8)}`;
    const pos = placeGate(x, y, get().gates, get().canvasWorld);
    const gate: Gate = { id, type, x: pos.x, y: pos.y };
    set((state) => ({ gates: [...state.gates, gate] }));
    return id;
  },

  addGateAtFreeSpot: (type) => {
    const { x, y } = findFreeGateSpot(get().gates, get().canvasWorld);
    const id = `gate-${crypto.randomUUID().slice(0, 8)}`;
    set((state) => ({ gates: [...state.gates, { id, type, x, y }] }));
    return id;
  },

  moveGate: (id, x, y) => {
    const pos = placeGate(x, y, get().gates, get().canvasWorld, id);
    set((state) => ({
      gates: state.gates.map((g) =>
        g.id === id ? { ...g, x: pos.x, y: pos.y } : g
      ),
    }));
  },

  fitGatesToWorld: (world) => {
    const gates = fitGatesToWorld(get().gates, world);
    if (gates) set({ gates });
  },

  removeGate: (id) => {
    set((state) => ({
      gates: state.gates.filter((g) => g.id !== id),
      wires: state.wires.filter(
        (w) =>
          !w.fromPortId.startsWith(id + '-') &&
          !w.toPortId.startsWith(id + '-')
      ),
    }));
  },

  addWire: (fromPortId, toPortId) => {
    const id = `wire-${crypto.randomUUID().slice(0, 8)}`;
    const wire: Wire = { id, fromPortId, toPortId };
    set((state) => ({ wires: [...state.wires, wire] }));
    return id;
  },

  removeWire: (id) => {
    set((state) => ({
      wires: state.wires.filter((w) => w.id !== id),
    }));
  },

  clearCircuit: () => {
    // Also reached by level changes and every versus-mode transition.
    set({
      gates: [],
      wires: [],
      selectedGateId: null,
      selectedWireId: null,
      pendingGateType: null,
      draggingGateId: null,
    });
  },

  loadCircuit: (gates, wires) => {
    set({ gates: fitGatesToWorld(gates, get().canvasWorld) ?? gates, wires });
  },
});
