// Turns an approved Fusion Content Studio blog (content/<id>/final/blog.md) into a DRAFT post for this site,
// and makes the LinkedIn caption paste-ready with the real post address.
//
//   node scripts/import-fusion.mjs path/to/final/blog.md [--linkedin path/to/linkedin.txt] [--force]
//
// - Writes src/content/posts/<slug>.md with draft: true. Nothing goes live until you set draft: false
//   (in /admin/ or in the file) and deploy.
// - Strips the [S0xx] source markers and the " · S0xx" tails in References, turns Fusion callouts into plain
//   blockquotes, and maps good/bad/neutral/cli code fences to plain text.
// - With --linkedin, writes linkedin-ready.txt next to the caption with [BLOG LINK] replaced by the post address.
// It never commits, pushes or posts anywhere.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { parse } from "yaml";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--linkedin");
const li = args.includes("--linkedin") ? args[args.indexOf("--linkedin") + 1] : null;
const force = args.includes("--force");
if (!file) { console.error("Usage: node scripts/import-fusion.mjs path/to/final/blog.md [--linkedin path/to/linkedin.txt] [--force]"); process.exit(1); }

const ROOT = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const SITE = "https://srs014.github.io";
const CATEGORIES = {
  "power apps": "Power Apps", "power automate": "Power Automate", "power bi": "Power BI", dataverse: "Dataverse",
  d365: "D365 F&O", "dynamics 365": "D365 F&O", fabric: "Fabric", "copilot studio": "Copilot Studio and AI", ai: "Copilot Studio and AI",
  architecture: "Architecture", career: "Career", "power pages": "Power Apps",
};

const raw = readFileSync(file, "utf8").replace(/^﻿/, "");
const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
if (!m) { console.error("No front matter found. Is this a Fusion blog.md?"); process.exit(1); }
const fm = parse(m[1]) ?? {};
let body = m[2];

const title = String(fm.title ?? "").trim();
const slug = String(fm.slug ?? "").trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
if (!title || !slug) { console.error("Front matter needs a title (and a slug or a title to make one)."); process.exit(1); }
let description = String(fm.meta_description ?? fm.description ?? "").trim();
if (description.length < 20) description = `${title}. A post from The Fusion Platform.`;
if (description.length > 200) description = description.slice(0, 197).replace(/\s+\S*$/, "") + "…";
const cats = [].concat(fm.categories ?? fm.category ?? []).map(String);
const category = cats.map((c) => CATEGORIES[c.toLowerCase()]).find(Boolean) ?? "General";
const tags = [].concat(fm.tags ?? []).map(String);

// Body clean-up
body = body
  .replace(/<!--\s*checklist\s*-->\s*\n?/g, "")
  .replace(/[ \t]*\[S\d{2,4}\]/g, "")                     // inline source markers
  .replace(/\s+·\s+S\d{2,4}\s*$/gm, "")                    // "· S012" tails in References
  .replace(/^```(good|bad|neutral|cli)\s*$/gm, "```text")
  .replace(/^> \[!quote\]\s*(.+)$/gm, (_l, rest) => {
    const [quote, who, sub] = rest.split("|").map((s) => s.trim());
    return `> ${quote}${who ? `\n>\n> — ${who}${sub ? `, ${sub}` : ""}` : ""}`;
  })
  .replace(/^> \[!(insight|tip|info|warning)\]\s*(?:([^:\n]{1,40}):\s*)?(.*)$/gm, (_l, kind, label, text) => {
    const name = label?.trim() || { insight: "Insight", tip: "Tip", info: "Note", warning: "Warning" }[kind];
    return `> **${name}.** ${text}`;
  });

const posts = join(ROOT, "src/content/posts");
mkdirSync(posts, { recursive: true });
const out = join(posts, `${slug}.md`);
if (existsSync(out) && !force) { console.error(`${out} exists. Use --force to replace it.`); process.exit(1); }

const q = (s) => JSON.stringify(s);
writeFileSync(out, [
  "---",
  `title: ${q(title)}`,
  `description: ${q(description)}`,
  `pubDate: ${new Date().toLocaleDateString("en-CA")}`,
  `category: ${q(category)}`,
  `tags: [${tags.map(q).join(", ")}]`,
  "featured: false",
  "draft: true",
  "---",
  "",
  body.trim(),
  "",
].join("\n"));
console.log(`Wrote ${out}  [${category}]  (draft)`);

if (li) {
  const url = `${SITE}/writing/${slug}/`;
  const text = readFileSync(li, "utf8");
  const dest = join(dirname(li), "linkedin-ready.txt");
  writeFileSync(dest, text.replace(/\[BLOG LINK\]/g, url));
  console.log(`Wrote ${dest}  (blog link set to ${url})`);
}
console.log("Next: review the draft, set draft: false, deploy, then post the LinkedIn text.");
