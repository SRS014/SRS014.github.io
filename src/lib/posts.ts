import { getCollection, type CollectionEntry } from "astro:content";
import { writing } from "../data/profile";

export type Post = CollectionEntry<"posts">;

// Drafts show in `npm run dev`, and in a build only when PUBLIC_SHOW_DRAFTS=1 (used for previews and checks).
const showDrafts = import.meta.env.DEV || import.meta.env.PUBLIC_SHOW_DRAFTS === "1";

export async function getPosts(): Promise<Post[]> {
  const all = await getCollection("posts", ({ data }) => showDrafts || !data.draft);
  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export const readingMinutes = (body?: string) =>
  Math.max(1, Math.round((body ?? "").split(/\s+/).filter(Boolean).length / 200));

export const formatDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export type FeedItem = {
  title: string;
  href: string;
  date: Date;
  external: boolean;
  description?: string;
  category?: string;
  featured?: boolean;
  minutes?: number;
};

/** Native posts plus the older WordPress posts in profile.ts, newest first. A WordPress entry is hidden
 *  once a native post sets `originalUrl` to its address. */
export async function getFeed(): Promise<FeedItem[]> {
  const posts = await getPosts();
  const migrated = new Set(posts.map((p) => p.data.originalUrl).filter(Boolean));
  const native: FeedItem[] = posts.map((p) => ({
    title: p.data.title,
    href: `/writing/${p.id}/`,
    date: p.data.pubDate,
    external: false,
    description: p.data.description,
    category: p.data.category,
    featured: p.data.featured,
    minutes: readingMinutes(p.body),
  }));
  const legacy: FeedItem[] = writing
    .filter((w) => !migrated.has(w.url))
    .map((w) => ({ title: w.title, href: w.url, date: new Date(`${w.date} UTC`), external: true }));
  return [...native, ...legacy].sort((a, b) => b.date.valueOf() - a.date.valueOf());
}
