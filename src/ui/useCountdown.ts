import { useEffect, useRef, useState } from 'react';

/**
 * Seconds left on a countdown of `seconds` that starts at once; calls `onDone` once at zero. Remount the component
 * (React `key`) to start a new countdown.
 */
export function useCountdown(seconds: number, onDone: () => void): number {
  const [leftMs, setLeftMs] = useState(seconds * 1000);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    const endAt = Date.now() + seconds * 1000;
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
  }, [seconds]);
  return Math.ceil(leftMs / 1000);
}
