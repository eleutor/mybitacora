import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Local draft state that auto-saves after a short pause, on blur (via flush)
 * and when the component unmounts with unsaved changes.
 * The component using it must be keyed by the day it edits.
 */
export function useDraftField(
  savedValue: string,
  onSave: (value: string) => void | Promise<void>,
  delay = 600,
) {
  const [value, setValue] = useState(savedValue);
  const latestRef = useRef(value);
  latestRef.current = value;
  const savedRef = useRef(savedValue);
  savedRef.current = savedValue;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    if (value === savedValue) return;
    const id = window.setTimeout(() => {
      void onSaveRef.current(value);
    }, delay);
    return () => window.clearTimeout(id);
  }, [value, savedValue, delay]);

  useEffect(() => {
    return () => {
      if (latestRef.current !== savedRef.current) {
        void onSaveRef.current(latestRef.current);
      }
    };
  }, []);

  const flush = useCallback(() => {
    if (latestRef.current !== savedRef.current) {
      void onSaveRef.current(latestRef.current);
    }
  }, []);

  return { value, setValue, flush };
}
