// "What's new" from official Microsoft blogs. Fetched at build time (every deploy, plus the daily scheduled one),
// so the site stays static and free. A feed that fails is skipped; if all fail the page shows an empty state.
// Verified as RSS 2.0 on 2026-12-12: the first four and the Fabric board below.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { XMLParser } from "fast-xml-parser";

export type Audience = "developer" | "architect" | "frontier";
export const audiences: { id: Audience; label: string; blurb: string }[] = [
  { id: "developer", label: "For developers", blurb: "SDKs, APIs, CLI, code components, ALM and pipelines, connectors, Dataverse." },
  { id: "architect", label: "For solution architects", blurb: "Governance, security, licensing, environments, admin, retirements and availability." },
  { id: "frontier", label: "For frontier development engineers", blurb: "Agents, MCP, Copilot Studio, models, orchestration and the AI platform underneath." },
];

export type Update = { title: string; url: string; date: Date; source: string; author?: string; summary: string; points: string[]; audiences: Audience[]; ai: boolean };

const SOURCES = [
  { id: "pp", name: "Power Platform blog", url: "https://www.microsoft.com/en-us/power-platform/blog/feed/", ai: false },
  { id: "ppdev", name: "Power Platform Developer Blog", url: "https://devblogs.microsoft.com/powerplatform/feed/", ai: false },
  { id: "cs", name: "Copilot Studio (Power Platform blog)", url: "https://www.microsoft.com/en-us/power-platform/blog/product/copilot-studio/feed/", ai: true },
  { id: "d365", name: "Dynamics 365 blog", url: "https://www.microsoft.com/en-us/dynamics-365/blog/feed/", ai: false },
  { id: "fabric", name: "Fabric Updates blog", url: "https://community.fabric.microsoft.com/t5/s/rss/board?board.id=fbc_fabricupdatesblogs", ai: false },
];

// Automatic keyword tagging. A guide, not a judgement: one item can fit several roles, or none.
const RULES: Record<Audience, RegExp> = {
  developer: /\b(pcf|code components?|code apps?|power fx|sdk|cli|apis?|plug-?ins?|typescript|python|javascript|alm|pipelines?|github|devops|connectors?|fetchxml|odata|web api|vs code|visual studio|developer|extensions?)\b/i,
  architect: /\b(governance|security|secure|compliance|licen[cs]\w*|dlp|data loss|environments?|tenant|admin\w*|regions?|residency|capacity|retire\w*|deprecat\w*|sunset|end of support|general availability|ga|inventory|monitoring|audit\w*|purview|entra|identity|authorization|architecture|billing|sovereign|backup|disaster|alerts?|outbound access|protection)\b/i,
  frontier: /\b(agents?|agentic|copilot studio|mcp|model context|a2a|foundry|llms?|gpt|claude|reasoning|orchestrat\w*|autonomous|generative|prompts?|ai|openai|anthropic|multi-agent|computer use|knowledge sources?|ontolog\w*|data agents?|iq)\b/i,
};

const parser = new XMLParser({ ignoreAttributes: true, trimValues: true });
const text = (v: unknown): string => (v == null ? "" : typeof v === "object" ? text((v as Record<string, unknown>)["#text"]) : String(v));
const decode = (s: string) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
   .replace(/&#(\d+);/g, (_m, d) => String.fromCodePoint(Number(d)))
   .replace(/&nbsp;/g, " ").replace(/&rsquo;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/&hellip;/g, "…").replace(/&amp;/g, "&");
const strip = (html: string) => decode(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
const clip = (s: string, n: number) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1)).replace(/[,;:\s.]+$/, "") + "…");

// Clip at a sentence end when one falls in the last third of the allowance, otherwise at a word.
function clipSentences(s: string, n: number) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return end > n * 0.55 ? cut.slice(0, end + 1) : clip(s, n);
}

// "What it covers": the post's own section headings, which are the quickest honest outline of a blog post.
function headingsOf(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi)) {
    const t = strip(m[1]);
    if (t.length >= 4 && t.length <= 90 && !/^(table of contents|related|share|about the author|resources?|learn more|conclusion|call to action)\b/i.test(t)) out.push(t);
    if (out.length === 5) break;
  }
  return out;
}

export function tagItem(title: string, categories: string[], summary: string, sourceIsAi: boolean) {
  const hay = `${title} ${categories.join(" ")} ${summary.slice(0, 220)}`;
  const found = (Object.keys(RULES) as Audience[]).filter((a) => RULES[a].test(hay));
  return { audiences: found, ai: sourceIsAi || found.includes("frontier") };
}

async function load(src: (typeof SOURCES)[number]): Promise<Update[]> {
  const fixtures = process.env.UPDATES_FIXTURE_DIR; // test hook: read <id>.xml instead of the network
  let xml: string;
  if (fixtures) {
    const f = join(fixtures, `${src.id}.xml`);
    if (!existsSync(f)) return [];
    xml = readFileSync(f, "utf8");
  } else {
    const res = await fetch(src.url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; srs014-portfolio-build)" }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    xml = await res.text();
  }
  const items = [].concat(parser.parse(xml)?.rss?.channel?.item ?? []) as Record<string, unknown>[];
  return items.flatMap((it) => {
    const title = decode(text(it.title)).trim();
    const url = text(it.link).trim();
    const date = new Date(text(it.pubDate) || text(it["dc:date"]));
    if (!title || !/^https:\/\//.test(url) || Number.isNaN(date.valueOf())) return [];
    const categories = ([] as unknown[]).concat(it.category ?? []).map((c) => text(c).trim()).filter(Boolean);
    const body = text(it["content:encoded"]);
    // Prefer the feed's own summary; fall back to the opening of the post. Never paraphrase: it is the publisher's text.
    const lead = strip(text(it.description)) || strip(body);
    const summary = clipSentences(lead, 380);
    const author = decode(text(it["dc:creator"]) || text(it.author)).trim() || undefined;
    return [{ title, url, date, source: src.name, author, summary, points: headingsOf(body), ...tagItem(title, categories, summary, src.ai) }];
  });
}

let memo: Promise<Update[]> | undefined;
export function getUpdates(): Promise<Update[]> {
  memo ??= (async () => {
    const results = await Promise.allSettled(SOURCES.map(load));
    const all: Update[] = [];
    results.forEach((r, i) => {
      if (r.status === "fulfilled") all.push(...r.value);
      else console.warn(`[updates] ${SOURCES[i].name}: ${r.reason?.message ?? r.reason}`);
    });
    const seen = new Set<string>();
    const horizon = Date.now() + 36e5 * 36;
    return all
      .filter((u) => u.date.valueOf() <= horizon && !seen.has(u.url) && seen.add(u.url))
      .sort((a, b) => b.date.valueOf() - a.date.valueOf());
  })();
  return memo;
}

export const daysAgo = (n: number) => new Date(Date.now() - n * 864e5);
export { SOURCES as updateSources };
