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
