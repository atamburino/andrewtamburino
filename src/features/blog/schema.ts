import { z } from 'astro/zod';

// Every blog post must have these fields, or the build fails.
export const postSchema = z.object({
  title: z.string(),
  // One line under the title: the takeaway, not a recap of the title.
  description: z.string(),
  date: z.coerce.date(),
  tags: z.array(z.string()).default([]),
  // Hidden from the live site when true.
  draft: z.boolean().default(false),
  // Marks a post still in draft for Andy's review. Shows a Draft badge.
  placeholder: z.boolean().default(false),
});

export type Post = z.infer<typeof postSchema>;
