import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

const LOCALES = ['en-us', 'pt-br', 'es'] as const;
const DOC_VERSION = 'v1.0';
const DOC_SLUGS = [
  'getting-started',
  'audience-and-experience',
  'workflow-and-sessions',
  'skills-architecture',
  'security-and-invariants',
  'commands-reference',
  'adapters-and-models',
  'architecture-decisions',
] as const;

function readDistFile(relativePath: string): string {
  const fullPath = path.join(DIST_DIR, relativePath);
  expect(fs.existsSync(fullPath), `Expected built artifact at ${relativePath}`).toBe(true);
  return fs.readFileSync(fullPath, 'utf-8');
}

describe('static build output', () => {
  it('generates the root loading page with complete en-US SEO, Open Graph, flags, and noscript links', () => {
    const html = readDistFile('index.html');

    expect(html).toContain('lang="en-US"');
    expect(html).toContain('data-is-root="true"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:description"');
    expect(html).toContain('property="og:image" content="https://crisbraatz.github.io/amora/brand/opengraph.png"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('hreflang="pt-BR"');
    expect(html).toContain('hreflang="en-US"');
    expect(html).toContain('hreflang="es"');
    expect(html).toContain('hreflang="x-default"');
    expect(html).toContain('<noscript>');
    expect(html).toContain('/amora/pt-br/');
    expect(html).toContain('/amora/en-us/');
    expect(html).toContain('/amora/es/');
    expect(html).toContain('#009B3A');
  });

  it('generates localized landing pages in the requested order (install -> assistants -> why-amora -> commands)', () => {
    for (const locale of LOCALES) {
      const html = readDistFile(`${locale}/index.html`);

      expect(html).toContain('data-os-install-box');
      expect(html).toContain('installers/install.sh');
      expect(html).toContain('installers/install.ps1');
      expect(html).toContain('data-audience-switcher');
      expect(html).toContain('Claude Code');
      expect(html).toContain('OpenAI Codex');
      expect(html).toContain('Google Antigravity');
      expect(html).toContain('Cursor');
      expect(html).toContain('Windsurf');
      expect(html).toContain('OpenCode');
      expect(html).toContain('GitHub Copilot');
      expect(html).toContain('Roo Code');
      expect(html).toContain('Cline');
      expect(html).toContain('amora:theme');

      // Structural order verification
      const installIdx = html.indexOf('id="install"');
      const assistantsIdx = html.indexOf('id="assistants"');
      const whyIdx = html.indexOf('id="why-amora"');
      const commandsIdx = html.indexOf('id="commands"');
      expect(installIdx).toBeGreaterThan(-1);
      expect(assistantsIdx).toBeGreaterThan(installIdx);
      expect(whyIdx).toBeGreaterThan(assistantsIdx);
      expect(commandsIdx).toBeGreaterThan(whyIdx);
    }
  });

  it('generates versioned docs (v1.0) and latest alias routes with version switcher and search indexes', () => {
    for (const locale of LOCALES) {
      const versionedOverview = readDistFile(`${locale}/docs/${DOC_VERSION}/index.html`);
      expect(versionedOverview).toContain('data-docs-search-dialog');
      expect(versionedOverview).toContain('data-version-switcher');
      expect(versionedOverview).toContain('v1.0');

      const latestAliasOverview = readDistFile(`${locale}/docs/index.html`);
      expect(latestAliasOverview).toContain('data-version-switcher');

      for (const slug of DOC_SLUGS) {
        const chapterHtml = readDistFile(`${locale}/docs/${DOC_VERSION}/${slug}/index.html`);
        expect(chapterHtml).toContain('class="docs-prose"');
        expect(chapterHtml).toContain('data-version-switcher');
      }

      const searchRaw = readDistFile(`${locale}/docs/${DOC_VERSION}/search.json`);
      const records = JSON.parse(searchRaw) as Array<{ slug: string; href: string }>;
      expect(records).toHaveLength(9);
      expect(records.some((r) => r.slug === 'index')).toBe(true);
      expect(records.some((r) => r.slug === 'commands-reference')).toBe(true);
      expect(records.every((r) => r.href.startsWith(`/amora/${locale}/docs/${DOC_VERSION}/`))).toBe(true);
    }
  });
});
