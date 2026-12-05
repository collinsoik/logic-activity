'use client';

import { useState, useEffect, RefObject } from 'react';

/**
 * Pixel size of the canvas container. Reacts to layout changes (panels
 * opening, window resizes, phone rotation, mobile URL bar collapsing) via
 * ResizeObserver, with an extra re-measure after orientation changes because
 * some mobile browsers settle the final size a frame or two late.
 */
export function useCanvasSize(containerRef: RefObject<HTMLDivElement | null>) {
  const [size, setSize] = useState({ width: 800, height: 600 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = (width: number, height: number) => {
      const w = Math.floor(width);
      const h = Math.floor(height);
      setSize((prev) =>
        prev.width === w && prev.height === h ? prev : { width: w, height: h }
      );
    };

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        update(width, height);
      }
    });
    observer.observe(el);

    let frame = 0;
    const remeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        update(rect.width, rect.height);
      });
    };
    window.addEventListener('orientationchange', remeasure);
    window.visualViewport?.addEventListener('resize', remeasure);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('orientationchange', remeasure);
      window.visualViewport?.removeEventListener('resize', remeasure);
    };
  }, [containerRef]);

  return size;
}
