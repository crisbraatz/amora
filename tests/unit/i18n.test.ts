import { describe, expect, it } from 'vitest';
import {
  localizedPath,
  matchLocaleTag,
  resolvePreferredLocale,
  swapLocaleInPath,
} from '../../src/lib/i18n';

describe('i18n', () => {
  it('matches Portuguese, Spanish, and English locale tags accurately', () => {
    expect(matchLocaleTag('pt-BR')).toBe('pt-br');
    expect(matchLocaleTag('pt_PT')).toBe('pt-br');
    expect(matchLocaleTag('es-MX')).toBe('es');
    expect(matchLocaleTag('es')).toBe('es');
    expect(matchLocaleTag('en-GB')).toBe('en-us');
    expect(matchLocaleTag('fr-FR')).toBeNull();
  });

  it('prioritizes stored locale, then browser languages, then en-us fallback', () => {
    expect(resolvePreferredLocale('es', ['pt-BR', 'en-US'])).toBe('es');
    expect(resolvePreferredLocale(null, ['de-DE', 'pt-BR'])).toBe('pt-br');
    expect(resolvePreferredLocale(null, ['fr-FR', 'ja-JP'])).toBe('en-us');
    expect(resolvePreferredLocale(undefined, [])).toBe('en-us');
  });

  it('builds and swaps localized paths respecting base path', () => {
    expect(localizedPath('pt-br', 'docs/getting-started/', '/amora')).toBe(
      '/amora/pt-br/docs/getting-started/',
    );
    expect(swapLocaleInPath('/amora/pt-br/docs/getting-started/', 'es', '/amora')).toBe(
      '/amora/es/docs/getting-started/',
    );
    expect(swapLocaleInPath('/amora/en-us/', 'pt-br', '/amora')).toBe('/amora/pt-br/');
  });
});
