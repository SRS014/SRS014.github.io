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

// Two kinds. `client`: delivery stories from real work; the client's name stays hidden unless clientApproved is true.
// `personal`: reference builds made on my own with a fictional company and sample data; never shown as client work.
const caseStudies = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/case-studies" }),
  schema: z.object({
    title: z.string().min(5),
    kind: z.enum(["client", "personal"]).default("client"),
    company: z.string().optional(),
    summary: z.string().min(20).max(220),
    pubDate: z.coerce.date(),
    industry: z.string().optional(),
    role: z.string().min(3),
    duration: z.string().optional(),
    tools: z.array(z.string()).default([]),
    outcomes: z.array(z.object({ value: z.coerce.string(), label: z.coerce.string() })).default([]),
    clientName: z.string().optional(),
    clientApproved: z.boolean().default(false),
    repoUrl: z.string().url().optional(),
    demoUrl: z.string().url().optional(),
    coverImage: z.string().optional(),
    coverAlt: z.string().optional(),
    video: z.object({ src: z.string(), poster: z.string(), captions: z.string(), title: z.string(), note: z.string().optional() }).optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(true),
  }).refine((c) => !c.coverImage || !!c.coverAlt, { message: "coverAlt is required when coverImage is set", path: ["coverAlt"] })
    .refine((c) => c.kind === "client" || !c.clientName, { message: "a personal build has no client; use company for the fictional company", path: ["clientName"] })
    .refine((c) => c.kind === "personal" || !c.company, { message: "company is for personal builds only; use clientName for a client", path: ["company"] })
    .refine((c) => !c.clientName || c.clientApproved, { message: "clientName needs clientApproved: true (written permission to name the client)", path: ["clientName"] }),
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
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    alsoOn: z.array(z.object({ label: z.string(), url: z.string().url() })).optional(),
    draft: z.boolean().default(false),
  }),
});

// Build-in-public: short dated notes, no title or cover needed.
const notes = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/notes" }),
  schema: z.object({
    date: z.coerce.date(),
    title: z.string().min(3).max(90),
    tags: z.array(z.string()).default([]),
    link: z.string().url().optional(),
    draft: z.boolean().default(false),
  }),
});

// Learning log: what I am studying, planning, or have finished.
const learning = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/learning" }),
  schema: z.object({
    title: z.string().min(3),
    status: z.enum(["Studying", "Planned", "Done"]),
    kind: z.enum(["Exam", "Course", "Book", "Lab", "Topic"]).default("Topic"),
    target: z.coerce.date().optional(),
    url: z.string().url().optional(),
    notes: z.string().max(240).optional(),
    draft: z.boolean().default(false),
  }),
});

// Weekly digest, written by hand or with Claude from the official sources, cited in the body.
const digests = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/digests" }),
  schema: z.object({
    title: z.string().min(5),
    weekOf: z.coerce.date(),
    summary: z.string().min(20).max(240),
    draft: z.boolean().default(true),
  }),
});

export const collections = { posts, caseStudies, community, notes, learning, digests };
