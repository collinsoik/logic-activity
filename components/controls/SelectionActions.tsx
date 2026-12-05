'use client';

import { useStore } from '@/store';
import { TrashIcon } from '@/components/mobile/icons';

/**
 * On-screen delete for the selected gate or wire. Touch screens have no
 * Delete key, so this shows on phones and on any coarse-pointer device
 * (tablets). Mouse/keyboard desktops keep using the Delete key as before.
 */
export default function SelectionActions() {
  const selectedGateId = useStore((s) => s.selectedGateId);
  const selectedWireId = useStore((s) => s.selectedWireId);
  const gateExists = useStore((s) => s.gates.some((g) => g.id === s.selectedGateId));
  const wireExists = useStore((s) => s.wires.some((w) => w.id === s.selectedWireId));
  const removeGate = useStore((s) => s.removeGate);
  const removeWire = useStore((s) => s.removeWire);
  const selectGate = useStore((s) => s.selectGate);
  const selectWire = useStore((s) => s.selectWire);

  const target = selectedGateId && gateExists ? 'gate' : selectedWireId && wireExists ? 'wire' : null;
  if (!target) return null;

  const handleDelete = () => {
    if (target === 'gate' && selectedGateId) {
      removeGate(selectedGateId);
      selectGate(null);
    } else if (selectedWireId) {
      removeWire(selectedWireId);
      selectWire(null);
    }
  };

  return (
    <div className="absolute left-2 top-2 z-20 hidden compact:flex pointer-coarse:flex">
      <button
        type="button"
        onClick={handleDelete}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-red-400/50 bg-surface/95 px-3 text-sm font-semibold text-red-200 shadow-lg hover:bg-red-900/60 active:bg-red-900/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
      >
        <TrashIcon />
        Delete {target}
      </button>
    </div>
  );
}
