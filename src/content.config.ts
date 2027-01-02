import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    version: z.string(),
    locale: z.enum(['en-us', 'pt-br', 'es']),
    docSlug: z.string(),
    chapter: z.number().int().positive().optional(),
    order: z.number().int().nonnegative(),
  }),
});

export const collections = { docs };
