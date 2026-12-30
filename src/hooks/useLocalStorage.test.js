import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLocalStorage } from './useLocalStorage';

describe('useLocalStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes with default value when key is missing and avoids redundant mount write', () => {
    const setItemSpy = vi.spyOn(window.localStorage, 'setItem');
    const { result } = renderHook(() => useLocalStorage('test-key', { count: 0 }));

    expect(result.current[0]).toEqual({ count: 0 });
    expect(result.current[2].storageError).toBeNull();
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('loads valid existing data from localStorage without rewriting on mount', () => {
    window.localStorage.setItem('test-key', JSON.stringify({ count: 42 }));
    const setItemSpy = vi.spyOn(window.localStorage, 'setItem');

    const { result } = renderHook(() => useLocalStorage('test-key', { count: 0 }));
    expect(result.current[0]).toEqual({ count: 42 });
    expect(result.current[2].storageError).toBeNull();
    expect(setItemSpy).not.toHaveBeenCalled();
  });

  it('persists updates to localStorage and skips writes when serialized data is unchanged', () => {
    const setItemSpy = vi.spyOn(window.localStorage, 'setItem');
    const { result } = renderHook(() => useLocalStorage('test-key', { count: 0 }));

    act(() => {
      result.current[1]((prev) => ({ count: prev.count + 1 }));
    });
    expect(result.current[0]).toEqual({ count: 1 });
    expect(window.localStorage.getItem('test-key')).toBe('{"count":1}');
    expect(setItemSpy).toHaveBeenCalledTimes(1);

    // Same serialized payload should not trigger another write
    act(() => {
      result.current[1]({ count: 1 });
    });
    expect(setItemSpy).toHaveBeenCalledTimes(1);
  });

  it('handles invalid JSON and validator rejection gracefully without crashing', () => {
    window.localStorage.setItem('bad-json', '{not valid json');
    const { result: badJsonHook } = renderHook(() =>
      useLocalStorage('bad-json', ['fallback'])
    );
    expect(badJsonHook.current[0]).toEqual(['fallback']);
    expect(badJsonHook.current[2].storageError?.type).toBe('corrupted');

    window.localStorage.setItem('bad-shape', JSON.stringify({ nope: true }));
    const { result: badShapeHook } = renderHook(() =>
      useLocalStorage('bad-shape', ['fallback'], {
        validate: (v) => (Array.isArray(v) ? v : null),
      })
    );
    expect(badShapeHook.current[0]).toEqual(['fallback']);
    expect(badShapeHook.current[2].storageError?.type).toBe('corrupted');

    // Recovering by writing valid data clears the error
    act(() => {
      badJsonHook.current[1](['recovered']);
    });
    expect(badJsonHook.current[2].storageError).toBeNull();
    expect(JSON.parse(window.localStorage.getItem('bad-json'))).toEqual(['recovered']);
  });

  it('handles quota exceeded errors without crashing and preserves in-memory state', () => {
    const quotaError = new Error('Storage quota exceeded');
    quotaError.name = 'QuotaExceededError';
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw quotaError;
    });

    const { result } = renderHook(() => useLocalStorage('quota-key', []));

    act(() => {
      result.current[1](['unsaved-note']);
    });

    expect(result.current[0]).toEqual(['unsaved-note']);
    expect(result.current[2].storageError?.type).toBe('quota');
    expect(result.current[2].storageError?.message).toMatch(/full/i);
  });

  it('prevents crashes when localStorage getter is unavailable', () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });

    try {
      const { result } = renderHook(() => useLocalStorage('blocked-key', 'default'));
      expect(result.current[0]).toBe('default');
      expect(result.current[2].storageError?.type).toBe('unavailable');

      act(() => {
        result.current[1]('updated');
      });
      expect(result.current[0]).toBe('updated');
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(window, 'localStorage', originalDescriptor);
      }
    }
  });
});
