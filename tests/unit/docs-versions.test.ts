import { describe, expect, it } from 'vitest';
import {
  DOC_VERSIONS,
  LATEST_DOC_VERSION,
  docsPagePath,
  docsSearchIndexPath,
  getDocVersionSpec,
  isDocVersion,
} from '../../src/lib/docs-versions';

describe('docs-versions', () => {
  it('exposes v1.0 as the active latest documentation version', () => {
    expect(DOC_VERSIONS.length).toBeGreaterThanOrEqual(1);
    expect(LATEST_DOC_VERSION).toBe('v1.0');
    expect(isDocVersion('v1.0')).toBe(true);
    expect(isDocVersion('v9.9')).toBe(false);
    expect(getDocVersionSpec('v1.0').fullVersion).toBe('1.0.0');
  });

  it('builds canonical versioned doc page and search index URLs', () => {
    expect(docsPagePath('pt-br', 'v1.0', 'index', '/amora')).toBe('/amora/pt-br/docs/v1.0/');
    expect(docsPagePath('en-us', 'v1.0', 'getting-started', '/amora')).toBe(
      '/amora/en-us/docs/v1.0/getting-started/',
    );
    expect(docsSearchIndexPath('es', 'v1.0', '/amora')).toBe('/amora/es/docs/v1.0/search.json');
  });
});
