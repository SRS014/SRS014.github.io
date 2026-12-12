// Builds the weekly LinkedIn pack from a small JSON file: a one-file PDF carousel (cover, 5 slides, closing slide)
// and a ready-to-paste post. It never posts anywhere. Usage:
//   node scripts/make-weekly-carousel.mjs picks.json [outDir]
// picks.json: { "weekLabel": "7 to 13 Dec 2026", "intro": "...", "items": [ { "title", "why", "source", "url" } x5 ] }
// Needs Playwright with Chromium (pre-installed in the Claude workspace).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";

const [input, outArg] = process.argv.slice(2);
if (!input) { console.error("Usage: node scripts/make-weekly-carousel.mjs picks.json [outDir]"); process.exit(1); }
const data = JSON.parse(readFileSync(input, "utf8"));
const problems = [];
const items = data.items ?? [];
if (items.length < 3 || items.length > 5) problems.push("Give 3 to 5 items (5 is the plan).");
items.forEach((it, i) => {
  if (!it.title || it.title.length > 90) problems.push(`Item ${i + 1}: title is missing or over 90 characters.`);
  if (!it.why || it.why.length > 230) problems.push(`Item ${i + 1}: 'why it matters' is missing or over 230 characters.`);
  if (!/^https:\/\//.test(it.url ?? "")) problems.push(`Item ${i + 1}: url must start with https://`);
  if (!it.source) problems.push(`Item ${i + 1}: source name is missing.`);
});
if (!data.weekLabel) problems.push("weekLabel is missing.");
if (!data.intro || data.intro.length > 220) problems.push("intro is missing or over 220 characters.");
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const slide = (inner, cls = "") => `<section class="s ${cls}">${inner}</section>`;
const foot = (n, total) => `<footer><span>Sohan · Power Platform</span><span>${n} / ${total}</span></footer>`;
const total = items.length + 2;
const slides = [
  slide(`<p class="eyebrow">Last 7 days</p><h1>Power Platform and AI: what changed</h1><p class="lead">${esc(data.weekLabel)}</p><p class="small">${items.length} updates worth your time</p>${foot(1, total)}`, "cover"),
  ...items.map((it, i) => slide(`<p class="eyebrow">Update ${i + 1} of ${items.length}</p><h2>${esc(it.title)}</h2><p class="why-label">Why it matters</p><p class="why">${esc(it.why)}</p><p class="src">Source: ${esc(it.source)}</p>${foot(i + 2, total)}`)),
  slide(`<h2>Want the links?</h2><p class="why">Every item links to the official Microsoft announcement in the post. The full weekly digest lives on my site.</p><p class="lead">srs014.github.io/digest</p><p class="small">Follow for the next one. Tell me what I missed.</p>${foot(total, total)}`, "cover"),
].join("\n");

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: 1080px 1350px; margin: 0 }
* { box-sizing: border-box; margin: 0 }
body { font-family: "Manrope", "Segoe UI", system-ui, -apple-system, Arial, sans-serif; color: #0E2A36 }
.s { width: 1080px; height: 1350px; padding: 96px 90px 140px; position: relative; page-break-after: always; display: flex; flex-direction: column; justify-content: center; gap: 28px; background: #F4FAFC }
.cover { background: linear-gradient(160deg, #0B5F7E, #209CCB); color: #fff }
.eyebrow { font: 700 30px/1 "IBM Plex Mono", ui-monospace, monospace; letter-spacing: .08em; text-transform: uppercase; color: #0B5F7E }
.cover .eyebrow { color: #D6F1FA }
h1 { font-size: 92px; line-height: 1.05; font-weight: 800 }
h2 { font-size: 64px; line-height: 1.12; font-weight: 800; color: #0B5F7E }
.cover h2 { color: #fff }
.lead { font-size: 44px; font-weight: 600 }
.why-label { font: 700 26px/1 "IBM Plex Mono", ui-monospace, monospace; text-transform: uppercase; letter-spacing: .08em; color: #209CCB; margin-top: 16px }
.why { font-size: 42px; line-height: 1.35 }
.src, .small { font-size: 28px; opacity: .8 }
footer { position: absolute; left: 90px; right: 90px; bottom: 60px; display: flex; justify-content: space-between; font-size: 26px; opacity: .75 }
</style></head><body>${slides}</body></html>`;

const outDir = resolve(outArg ?? "weekly-pack");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "carousel.html"), html);

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  try { // ESM ignores NODE_PATH, so also look in the global modules folder (where the Claude workspace installs it)
    const { createRequire } = await import("node:module");
    const { execSync } = await import("node:child_process");
    chromium = createRequire(join(execSync("npm root -g").toString().trim(), "x.js"))("playwright").chromium;
  } catch { console.error("Playwright is not installed. In the Claude workspace it is pre-installed; elsewhere run: npm i -D playwright"); process.exit(1); }
}
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.pdf({ path: join(outDir, "carousel.pdf"), width: "1080px", height: "1350px", printBackground: true });
await browser.close();

const post = [
  data.intro.trim(),
  "",
  ...items.map((it, i) => `${i + 1}. ${it.title}`),
  "",
  "The PDF has a short note on why each one matters. Links to every official post are in the first comment.",
  "Which one affects your work most?",
  "",
  "#PowerPlatform #PowerApps #CopilotStudio #PowerBI",
].join("\n");
const comment = ["Official sources:", "", ...items.map((it, i) => `${i + 1}. ${it.title}\n${it.url}`)].join("\n");
writeFileSync(join(outDir, "post.txt"), post + "\n");
writeFileSync(join(outDir, "first-comment.txt"), comment + "\n");
console.log(`Wrote ${join(outDir, "carousel.pdf")} (${total} pages) post.txt and first-comment.txt (${post.length} characters${post.length > 2800 ? ", LinkedIn allows about 3000" : ""}).`);
