'use client';

import { useFullscreen } from '@/hooks/useFullscreen';

export default function FullscreenButton() {
  const { isFullscreen, error, toggleFullscreen } = useFullscreen();

  return (
    <div className="relative flex shrink-0 items-center pr-3 border-b border-white/10">
      <button
        type="button"
        onClick={toggleFullscreen}
        aria-pressed={isFullscreen}
        className="px-3 py-1 rounded bg-surface-light hover:bg-white/10 text-sm"
      >
        {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
      </button>
      {error && (
        <p role="status" className="absolute right-3 top-full z-50 w-64 rounded bg-surface p-3 text-xs shadow-xl border border-white/10">
          {error}
        </p>
      )}
    </div>
  );
}
