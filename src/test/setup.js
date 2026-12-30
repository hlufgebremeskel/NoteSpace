import '@testing-library/jest-dom';

// Node.js 25+ defines a global `localStorage` stub that can shadow jsdom's
// Storage implementation when `--localstorage-file` is not provided.
function hasValidStorage(storage) {
  return (
    storage &&
    typeof storage.getItem === 'function' &&
    typeof storage.setItem === 'function' &&
    typeof storage.removeItem === 'function' &&
    typeof storage.clear === 'function'
  );
}

if (typeof window !== 'undefined' && !hasValidStorage(window.localStorage)) {
  const createMemoryStorage = () => {
    const store = new Map();
    const memoryStorage = {
      get length() {
        return store.size;
      },
      key(index) {
        return Array.from(store.keys())[index] ?? null;
      },
      getItem(key) {
        const normalized = String(key);
        return store.has(normalized) ? store.get(normalized) : null;
      },
      setItem(key, value) {
        store.set(String(key), String(value));
      },
      removeItem(key) {
        store.delete(String(key));
      },
      clear() {
        store.clear();
      },
    };
    return memoryStorage;
  };

  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: createMemoryStorage(),
  });
}
