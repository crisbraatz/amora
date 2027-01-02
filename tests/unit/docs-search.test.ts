import { describe, expect, it } from 'vitest';
import {
  normalizeSearchText,
  searchDocsRecords,
  stripMarkdownForSearch,
  type DocsSearchRecord,
} from '../../src/lib/docs-search';

const SAMPLE_RECORDS: readonly DocsSearchRecord[] = [
  {
    slug: 'getting-started',
    title: 'Instalação e Primeiros Passos',
    description: 'Instaladores de 1 comando para macOS, Linux e Windows.',
    chapter: 1,
    href: '/amora/pt-br/docs/getting-started/',
    headings: ['Pré-requisitos Obrigatórios', 'Instalação em Um Comando'],
    body: 'Execute install.sh no macOS ou Linux e install.ps1 no Windows PowerShell.',
  },
  {
    slug: 'security-and-invariants',
    title: 'Segurança e Invariantes de Engenharia',
    description: 'Scanners Gitleaks, OSV-Scanner, Opengrep, Trivy e Zizmor.',
    chapter: 5,
    href: '/amora/pt-br/docs/security-and-invariants/',
    headings: ['Cinco Scanners de Segurança Sob Demanda'],
    body: 'A Amora verifica segredos e CVEs automaticamente.',
  },
];

describe('docs-search', () => {
  it('normalizes diacritics for Portuguese and Spanish queries', () => {
    expect(normalizeSearchText('Instalação e Segurança')).toBe('instalacao e seguranca');
  });

  it('strips markdown formatting cleanly', () => {
    const plain = stripMarkdownForSearch('## Title\nRun `amora` and see [Docs](docs.md).');
    expect(plain).toBe('Title Run amora and see Docs.');
  });

  it('matches accent-insensitively and ranks title matches highest', () => {
    const results = searchDocsRecords(SAMPLE_RECORDS, 'instalacao windows');
    expect(results).toHaveLength(1);
    expect(results[0]?.record.slug).toBe('getting-started');
    expect(results[0]?.snippet).toContain('Windows');

    const securityResults = searchDocsRecords(SAMPLE_RECORDS, 'seguranca');
    expect(securityResults).toHaveLength(1);
    expect(securityResults[0]?.record.slug).toBe('security-and-invariants');
  });

  it('returns empty array for empty or unmatched queries', () => {
    expect(searchDocsRecords(SAMPLE_RECORDS, '   ')).toEqual([]);
    expect(searchDocsRecords(SAMPLE_RECORDS, 'nonexistenttokenxyz')).toEqual([]);
  });
});
