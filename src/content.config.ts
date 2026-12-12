// Blog posts are Markdown files in src/content/posts/. The fields below are exactly what the /admin/ editor
// shows (keep public/admin/config.yml in step with this file).
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { categories } from "./lib/categories";

const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string().min(5),
    description: z.string().min(20).max(200),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    category: z.enum(categories),
    tags: z.array(z.string()).default([]),
    series: z.string().optional(),
    coverImage: z.string().optional(),
    coverAlt: z.string().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    // Set when the post first appeared on the WordPress blog. Hides the old link from the Writing list.
    originalUrl: z.string().url().optional(),
    linkedinUrl: z.string().url().optional(),
  }).refine((p) => !p.coverImage || !!p.coverAlt, { message: "coverAlt is required when coverImage is set", path: ["coverAlt"] }),
});

export const collections = { posts };
