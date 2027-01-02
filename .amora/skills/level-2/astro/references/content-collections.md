# Astro Content Collections

Use Astro Content Layer collections defined in `src/content.config.ts` for type-safe Markdown and MDX documentation.

## Collection Configuration

- Export a `collections` object from `src/content.config.ts`.
- Use `defineCollection()` from `astro:content` with the built-in `glob()` loader from `astro/loaders`.
- Validate frontmatter using `z` imported from `astro/zod` so invalid metadata fails fast at build and `astro check` time.

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    locale: z.enum(['en-us', 'pt-br', 'es']),
    order: z.number().int().nonnegative().optional(),
  }),
});

export const collections = { docs };
```

## Querying & Rendering

- Query collections with `getCollection('docs', filterFn)` and single entries with `getEntry('docs', id)`.
- Render Markdown/MDX body content with `render(entry)` from `astro:content` and mount `<Content />`.
- Keep at least one valid entry in any globbed directory so Astro emits zero empty-glob warnings during `astro check` and `astro build`.
- Generate static pages from collections in `getStaticPaths()` returning `{ params, props: { entry } }`.
