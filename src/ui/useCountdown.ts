import { useEffect, useRef, useState } from 'react';
import { beep } from './sound';

/** The last seconds of a countdown: they beep, and the run screen makes them stand out. */
export const FINAL_SECONDS = 3;

/**
 * Seconds left on a countdown of `seconds`; beeps on its last seconds and calls `onDone` once at zero. While `paused`,
 * it holds where it is, and goes on from there once it runs again. Remount the component (React `key`) to start a new
 * countdown.
 */
export function useCountdown(seconds: number, paused: boolean, onDone: () => void): number {
  const [leftMs, setLeftMs] = useState(seconds * 1000);
  const left = useRef(seconds * 1000);
  const shown = useRef<number | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (paused) return;
    const endAt = Date.now() + left.current;
    const id = setInterval(() => {
      left.current = Math.max(0, endAt - Date.now());
      const second = Math.ceil(left.current / 1000);
      if (second !== shown.current && second <= FINAL_SECONDS) beep(second === 0);
      shown.current = second;
      setLeftMs(left.current);
      if (left.current === 0) {
        clearInterval(id);
        navigator.vibrate?.(200);
        done.current();
      }
    }, 200);
    return () => clearInterval(id);
  }, [paused]);
  return Math.ceil(leftMs / 1000);
}
