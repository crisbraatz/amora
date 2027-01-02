import { localizedPath, type SupportedLocale } from './i18n';

export interface DocVersionSpec {
  readonly id: string;
  readonly label: string;
  readonly fullVersion: string;
  readonly isLatest: boolean;
}

export const DOC_VERSIONS: readonly DocVersionSpec[] = [
  {
    id: 'v1.0',
    label: 'v1.0',
    fullVersion: '1.0.0',
    isLatest: true,
  },
];

export const LATEST_DOC_VERSION =
  DOC_VERSIONS.find((v) => v.isLatest)?.id ?? DOC_VERSIONS[0]?.id ?? 'v1.0';

export function isDocVersion(value: unknown): value is string {
  return typeof value === 'string' && DOC_VERSIONS.some((v) => v.id === value);
}

export function getDocVersionSpec(versionId: string): DocVersionSpec {
  const found = DOC_VERSIONS.find((v) => v.id === versionId);
  if (found) {
    return found;
  }
  const latest = DOC_VERSIONS.find((v) => v.isLatest) ?? DOC_VERSIONS[0];
  if (!latest) {
    throw new Error('DOC_VERSIONS must contain at least one version.');
  }
  return latest;
}

export function docsPagePath(
  locale: SupportedLocale,
  version: string,
  docSlug: string = 'index',
  base: string = '/amora',
): string {
  const slugPart = docSlug === 'index' ? '' : `${docSlug}/`;
  return localizedPath(locale, `docs/${version}/${slugPart}`, base);
}

export function docsSearchIndexPath(
  locale: SupportedLocale,
  version: string,
  base: string = '/amora',
): string {
  return localizedPath(locale, `docs/${version}/search.json`, base);
}
