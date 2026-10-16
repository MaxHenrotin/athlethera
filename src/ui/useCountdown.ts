import { useEffect, useRef, useState } from 'react';

/**
 * Seconds left on a countdown of `seconds`, ticking while `running`; calls `onDone` once at zero. Pausing keeps the
 * time left. Remount the component (React `key`) to start a new countdown.
 */
export function useCountdown(seconds: number, running: boolean, onDone: () => void): number {
  const [leftMs, setLeftMs] = useState(seconds * 1000);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (!running || leftMs === 0) return;
    const endAt = Date.now() + leftMs;
    const id = setInterval(() => {
      const left = Math.max(0, endAt - Date.now());
      setLeftMs(left);
      if (left === 0) {
        clearInterval(id);
        navigator.vibrate?.(200);
        done.current();
      }
    }, 200);
    return () => clearInterval(id);
    // Restarts only on play/pause: `leftMs` is read once, when the countdown (re)starts.
  }, [running]);
  return Math.ceil(leftMs / 1000);
}
