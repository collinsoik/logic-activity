'use client';

import { Layer } from 'react-konva';
import { useStore } from '@/store';
import GateShape from './GateShape';

interface GatesLayerProps {
  portValues: Map<string, boolean>;
}

export default function GatesLayer({ portValues }: GatesLayerProps) {
  const gates = useStore((s) => s.gates);

  return (
    <Layer>
      {gates.map((gate) => (
        <GateShape key={gate.id} gate={gate} portValues={portValues} />
      ))}
    </Layer>
  );
}
