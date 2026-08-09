// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedCallback } from './useDebouncedCallback';

describe('useDebouncedCallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('collapses a burst of calls into a single invocation with the latest args', () => {
    const spy = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(spy, 500));

    act(() => {
      result.current.run('a');
      result.current.run('b');
      result.current.run('c');
    });
    expect(spy).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('c');
  });

  it('does not fire before the delay has elapsed', () => {
    const spy = vi.fn();
    const { result } = renderHook(() => useDebouncedCallback(spy, 500));

    act(() => {
      result.current.run('too soon');
      vi.advanceTimersByTime(499);
    });
    expect(spy).not.toHaveBeenCalled();
  });

  // Regression test: switching notes right after typing used to silently
  // drop the last edit, because the old implementation only ever called
  // clearTimeout() in its unmount cleanup.
  it('flushes a pending call immediately on unmount instead of dropping it', () => {
    const spy = vi.fn();
    const { result, unmount } = renderHook(() => useDebouncedCallback(spy, 500));

    act(() => {
      result.current.run('pending edit');
    });
    expect(spy).not.toHaveBeenCalled();

    unmount();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('pending edit');
  });

  // Regression test: without an explicit cancel(), flush-on-unmount would
  // re-save (and therefore resurrect) a note that was just deleted.
  it('cancel() discards a pending call so unmount does not flush it', () => {
    const spy = vi.fn();
    const { result, unmount } = renderHook(() => useDebouncedCallback(spy, 500));

    act(() => {
      result.current.run('should never be saved');
      result.current.cancel();
    });

    unmount();
    expect(spy).not.toHaveBeenCalled();
  });

  it('does nothing on unmount when there was never a pending call', () => {
    const spy = vi.fn();
    const { unmount } = renderHook(() => useDebouncedCallback(spy, 500));
    unmount();
    expect(spy).not.toHaveBeenCalled();
  });

  it('always invokes the latest callback, even if it changed after run() was scheduled', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook(
      ({ callback }) => useDebouncedCallback(callback, 500),
      { initialProps: { callback: first } }
    );

    act(() => {
      result.current.run('x');
    });
    rerender({ callback: second });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('x');
  });
});
