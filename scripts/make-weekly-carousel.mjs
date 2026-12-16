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
// Brand: Fusion Sky. Colours, gradients and fonts come from scripts/brand/tokens.json (a copy of the Fusion Content
// Studio brand tokens) so this stays consistent with the rest of the Fusion output. Rules followed: white canvas,
// light wash on the cover, line gradient for edges, deep-fill gradient only for small pills and gradient text,
// magenta is never text.
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const T = JSON.parse(readFileSync(join(here, "brand/tokens.json"), "utf8"));
const C = T.color, G = T.gradient;
const grad = (stops, deg = 90) => `linear-gradient(${deg}deg, ${stops.join(", ")})`;
const logoSvg = readFileSync(join(here, "brand/fusion-logo-horizontal-gradient.svg"), "utf8").replace(/ width="\d+" height="\d+"/, "");
const fonts = join(here, "../public/fonts");
const total = items.length + 2;
const B = JSON.parse(readFileSync(join(here, "brand/brand.json"), "utf8"));
// Same frame as Sohan's one-page guides: logo and tagline on top, byline and links at the bottom.
const head = `<header><span class="logo">${logoSvg}</span><span class="dot"></span><span class="tag">${esc(B.tagline)}</span><span class="chip">${esc(data.chip ?? "Bi-weekly")}</span></header>`;
const foot = (n) => `<footer><span><b>${esc(B.author)}</b> · ${esc(B.designation)}</span><span class="r">in/${esc(B.linkedin_short)} · srs014.github.io · ${n}/${total}</span></footer>`;
const slide = (inner, cls = "") => `<section class="s ${cls}"><i class="edge"></i>${head}${inner}</section>`;
const titleParts = ["Power Platform and AI:", "what changed"];
const slides = [
  slide(`<p class="pill">${esc(data.period ?? "Last 2 weeks")}</p><h1>${titleParts[0]} <em>${titleParts[1]}</em></h1><p class="lead">${esc(data.weekLabel)}</p><p class="muted">${items.length} updates worth your time</p>${foot(1)}`, "cover"),
  ...items.map((it, i) => slide(`<p class="pill">Update ${i + 1} of ${items.length}</p><h2>${esc(it.title)}</h2><div class="why"><p class="why-label">Why it matters</p><p class="why-text">${esc(it.why)}</p></div><p class="muted">Source: ${esc(it.source)}</p>${foot(i + 2)}`)),
  slide(`<h2>Want the <em>links?</em></h2><p class="why-text">Every item links to the official Microsoft post in the first comment. More of my work is on my site.</p><p class="lead">srs014.github.io</p><p class="muted">Follow for the next one. Tell me what I missed.</p>${foot(total)}`, "cover"),
].join("\n");

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Manrope; font-weight: 700; src: url("file://${fonts}/manrope-700.woff2") }
@font-face { font-family: Manrope; font-weight: 800; src: url("file://${fonts}/manrope-800.woff2") }
@font-face { font-family: Inter; font-weight: 400; src: url("file://${fonts}/inter-400.woff2") }
@font-face { font-family: Inter; font-weight: 600; src: url("file://${fonts}/inter-600.woff2") }
@page { size: 1080px 1350px; margin: 0 }
* { box-sizing: border-box; margin: 0 }
body { font-family: Inter, system-ui, sans-serif; color: ${C.text}; -webkit-print-color-adjust: exact; print-color-adjust: exact }
.s { width: 1080px; height: 1350px; padding: 170px 96px 160px; position: relative; page-break-after: always; display: flex; flex-direction: column; justify-content: center; gap: 34px; background: ${C.surface}; overflow: hidden }
.cover { background: ${grad(G.page, 160)} }
.edge { position: absolute; left: 0; right: 0; top: 0; height: 14px; background: ${grad(G.sky)} }
.pill { align-self: flex-start; font: 700 26px/1 Manrope, sans-serif; letter-spacing: .04em; text-transform: uppercase; color: #fff; padding: 14px 26px; border-radius: 999px; background: ${grad(G.sky_fill)} }
h1 { font: 800 100px/1.04 Manrope, sans-serif; letter-spacing: -.02em }
h2 { font: 800 62px/1.12 Manrope, sans-serif; letter-spacing: -.01em }
em { font-style: normal; display: inline-block; padding: 0 .04em .12em; margin: 0 -.04em -.12em; background: ${grad(G.sky_fill)}; -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: transparent }
.lead { font: 700 44px/1.2 Manrope, sans-serif; color: ${C.primary} }
.muted { font-size: 28px; color: ${C.text_muted} }
.why { background: ${C.background}; border-radius: 20px; padding: 40px 44px 40px 52px; position: relative; border: 2px solid ${C.border} }
.why::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 12px; border-radius: 20px 0 0 20px; background: ${grad(G.sky, 180)} }
.why-label { font: 700 24px/1 Manrope, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: ${C.primary}; margin-bottom: 16px }
.why-text { font-size: 40px; line-height: 1.38 }
header { position: absolute; left: 72px; right: 72px; top: 50px; display: flex; align-items: center; gap: 14px; font-size: 21px; white-space: nowrap; color: ${C.text_muted} }
header .logo svg { height: 50px; width: auto; display: block }
header .dot { flex: none; width: 9px; height: 9px; border-radius: 50%; background: ${C.primary} }
header .chip { margin-left: auto; font: 700 20px/1 Manrope, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: ${C.primary}; border: 2px solid ${C.border}; background: ${C.surface}; border-radius: 999px; padding: 11px 18px }
footer { position: absolute; left: 72px; right: 72px; bottom: 44px; padding-top: 22px; display: flex; justify-content: space-between; align-items: center; gap: 14px; font-size: 18px; white-space: nowrap; color: ${C.text_muted} }
footer::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: ${grad(G.sky)} }
footer b { color: ${C.text}; font-weight: 600 }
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
await page.goto("file://" + join(outDir, "carousel.html"), { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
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
  data.hashtags ?? "#PowerPlatform #PowerApps #CopilotStudio #PowerBI",
].join("\n");
const comment = ["Official sources:", "", ...items.map((it, i) => `${i + 1}. ${it.title}\n${it.url}`)].join("\n");
writeFileSync(join(outDir, "post.txt"), post + "\n");
writeFileSync(join(outDir, "first-comment.txt"), comment + "\n");
console.log(`Wrote ${join(outDir, "carousel.pdf")} (${total} pages) post.txt and first-comment.txt (${post.length} characters${post.length > 2800 ? ", LinkedIn allows about 3000" : ""}).`);
