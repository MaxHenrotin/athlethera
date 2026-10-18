import { useEffect, useRef, useState } from 'react';
import { beep } from './sound';

/** A gap this long between two ticks means the page was paused (put away, locked), even if the system said nothing. */
const FROZEN_MS = 3000;
/** The last seconds of a countdown: they beep, and the run screen makes them stand out. */
export const FINAL_SECONDS = 3;

/**
 * Seconds left on a countdown of `seconds` that starts at once; beeps on its last seconds and calls `onDone` once at
 * zero. If the page was paused in the meantime, it calls `onFrozen` instead and stops. Remount the component (React
 * `key`) to start a new countdown.
 */
export function useCountdown(seconds: number, onDone: () => void, onFrozen: () => void): number {
  const [leftMs, setLeftMs] = useState(seconds * 1000);
  const done = useRef(onDone);
  const frozen = useRef(onFrozen);
  useEffect(() => {
    done.current = onDone;
    frozen.current = onFrozen;
  });
  useEffect(() => {
    const endAt = Date.now() + seconds * 1000;
    let last = Date.now();
    let shown: number | null = null;
    const id = setInterval(() => {
      const now = Date.now();
      if (now - last > FROZEN_MS) {
        clearInterval(id);
        frozen.current();
        return;
      }
      last = now;
      const left = Math.max(0, endAt - now);
      const second = Math.ceil(left / 1000);
      if (second !== shown && second <= FINAL_SECONDS) beep(second === 0);
      shown = second;
      setLeftMs(left);
      if (left === 0) {
        clearInterval(id);
        navigator.vibrate?.(200);
        done.current();
      }
    }, 200);
    return () => clearInterval(id);
  }, [seconds]);
  return Math.ceil(leftMs / 1000);
}
