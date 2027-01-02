export type ThemeMode = 'light' | 'dark';
export type OsPlatform = 'macos' | 'linux' | 'windows';

import { isSupportedLocale, type SupportedLocale } from './i18n';

export const STORAGE_KEYS = {
  locale: 'amora:locale',
  theme: 'amora:theme',
  os: 'amora:os',
} as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark';
}

export function isOsPlatform(value: unknown): value is OsPlatform {
  return value === 'macos' || value === 'linux' || value === 'windows';
}

export function readStoredLocale(storage: StorageLike | null | undefined): SupportedLocale | null {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.locale);
    return isSupportedLocale(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function writeStoredLocale(
  storage: StorageLike | null | undefined,
  locale: SupportedLocale,
): void {
  try {
    storage?.setItem(STORAGE_KEYS.locale, locale);
  } catch {
    // Ignore storage errors in private or restricted browser modes.
  }
}

export function readStoredTheme(storage: StorageLike | null | undefined): ThemeMode | null {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.theme);
    return isThemeMode(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function writeStoredTheme(
  storage: StorageLike | null | undefined,
  theme: ThemeMode,
): void {
  try {
    storage?.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // Ignore storage errors in private or restricted browser modes.
  }
}

export function resolveTheme(
  storedTheme: ThemeMode | null,
  prefersDark: boolean,
): ThemeMode {
  if (storedTheme) {
    return storedTheme;
  }
  return prefersDark ? 'dark' : 'light';
}

export function readStoredOs(storage: StorageLike | null | undefined): OsPlatform | null {
  try {
    const raw = storage?.getItem(STORAGE_KEYS.os);
    return isOsPlatform(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function writeStoredOs(
  storage: StorageLike | null | undefined,
  os: OsPlatform,
): void {
  try {
    storage?.setItem(STORAGE_KEYS.os, os);
  } catch {
    // Ignore storage errors in private or restricted browser modes.
  }
}
