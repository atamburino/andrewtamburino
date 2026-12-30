// Registers each feature's collection. The content itself lives inside its feature folder.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { postSchema } from '@features/blog/schema';

const posts = defineCollection({
  loader: glob({ base: './src/features/blog/posts', pattern: '**/*.{md,mdx}' }),
  schema: postSchema,
});

export const collections = { posts };
