'use client';

import { useState } from 'react';
import { usePopover, handleListKeyDown } from '@/hooks/usePopover';
import { MoreIcon } from './icons';

export interface MenuItem {
  key: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger' | 'accent';
  /** Destructive items: the first activation only arms the item and shows this label. */
  confirmLabel?: string;
}

/**
 * "⋮" menu for secondary actions on phones. Keyboard: Enter/Space opens,
 * arrow keys move, Escape closes and returns focus to the button, Tab leaves.
 * Items with a confirmLabel need a second activation (no accidental Clear).
 */
export default function OverflowMenu({
  items,
  label = 'More actions',
}: {
  items: MenuItem[];
  label?: string;
}) {
  const {
    open: menuOpen,
    toggle: menuToggle,
    close: menuClose,
    triggerRef: menuTriggerRef,
    panelRef: menuPanelRef,
    panelId: menuPanelId,
  } = usePopover();
  // Key of the item waiting for its confirming second activation.
  const [armed, setArmed] = useState<string | null>(null);

  return (
    <div className="relative">
      <button
        type="button"
        ref={menuTriggerRef}
        onClick={() => {
          setArmed(null);
          menuToggle();
        }}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={menuPanelId}
        aria-label={label}
        className="inline-flex size-11 items-center justify-center rounded-lg bg-surface-light text-foreground hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-blue-300"
      >
        <MoreIcon />
      </button>

      {menuOpen && (
        <div
          ref={menuPanelRef}
          id={menuPanelId}
          role="menu"
          aria-label={label}
          onKeyDown={(e) => {
            handleListKeyDown(e, '[role="menuitem"]');
            if (e.key === 'Tab') menuClose(false);
          }}
          className="absolute right-0 top-full z-40 mt-2 max-h-[calc(100dvh-4rem)] min-w-56 overflow-y-auto overscroll-contain rounded-xl border border-white/15 bg-surface py-1 shadow-2xl"
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                if (item.confirmLabel && armed !== item.key) {
                  setArmed(item.key);
                  return;
                }
                setArmed(null);
                menuClose(true);
                item.onSelect();
              }}
              className={`flex min-h-12 w-full items-center px-4 text-left text-base font-medium hover:bg-white/5 focus-visible:bg-white/10 focus-visible:outline-none disabled:opacity-40 ${
                armed === item.key
                  ? 'bg-red-700 font-bold text-white hover:bg-red-600 focus-visible:bg-red-600'
                  : item.tone === 'danger'
                  ? 'text-red-300'
                  : item.tone === 'accent'
                    ? 'text-purple-300'
                    : 'text-foreground'
              }`}
            >
              {armed === item.key ? item.confirmLabel : item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
