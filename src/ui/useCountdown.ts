import { useEffect, useRef, useState } from 'react';

/** A gap this long between two ticks means the page was paused (put away, locked), even if the system said nothing. */
const FROZEN_MS = 3000;

/**
 * Seconds left on a countdown of `seconds` that starts at once; calls `onDone` once at zero. If the page was paused
 * in the meantime, it calls `onFrozen` instead and stops. Remount the component (React `key`) to start a new countdown.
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
    const id = setInterval(() => {
      const now = Date.now();
      if (now - last > FROZEN_MS) {
        clearInterval(id);
        frozen.current();
        return;
      }
      last = now;
      const left = Math.max(0, endAt - now);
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
