import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { LATEST_DOC_VERSION, docsPagePath } from '../../lib/docs-versions';
import { SUPPORTED_LOCALES, type SupportedLocale } from '../../lib/i18n';
import {
  stripMarkdownForSearch,
  type DocsSearchRecord,
} from '../../lib/docs-search';

export function getStaticPaths() {
  return SUPPORTED_LOCALES.map((locale) => ({
    params: { locale },
  }));
}

export const GET: APIRoute = async ({ params }) => {
  const locale = params.locale as SupportedLocale;
  const version = LATEST_DOC_VERSION;
  const base = import.meta.env.BASE_URL;
  const entries = (
    await getCollection(
      'docs',
      (entry) => entry.data.locale === locale && entry.data.version === version,
    )
  ).sort((a, b) => a.data.order - b.data.order);

  const records: DocsSearchRecord[] = entries.map((entry) => {
    const rawBody = entry.body ?? '';
    const headings = Array.from(rawBody.matchAll(/^#{2,3}\s+(.+)$/gm)).map((m) =>
      (m[1] ?? '').trim(),
    );

    return {
      slug: entry.data.docSlug,
      title: entry.data.title,
      description: entry.data.description,
      chapter: entry.data.chapter ?? null,
      href: docsPagePath(locale, version, entry.data.docSlug, base),
      headings,
      body: stripMarkdownForSearch(rawBody),
    };
  });

  return new Response(JSON.stringify(records), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
