export interface DocsSearchRecord {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly chapter: number | null;
  readonly href: string;
  readonly headings: readonly string[];
  readonly body: string;
}

export interface DocsSearchResult {
  readonly record: DocsSearchRecord;
  readonly score: number;
  readonly snippet: string;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function stripMarkdownForSearch(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_|~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildSnippet(body: string, queryTokens: readonly string[], maxLength: number = 140): string {
  if (!body) {
    return '';
  }
  const normalizedBody = normalizeSearchText(body);
  let matchIndex = -1;
  for (const token of queryTokens) {
    const idx = normalizedBody.indexOf(token);
    if (idx !== -1 && (matchIndex === -1 || idx < matchIndex)) {
      matchIndex = idx;
    }
  }

  if (matchIndex === -1 || body.length <= maxLength) {
    return body.length > maxLength ? `${body.slice(0, maxLength).trimEnd()}…` : body;
  }

  const start = Math.max(0, matchIndex - 38);
  const end = Math.min(body.length, start + maxLength);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < body.length ? '…' : '';
  return `${prefix}${body.slice(start, end).trim()}${suffix}`;
}

export function searchDocsRecords(
  records: readonly DocsSearchRecord[],
  rawQuery: string,
  limit: number = 8,
): DocsSearchResult[] {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) {
    return [];
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return [];
  }

  const scored: DocsSearchResult[] = [];

  for (const record of records) {
    const titleNorm = normalizeSearchText(record.title);
    const descNorm = normalizeSearchText(record.description);
    const headingsNorm = normalizeSearchText(record.headings.join(' '));
    const bodyNorm = normalizeSearchText(record.body);
    const combined = `${titleNorm} ${descNorm} ${headingsNorm} ${bodyNorm}`;

    const allTokensMatch = tokens.every((token) => combined.includes(token));
    if (!allTokensMatch) {
      continue;
    }

    let score = 0;
    if (titleNorm.includes(normalizedQuery)) {
      score += 40;
    }
    if (headingsNorm.includes(normalizedQuery)) {
      score += 20;
    }

    for (const token of tokens) {
      if (titleNorm.includes(token)) score += 16;
      if (descNorm.includes(token)) score += 10;
      if (headingsNorm.includes(token)) score += 8;
      if (bodyNorm.includes(token)) score += 3;
    }

    scored.push({
      record,
      score,
      snippet: buildSnippet(record.body || record.description, tokens),
    });
  }

  return scored
    .sort((a, b) => b.score - a.score || (a.record.chapter ?? 0) - (b.record.chapter ?? 0))
    .slice(0, limit);
}
