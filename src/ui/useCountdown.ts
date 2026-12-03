import { useEffect, useRef, useState } from 'react';
import { beep } from './sound';

/** The last seconds of a countdown: they beep, and the run screen makes them stand out. */
export const FINAL_SECONDS = 3;

/**
 * Seconds left on a countdown of `seconds`; beeps on its last seconds and calls `onDone` once at zero. With `idle` (a
 * set counted in reps, which has no countdown) it does not run. Remount the component (React `key`) to start a new
 * countdown.
 */
export function useCountdown(seconds: number, idle: boolean, onDone: () => void): number {
  const [leftMs, setLeftMs] = useState(seconds * 1000);
  const shown = useRef<number | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (idle) return;
    const endAt = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, endAt - Date.now());
      const second = Math.ceil(left / 1000);
      if (second !== shown.current && second <= FINAL_SECONDS) beep(second === 0);
      shown.current = second;
      setLeftMs(left);
      if (left === 0) {
        clearInterval(id);
        navigator.vibrate?.(200);
        done.current();
      }
    }, 200);
    return () => clearInterval(id);
  }, [idle, seconds]);
  return Math.ceil(leftMs / 1000);
}
