// Machine-readable summary of the site, so other places (the GitHub profile README, scripts) read one source.
import type { APIRoute } from "astro";
import { site } from "../data/profile";
import { getCredentials, shortName } from "../lib/credentials";
import { getFeed } from "../lib/posts";

export const GET: APIRoute = async () => {
  const c = getCredentials();
  const feed = await getFeed();
  const body = {
    name: site.fullName,
    designation: site.designation,
    url: site.url,
    credentials: {
      active: c.active.length,
      expert: c.expert.map((x) => ({ name: shortName(x.name), exam: x.exam, expires: x.expires, url: x.url })),
      appliedSkills: c.appliedSkills.length,
    },
    writing: feed.slice(0, 10).map((w) => ({
      title: w.title,
      url: new URL(w.href, site.url).href,
      date: w.date.toISOString().slice(0, 10),
      category: w.category ?? null,
    })),
  };
  return new Response(JSON.stringify(body, null, 2), { headers: { "Content-Type": "application/json" } });
};
