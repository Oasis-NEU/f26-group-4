import { useEffect, useState } from 'react';

// `value`, once it has stopped changing for `delayMs`. The Map searches with
// this, so a search runs (and moves the map) when typing pauses, not on
// every letter.
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return settled;
}
