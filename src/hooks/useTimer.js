import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Absolute-timestamp countdown timer resistant to tab inactivity and duplicate intervals.
 *
 * @param {{ onExpire?: () => void }} [options]
 */
export function useTimer({ onExpire } = {}) {
  const [remainingMs, setRemainingMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  const endTimestampRef = useRef(null);
  const intervalIdRef = useRef(null);
  const hasExpiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const clearTimerInterval = useCallback(() => {
    if (intervalIdRef.current !== null) {
      window.clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }
  }, []);

  const syncTime = useCallback(() => {
    if (endTimestampRef.current === null) return false;

    const delta = Math.max(0, endTimestampRef.current - Date.now());
    setRemainingMs(delta);

    if (delta === 0) {
      clearTimerInterval();
      setIsRunning(false);
      setIsExpired(true);

      if (!hasExpiredRef.current) {
        hasExpiredRef.current = true;
        if (typeof onExpireRef.current === 'function') {
          onExpireRef.current();
        }
      }
      return true;
    }
    return false;
  }, [clearTimerInterval]);

  const stop = useCallback(() => {
    clearTimerInterval();
    endTimestampRef.current = null;
    setIsRunning(false);
  }, [clearTimerInterval]);

  const reset = useCallback(
    (nextMs = 0) => {
      clearTimerInterval();
      endTimestampRef.current = null;
      hasExpiredRef.current = false;
      setIsRunning(false);
      setIsExpired(false);
      setRemainingMs(Math.max(0, nextMs));
    },
    [clearTimerInterval],
  );

  const start = useCallback(
    (durationMs) => {
      clearTimerInterval();
      const safeDuration = Math.max(0, Number(durationMs) || 0);
      hasExpiredRef.current = false;

      if (safeDuration === 0) {
        endTimestampRef.current = Date.now();
        setRemainingMs(0);
        setIsRunning(false);
        setIsExpired(true);
        hasExpiredRef.current = true;
        if (typeof onExpireRef.current === 'function') {
          onExpireRef.current();
        }
        return;
      }

      endTimestampRef.current = Date.now() + safeDuration;
      setRemainingMs(safeDuration);
      setIsExpired(false);
      setIsRunning(true);

      intervalIdRef.current = window.setInterval(() => {
        syncTime();
      }, 150);
    },
    [clearTimerInterval, syncTime],
  );

  const hasWallClockExpired = useCallback(() => {
    if (hasExpiredRef.current) return true;
    if (endTimestampRef.current !== null && Date.now() >= endTimestampRef.current) {
      syncTime();
      return true;
    }
    return false;
  }, [syncTime]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && endTimestampRef.current !== null) {
        syncTime();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [syncTime]);

  useEffect(() => {
    return () => {
      clearTimerInterval();
    };
  }, [clearTimerInterval]);

  return {
    remainingMs,
    isRunning,
    isExpired,
    start,
    stop,
    reset,
    hasWallClockExpired,
  };
}
