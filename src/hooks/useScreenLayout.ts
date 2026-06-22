// useScreenLayout — the live layout for the current window + board size.
// Wraps a window-resize listener around computeLayout so every screen gets
// orientation-aware board/header/footer/side zones in real pixels.

import { useState, useEffect } from 'react';
import { computeLayout } from '../layout';
import type { Layout } from '../layout';

function read(): { width: number; height: number } {
  return { width: window.innerWidth, height: window.innerHeight };
}

export function useScreenLayout(boardSize: number = 8): Layout {
  const [size, setSize] = useState(read);

  useEffect(() => {
    let raf = 0;
    const onResize = () => {
      // Coalesce rapid resize/orientation events to one update per frame.
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setSize(read()));
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  return computeLayout(size, boardSize);
}
