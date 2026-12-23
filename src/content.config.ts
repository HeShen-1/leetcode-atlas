import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const problems = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/problems' }),
  schema: z.object({
    id: z.number(),
    title: z.string(),
    fullTitle: z.string(),
    englishTitle: z.string().default(''),
    difficulty: z.enum(['简单', '中等', '困难']),
    tags: z.array(z.string()).default([]),
    source: z.string().default('手动补题'),
    sourceGroup: z.string().default('其他'),
    date: z
      .union([z.string(), z.date()])
      .transform((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v))
      .default(''),
    url: z.string().default(''),
    insight: z.string().default(''),
    hasDemo: z.boolean().default(false),
    hasAssets: z.boolean().default(false),
    assetCount: z.number().default(0),
    approaches: z
      .array(
        z.object({
          title: z.string(),
          time: z.string().default(''),
          space: z.string().default(''),
        })
      )
      .default([]),
    relatedSynced: z
      .array(
        z.object({
          id: z.number(),
          title: z.string(),
          difficulty: z.enum(['简单', '中等', '困难']),
          tags: z.array(z.string()).default([]),
          reason: z.string().default(''),
          bidirectional: z.boolean().default(false),
        })
      )
      .default([]),
    relatedExternal: z
      .array(
        z.object({
          id: z.number(),
          title: z.string(),
          reason: z.string().default(''),
        })
      )
      .default([]),
  }),
});

export const collections = { problems };
