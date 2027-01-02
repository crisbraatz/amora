import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  normalizeBasePath,
  withBasePath,
} from '../../src/lib/site-config';

describe('site-config', () => {
  it('exposes the three planned locales and default locale', () => {
    expect(SUPPORTED_LOCALES).toEqual(['pt-br', 'en-us', 'es']);
    expect(DEFAULT_LOCALE).toBe('en-us');
  });

  it('normalizes base paths consistently', () => {
    expect(normalizeBasePath('')).toBe('/');
    expect(normalizeBasePath('/')).toBe('/');
    expect(normalizeBasePath('amora')).toBe('/amora/');
    expect(normalizeBasePath('/amora/')).toBe('/amora/');
  });

  it('joins relative asset and route paths onto the configured base path', () => {
    expect(withBasePath('favicon.svg', '/amora')).toBe('/amora/favicon.svg');
    expect(withBasePath('/brand/opengraph.png', '/amora/')).toBe('/amora/brand/opengraph.png');
    expect(withBasePath('/pt-br/', '/')).toBe('/pt-br/');
  });
});
