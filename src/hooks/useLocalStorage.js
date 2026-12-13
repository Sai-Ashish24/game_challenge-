import { useCallback, useState } from 'react';

/**
 * Safe React hook wrapping window.localStorage with fallback on invalid JSON or schema mismatch.
 *
 * @template T
 * @param {string} key
 * @param {T} initialValue
 * @param {(val: unknown) => boolean} [validator]
 * @returns {[T, (value: T | ((prev: T) => T)) => void]}
 */
export function useLocalStorage(key, initialValue, validator) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return initialValue;
      const parsed = JSON.parse(raw);
      if (validator && !validator(parsed)) {
        return initialValue;
      }
      return parsed;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback(
    (valueOrUpdater) => {
      setStoredValue((prev) => {
        const nextValue =
          typeof valueOrUpdater === 'function' ? valueOrUpdater(prev) : valueOrUpdater;
        try {
          window.localStorage.setItem(key, JSON.stringify(nextValue));
        } catch {
          // Safely ignore storage errors
        }
        return nextValue;
      });
    },
    [key],
  );

  return [storedValue, setValue];
}
