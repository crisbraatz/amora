import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  normalizeBasePath,
  withBasePath,
  type SupportedLocale,
} from './site-config';

export { DEFAULT_LOCALE, SUPPORTED_LOCALES, normalizeBasePath, withBasePath };
export type { SupportedLocale };

export interface LocaleMeta {
  readonly code: SupportedLocale;
  readonly bcp47: string;
  readonly shortLabel: string;
  readonly nativeName: string;
  readonly ogLocale: string;
}

export const LOCALE_METADATA: Readonly<Record<SupportedLocale, LocaleMeta>> = {
  'pt-br': {
    code: 'pt-br',
    bcp47: 'pt-BR',
    shortLabel: 'PT-BR',
    nativeName: 'Português (Brasil)',
    ogLocale: 'pt_BR',
  },
  'en-us': {
    code: 'en-us',
    bcp47: 'en-US',
    shortLabel: 'EN-US',
    nativeName: 'English (US)',
    ogLocale: 'en_US',
  },
  es: {
    code: 'es',
    bcp47: 'es',
    shortLabel: 'ES',
    nativeName: 'Español',
    ogLocale: 'es_ES',
  },
};

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function matchLocaleTag(tag: string | null | undefined): SupportedLocale | null {
  if (!tag) {
    return null;
  }
  const normalized = tag.trim().toLowerCase().replace(/_/g, '-');
  if (!normalized) {
    return null;
  }
  if (normalized === 'pt-br' || normalized === 'pt' || normalized.startsWith('pt-')) {
    return 'pt-br';
  }
  if (normalized === 'es' || normalized.startsWith('es-')) {
    return 'es';
  }
  if (normalized === 'en-us' || normalized === 'en' || normalized.startsWith('en-')) {
    return 'en-us';
  }
  return null;
}

export function resolvePreferredLocale(
  storedLocale: string | null | undefined,
  browserLanguages: readonly string[] | null | undefined,
): SupportedLocale {
  const fromStorage = matchLocaleTag(storedLocale);
  if (fromStorage) {
    return fromStorage;
  }

  if (browserLanguages) {
    for (const candidate of browserLanguages) {
      const matched = matchLocaleTag(candidate);
      if (matched) {
        return matched;
      }
    }
  }

  return DEFAULT_LOCALE;
}

export function localizedPath(
  locale: SupportedLocale,
  subpath: string = '',
  base: string = '/amora',
): string {
  const cleaned = subpath.replace(/^\/+/, '');
  const relative = cleaned ? `${locale}/${cleaned}` : `${locale}/`;
  return withBasePath(relative, base);
}

export function swapLocaleInPath(
  currentPathname: string,
  targetLocale: SupportedLocale,
  base: string = '/amora',
): string {
  const normalizedBase = normalizeBasePath(base);
  const withoutBase = currentPathname.startsWith(normalizedBase)
    ? currentPathname.slice(normalizedBase.length)
    : currentPathname.replace(/^\/+/, '');

  const segments = withoutBase.split('/').filter(Boolean);
  if (segments.length > 0 && isSupportedLocale(segments[0])) {
    const rest = segments.slice(1).join('/');
    return localizedPath(targetLocale, rest ? `${rest}/` : '', base);
  }

  return localizedPath(targetLocale, '', base);
}
