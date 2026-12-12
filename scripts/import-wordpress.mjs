// Converts a WordPress.com export (Tools > Export > Export all content, an .xml file) into Markdown posts.
//
//   node scripts/import-wordpress.mjs path/to/export.xml [--images] [--publish]
//
// - Writes src/content/posts/<slug>.md for every published post. Existing files are never overwritten.
// - Every imported post is a DRAFT unless you pass --publish, so you can review before anything goes live.
// - --images downloads each post's images into public/images/posts/<slug>/ so they survive if the old blog is closed.
// - originalUrl records the old address, which hides the matching entry from the Writing list once the post is live.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { XMLParser } from "fast-xml-parser";
import TurndownService from "turndown";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const withImages = args.includes("--images");
const publish = args.includes("--publish");
if (!file) {
  console.error("Usage: node scripts/import-wordpress.mjs path/to/export.xml [--images] [--publish]");
  process.exit(1);
}

const ROOT = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const POSTS = join(ROOT, "src/content/posts");
const IMAGES = join(ROOT, "public/images/posts");
const CATEGORIES = {
  "power apps": "Power Apps", "power automate": "Power Automate", "power bi": "Power BI", dataverse: "Dataverse",
  "d365": "D365 F&O", "dynamics 365": "D365 F&O", fabric: "Fabric", "copilot studio": "Copilot Studio and AI", ai: "Copilot Studio and AI",
  architecture: "Architecture", career: "Career",
};

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", cdataPropName: "__cdata", trimValues: true, parseTagValue: false });
const doc = xml.parse(readFileSync(file, "utf8"));
const text = (v) => (v == null ? "" : typeof v === "object" ? (v.__cdata ?? v["#text"] ?? "") : String(v));
const items = [].concat(doc?.rss?.channel?.item ?? []);

const td = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-" });
td.addRule("figure", { filter: "figure", replacement: (_c, node) => {
  const img = node.querySelector?.("img"); const cap = node.querySelector?.("figcaption");
  return img ? `\n\n![${img.getAttribute("alt") ?? ""}](${img.getAttribute("src")})${cap ? `\n\n*${cap.textContent.trim()}*` : ""}\n\n` : "";
} });

const q = (s) => JSON.stringify(s);
const slugify = (s) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1)).replace(/[,;:\s]+$/, "") + "…");

mkdirSync(POSTS, { recursive: true });
let written = 0, skipped = 0;

for (const it of items) {
  if (text(it["wp:post_type"]) !== "post" || text(it["wp:status"]) !== "publish") continue;
  const title = text(it.title).trim();
  const slug = text(it["wp:post_name"]) || slugify(title);
  const out = join(POSTS, `${slug}.md`);
  if (existsSync(out)) { console.log(`skip   ${slug} (file exists)`); skipped++; continue; }

  let html = text(it["content:encoded"]).replace(/<!--\s*\/?wp:[\s\S]*?-->/g, "");
  if (withImages) {
    const dir = join(IMAGES, slug);
    for (const m of [...html.matchAll(/<img[^>]+src="([^"]+)"/g)]) {
      const src = m[1];
      if (!/^https?:/.test(src)) continue;
      try {
        const clean = src.split("?")[0];
        const name = basename(clean) || "image";
        mkdirSync(dir, { recursive: true });
        const res = await fetch(clean);
        if (!res.ok) throw new Error(String(res.status));
        writeFileSync(join(dir, name), Buffer.from(await res.arrayBuffer()));
        html = html.split(src).join(`/images/posts/${slug}/${name}`);
      } catch (e) { console.warn(`  image failed (${e.message}): ${src}`); }
    }
  }
  const body = td.turndown(html).replace(/\n{3,}/g, "\n\n").trim();
  const plain = body.replace(/[#>*_`\[\]!]|\(https?:[^)]*\)/g, "").replace(/\s+/g, " ").trim();
  const excerpt = text(it["excerpt:encoded"]).replace(/<[^>]+>/g, "").trim();
  let description = clip(excerpt || plain, 190);
  if (description.length < 20) description = `${title}. A post from The Fusion Platform.`;

  const cats = [].concat(it.category ?? []).filter((c) => c["@_domain"] === "category").map((c) => text(c).trim());
  const tags = [].concat(it.category ?? []).filter((c) => c["@_domain"] === "post_tag").map((c) => text(c).trim());
  const category = cats.map((c) => CATEGORIES[c.toLowerCase()]).find(Boolean) ?? "General";
  const date = new Date(text(it["wp:post_date_gmt"]) ? text(it["wp:post_date_gmt"]).replace(" ", "T") + "Z" : text(it.pubDate));

  const fm = [
    "---",
    `title: ${q(title)}`,
    `description: ${q(description)}`,
    `pubDate: ${date.toISOString().slice(0, 10)}`,
    `category: ${q(category)}`,
    `tags: [${tags.map(q).join(", ")}]`,
    `featured: false`,
    `draft: ${publish ? "false" : "true"}`,
    `originalUrl: ${q(text(it.link))}`,
    "---",
    "",
  ].join("\n");
  writeFileSync(out, `${fm}\n${body}\n`);
  console.log(`wrote  ${slug}  [${category}]${publish ? "" : "  (draft)"}`);
  written++;
}
console.log(`\nDone: ${written} written, ${skipped} skipped. Review each file, then set draft: false (or use /admin/).`);
