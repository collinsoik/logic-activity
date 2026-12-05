'use client';

import Led from '../shared/Led';

interface LedCellProps {
  value: boolean | null;
  /** Bigger LED and digit for the phone goal sheet. */
  large?: boolean;
}

export default function LedCell({ value, large = false }: LedCellProps) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      <Led on={value} size={large ? 14 : 10} />
      <span
        className={
          large
            ? 'text-sm font-mono text-foreground/80 w-3'
            : 'text-[10px] font-mono text-foreground/50 w-3'
        }
      >
        {value === null ? '-' : value ? '1' : '0'}
      </span>
    </div>
  );
}
