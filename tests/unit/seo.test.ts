import { describe, expect, it } from 'vitest';
import { buildSeoMetadata } from '../../src/lib/seo';

describe('seo', () => {
  it('builds absolute canonical, Open Graph image, and hreflang alternates', () => {
    const seo = buildSeoMetadata({
      site: 'https://crisbraatz.github.io',
      base: '/amora',
      pathname: '/amora/',
      title: 'Amora — A developer\'s best friend.',
      description: 'Serious software engineering for everyone building with AI.',
      locale: 'en-us',
      isRoot: true,
    });

    expect(seo.canonicalUrl).toBe('https://crisbraatz.github.io/amora/');
    expect(seo.ogImageUrl).toBe('https://crisbraatz.github.io/amora/brand/opengraph.png');
    expect(seo.ogLocale).toBe('en_US');
    expect(seo.alternates).toEqual([
      { hreflang: 'pt-BR', href: 'https://crisbraatz.github.io/amora/pt-br/' },
      { hreflang: 'en-US', href: 'https://crisbraatz.github.io/amora/en-us/' },
      { hreflang: 'es', href: 'https://crisbraatz.github.io/amora/es/' },
      { hreflang: 'x-default', href: 'https://crisbraatz.github.io/amora/' },
    ]);
  });
});
