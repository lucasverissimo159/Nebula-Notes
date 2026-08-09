import { useCallback, useEffect, useRef } from 'react';

export interface DebouncedCallback<Args extends unknown[]> {
  /** Schedules `callback`, replacing any call that was already pending. */
  run: (...args: Args) => void;
  /** Discards a pending call without running it. */
  cancel: () => void;
}

/**
 * Returns a debounced version of `callback` that only fires after
 * `delayMs` of inactivity -- used for autosave, so we don't hit storage on
 * every single keystroke while someone is typing.
 *
 * Two edge cases around unmounting are handled on purpose, because a plain
 * "just clearTimeout in the cleanup" debounce has real failure modes here:
 *
 *  - If the component unmounts with a call still pending (e.g. the user
 *    switches to a different note less than `delayMs` after typing), that
 *    call is FLUSHED immediately instead of silently dropped -- otherwise
 *    the last few keystrokes before a fast switch would just vanish.
 *  - `cancel()` lets a caller explicitly invalidate a pending call *before*
 *    an action that should win over it -- e.g. deleting the note being
 *    edited. Without this, flush-on-unmount would happily re-save the note
 *    a user just deleted, resurrecting it a moment later.
 */
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delayMs: number
): DebouncedCallback<Args> {
  const callbackRef = useRef(callback);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingArgsRef = useRef<Args | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current && pendingArgsRef.current) {
        clearTimeout(timeoutRef.current);
        callbackRef.current(...pendingArgsRef.current);
      }
    };
  }, []);

  const run = useCallback(
    (...args: Args) => {
      pendingArgsRef.current = args;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null;
        pendingArgsRef.current = null;
        callbackRef.current(...args);
      }, delayMs);
    },
    [delayMs]
  );

  const cancel = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
    pendingArgsRef.current = null;
  }, []);

  return { run, cancel };
}
