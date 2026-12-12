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

// Delivery stories from real work. Client names stay hidden unless clientApproved is true.
const caseStudies = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/case-studies" }),
  schema: z.object({
    title: z.string().min(5),
    summary: z.string().min(20).max(220),
    pubDate: z.coerce.date(),
    industry: z.string().optional(),
    role: z.string().min(3),
    duration: z.string().optional(),
    tools: z.array(z.string()).default([]),
    outcomes: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
    clientName: z.string().optional(),
    clientApproved: z.boolean().default(false),
    repoUrl: z.string().url().optional(),
    demoUrl: z.string().url().optional(),
    draft: z.boolean().default(true),
  }).refine((c) => !c.clientName || c.clientApproved, { message: "clientName needs clientApproved: true (written permission to name the client)", path: ["clientName"] }),
});

// One row per public community contribution. Evidence for the Microsoft MVP path.
export const contributionTypes = ["Blog post", "Talk or webinar", "Video or podcast", "Open source", "Forum answers", "User group or event", "Mentoring", "Other"] as const;
const community = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/community" }),
  schema: z.object({
    title: z.string().min(3),
    type: z.enum(contributionTypes),
    date: z.coerce.date(),
    url: z.string().url(),
    reach: z.number().int().nonnegative().optional(),
    notes: z.string().max(240).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, caseStudies, community };
