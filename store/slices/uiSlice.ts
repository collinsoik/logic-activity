import { StateCreator } from 'zustand';
import { GateType } from '@/lib/types';

export interface UiSlice {
  selectedGateId: string | null;
  selectedWireId: string | null;
  draggingWireFrom: string | null;
  draggingWireTo: { x: number; y: number } | null;
  /** Snap target shown while dragging a wire (finger/mouse is close to this port). */
  draggingWireTarget: string | null;
  /** Gate dragged from the palette right now (drives the canvas drop highlight). */
  draggedGateType: GateType | null;
  /** Gate chosen by tapping a palette card; the next tap on the canvas places it. */
  pendingGateType: GateType | null;
  selectGate: (id: string | null) => void;
  selectWire: (id: string | null) => void;
  startWireDrag: (portId: string) => void;
  updateWireDrag: (x: number, y: number, targetPortId?: string | null) => void;
  endWireDrag: () => void;
  setDraggedGateType: (type: GateType | null) => void;
  setPendingGateType: (type: GateType | null) => void;
}

export const createUiSlice: StateCreator<UiSlice, [], [], UiSlice> = (set) => ({
  selectedGateId: null,
  selectedWireId: null,
  draggingWireFrom: null,
  draggingWireTo: null,
  draggingWireTarget: null,
  draggedGateType: null,
  pendingGateType: null,

  selectGate: (id) => {
    set({ selectedGateId: id, selectedWireId: null });
  },

  selectWire: (id) => {
    set({ selectedWireId: id, selectedGateId: null });
  },

  startWireDrag: (portId) => {
    set({ draggingWireFrom: portId, draggingWireTo: null, draggingWireTarget: null });
  },

  updateWireDrag: (x, y, targetPortId = null) => {
    set({ draggingWireTo: { x, y }, draggingWireTarget: targetPortId });
  },

  endWireDrag: () => {
    set({ draggingWireFrom: null, draggingWireTo: null, draggingWireTarget: null });
  },

  setDraggedGateType: (type) => {
    set({ draggedGateType: type });
  },

  setPendingGateType: (type) => {
    set({ pendingGateType: type });
  },
});
