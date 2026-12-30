import { useState, useEffect, useRef, useCallback } from 'react';

function resolveInitialValue(initialValue) {
  return typeof initialValue === 'function' ? initialValue() : initialValue;
}

function getSafeLocalStorage() {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const storage = window.localStorage;
    if (
      !storage ||
      typeof storage.getItem !== 'function' ||
      typeof storage.setItem !== 'function'
    ) {
      return null;
    }
    return storage;
  } catch {
    return null;
  }
}

function safeStringify(value) {
  try {
    return { ok: true, serialized: JSON.stringify(value) };
  } catch {
    return { ok: false, serialized: null };
  }
}

function isQuotaExceededError(error) {
  if (!error) return false;
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  );
}

function readStoredValue(key, initialValue, validate) {
  const fallback = resolveInitialValue(initialValue);
  const storage = getSafeLocalStorage();

  if (!storage) {
    return {
      value: fallback,
      error: {
        type: 'unavailable',
        message: 'Browser storage is unavailable. Changes will only last for this session.',
      },
    };
  }

  let raw = null;
  try {
    raw = storage.getItem(key);
  } catch {
    return {
      value: fallback,
      error: {
        type: 'unavailable',
        message: 'Unable to read browser storage. Changes will only last for this session.',
      },
    };
  }

  if (raw === null) {
    return { value: fallback, error: null };
  }

  try {
    const parsed = JSON.parse(raw);
    if (typeof validate === 'function') {
      const sanitized = validate(parsed);
      if (sanitized === null) {
        return {
          value: fallback,
          error: {
            type: 'corrupted',
            message: 'Saved data format was invalid. Default data has been loaded.',
          },
        };
      }
      return { value: sanitized, error: null };
    }
    return { value: parsed, error: null };
  } catch {
    return {
      value: fallback,
      error: {
        type: 'corrupted',
        message: 'Saved data could not be parsed. Default data has been loaded.',
      },
    };
  }
}

/**
 * Persists React state in browser localStorage safely.
 *
 * - Handles missing keys, invalid JSON, malformed shapes (via optional `validate`),
 *   unavailable storage, and quota errors without crashing.
 * - Avoids redundant storage writes by comparing serialized payloads against the
 *   last synced value for the active key.
 */
export function useLocalStorage(key, initialValue, options = {}) {
  const { validate } = options;

  const initialReadRef = useRef(null);
  if (initialReadRef.current === null || initialReadRef.current.key !== key) {
    initialReadRef.current = {
      key,
      ...readStoredValue(key, initialValue, validate),
    };
  }

  const [storedValue, setStoredValue] = useState(initialReadRef.current.value);
  const [storageError, setStorageError] = useState(initialReadRef.current.error);
  const lastSyncedRef = useRef(null);
  const validateRef = useRef(validate);
  const initialValueRef = useRef(initialValue);

  validateRef.current = validate;
  initialValueRef.current = initialValue;

  // Reload state cleanly if the storage key changes dynamically
  useEffect(() => {
    if (lastSyncedRef.current !== null && lastSyncedRef.current.key !== key) {
      const nextRead = readStoredValue(key, initialValueRef.current, validateRef.current);
      const nextString = safeStringify(nextRead.value);
      lastSyncedRef.current = {
        key,
        serialized: nextString.ok ? nextString.serialized : null,
      };
      setStoredValue(nextRead.value);
      setStorageError(nextRead.error);
    }
  }, [key]);

  // Persist to localStorage only when serialized state actually changes
  useEffect(() => {
    const stringified = safeStringify(storedValue);
    if (!stringified.ok) {
      setStorageError({
        type: 'write',
        message: 'Unable to serialize data for browser storage.',
      });
      return;
    }

    const { serialized } = stringified;

    // Skip redundant write on initial mount
    if (lastSyncedRef.current === null) {
      lastSyncedRef.current = { key, serialized };
      return;
    }

    // Skip redundant write when serialized data is unchanged
    if (
      lastSyncedRef.current.key === key &&
      lastSyncedRef.current.serialized === serialized
    ) {
      return;
    }

    const storage = getSafeLocalStorage();
    if (!storage) {
      setStorageError({
        type: 'unavailable',
        message: 'Browser storage is unavailable. Changes will only last for this session.',
      });
      return;
    }

    try {
      storage.setItem(key, serialized);
      lastSyncedRef.current = { key, serialized };
      setStorageError((prev) => (prev ? null : prev));
    } catch (error) {
      setStorageError(
        isQuotaExceededError(error)
          ? {
              type: 'quota',
              message: 'Browser storage is full. Changes could not be saved locally.',
            }
          : {
              type: 'write',
              message: 'Unable to save changes to browser storage.',
            }
      );
    }
  }, [key, storedValue]);

  const setValue = useCallback((valueOrUpdater) => {
    setStoredValue((prev) =>
      typeof valueOrUpdater === 'function' ? valueOrUpdater(prev) : valueOrUpdater
    );
  }, []);

  const clearStorageError = useCallback(() => {
    setStorageError(null);
  }, []);

  return [storedValue, setValue, { storageError, clearStorageError }];
}
