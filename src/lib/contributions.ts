import { getCollection } from "astro:content";
import { getPosts } from "./posts";

export type Contribution = { title: string; type: string; date: Date; url: string; reach?: number; notes?: string; image?: string; imageAlt?: string; alsoOn?: { label: string; url: string }[]; own: boolean };

const showDrafts = import.meta.env.DEV || import.meta.env.PUBLIC_SHOW_DRAFTS === "1";

/** Logged contributions plus every published post on this site (counted as "Blog post"). */
export async function getContributions(): Promise<Contribution[]> {
  const logged = (await getCollection("community", ({ data }) => showDrafts || !data.draft)).map((c) => ({
    title: c.data.title, type: c.data.type, date: c.data.date, url: c.data.url, reach: c.data.reach, notes: c.data.notes, image: c.data.image, imageAlt: c.data.imageAlt, alsoOn: c.data.alsoOn, own: false,
  }));
  const posts = (await getPosts()).map((p) => ({
    title: p.data.title, type: "Blog post", date: p.data.pubDate, url: `/writing/${p.id}/`, own: true,
  }));
  return [...logged, ...posts].sort((a, b) => b.date.valueOf() - a.date.valueOf());
}
