'use client';

import { useCallback, useEffect, useState } from 'react';

const UNAVAILABLE = 'Fullscreen is unavailable. You can still play in this window.';

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    // Read browser support after mount (it is unknown during prerender).
    const frame = requestAnimationFrame(() => {
      setIsSupported(Boolean(document.fullscreenEnabled));
      handleChange();
    });
    document.addEventListener('fullscreenchange', handleChange);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('fullscreenchange', handleChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    setError(null);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.fullscreenEnabled) {
        await document.documentElement.requestFullscreen();
      } else {
        setError(UNAVAILABLE);
      }
    } catch {
      setError(UNAVAILABLE);
    }
  }, []);

  return { isFullscreen, isSupported, error, toggleFullscreen };
}
