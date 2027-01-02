import {
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  localizedPath,
  withBasePath,
  type SupportedLocale,
} from './i18n';

export interface AlternateLink {
  readonly hreflang: string;
  readonly href: string;
}

export interface SeoMetadataInput {
  readonly site: URL | string;
  readonly base: string;
  readonly pathname: string;
  readonly title: string;
  readonly description: string;
  readonly locale: SupportedLocale;
  readonly isRoot?: boolean;
  readonly localizedSubpath?: string;
}

export interface ResolvedSeoMetadata {
  readonly title: string;
  readonly description: string;
  readonly canonicalUrl: string;
  readonly ogImageUrl: string;
  readonly ogLocale: string;
  readonly alternates: readonly AlternateLink[];
}

export function toAbsoluteUrl(site: URL | string, path: string): string {
  const origin = typeof site === 'string' ? site : site.toString();
  return new URL(path, origin).toString();
}

export function buildSeoMetadata(input: SeoMetadataInput): ResolvedSeoMetadata {
  const canonicalUrl = toAbsoluteUrl(input.site, input.pathname);
  const ogImagePath = withBasePath('brand/opengraph.png', input.base);
  const ogImageUrl = toAbsoluteUrl(input.site, ogImagePath);
  const ogLocale = LOCALE_METADATA[input.locale].ogLocale;

  const subpath = input.localizedSubpath ?? '';
  const alternates: AlternateLink[] = SUPPORTED_LOCALES.map((loc) => ({
    hreflang: LOCALE_METADATA[loc].bcp47,
    href: toAbsoluteUrl(input.site, localizedPath(loc, subpath, input.base)),
  }));

  alternates.push({
    hreflang: 'x-default',
    href: toAbsoluteUrl(input.site, withBasePath('', input.base)),
  });

  return {
    title: input.title,
    description: input.description,
    canonicalUrl,
    ogImageUrl,
    ogLocale,
    alternates,
  };
}
