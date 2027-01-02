export const SUPPORTED_LOCALES = ['pt-br', 'en-us', 'es'] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = 'en-us';

export function normalizeBasePath(base: string): string {
  const trimmed = base.trim();
  if (trimmed === '' || trimmed === '/') {
    return '/';
  }
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

export function withBasePath(path: string, base: string = '/amora'): string {
  const normalizedBase = normalizeBasePath(base);
  const cleanedPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${cleanedPath}`;
}
