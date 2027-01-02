import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEYS,
  readStoredLocale,
  readStoredOs,
  readStoredTheme,
  resolveTheme,
  writeStoredLocale,
  writeStoredOs,
  writeStoredTheme,
  type StorageLike,
} from '../../src/lib/preferences';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('preferences', () => {
  it('persists and reads locale, theme, and OS safely', () => {
    const storage = createMemoryStorage();

    writeStoredLocale(storage, 'pt-br');
    writeStoredTheme(storage, 'dark');
    writeStoredOs(storage, 'windows');

    expect(readStoredLocale(storage)).toBe('pt-br');
    expect(readStoredTheme(storage)).toBe('dark');
    expect(readStoredOs(storage)).toBe('windows');
  });

  it('rejects invalid stored values cleanly', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEYS.locale, 'fr-fr');
    storage.setItem(STORAGE_KEYS.theme, 'sepia');
    storage.setItem(STORAGE_KEYS.os, 'amiga');

    expect(readStoredLocale(storage)).toBeNull();
    expect(readStoredTheme(storage)).toBeNull();
    expect(readStoredOs(storage)).toBeNull();
  });

  it('resolves theme prioritizing stored preference over system preference', () => {
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme(null, true)).toBe('dark');
    expect(resolveTheme(null, false)).toBe('light');
  });

  it('handles throwing storage gracefully', () => {
    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };

    expect(() => writeStoredTheme(throwingStorage, 'dark')).not.toThrow();
    expect(readStoredTheme(throwingStorage)).toBeNull();
  });
});
