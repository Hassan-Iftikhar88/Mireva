import { useEffect, useState } from 'react';

// Like useState, but remembered in this browser, so a returning visitor keeps their bag.
export function useStored<T>(key: string, start: T, isValid: (value: unknown) => value is T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      return isValid(saved) ? saved : start;
    } catch {
      return start;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be blocked. The shop still works, it just forgets.
    }
  }, [key, value]);

  return [value, setValue] as const;
}