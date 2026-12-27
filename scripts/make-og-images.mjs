// Makes a 1200x630 PNG copy of every SVG used as a cover image, for LinkedIn and other link previews.
// Run: node scripts/make-og-images.mjs
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import path from "node:path";
const covers = new Set();
for (const dir of ["src/content/posts", "src/content/case-studies"]) {
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
    const m = readFileSync(path.join(dir, f), "utf8").match(/^coverImage:\s*"?([^"\n]+\.svg)"?/m);
    if (m) covers.add(m[1]);
  }
}
const todo = [...covers].filter((c) => {
  const src = path.join("public", c), out = src.replace(/\.svg$/, ".og.png");
  return existsSync(src) && !existsSync(out);
});
// --check: exit 1 if any picture is missing. To redo one after changing its SVG, delete its .og.png (the deploy uses this to decide whether to run).
if (process.argv.includes("--check")) { console.log(todo.length ? `missing: ${todo.join(", ")}` : "all previews present"); process.exit(todo.length ? 1 : 0); }
if (!todo.length) { console.log("all previews present"); process.exit(0); }
let pw; try { pw = await import("playwright"); } catch { pw = createRequire(execSync("npm root -g").toString().trim() + "/")("playwright"); }
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of todo) {
  const src = path.join("public", c), out = src.replace(/\.svg$/, ".og.png");
  if (!existsSync(src)) { console.log("missing", c); continue; }
  const svg = readFileSync(src, "utf8");
  await page.setContent(`<html><body style="margin:0;width:1200px;height:630px;display:flex;align-items:center;justify-content:center;background:#fff">
    <img src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}" style="max-width:1140px;max-height:590px"></body></html>`);
  await page.waitForTimeout(150);
  await page.screenshot({ path: out });
  console.log("wrote", out);
}
await browser.close();
