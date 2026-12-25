// Real screen captures for the case studies: opens a signed-in browser profile, visits each page
// in a shot list, saves a PNG per shot, and (with --video) records the whole run as WebM.
// Never types credentials: if a page lands on a sign-in screen, the shot is marked "needs sign-in".
//
//   node capture.mjs shots.json <outDir> [--video]
// shots.json: [{ "name": "solution", "url": "...", "wait": 12000, "click": ["text" | "/regex/", ...], "fill": [{ "placeholder": "regex", "text": "..." }], "hide": ["css", ...], "scrollTo": "selector" }]
// PW_PROFILE: persistent Chromium profile (git-ignored, outside this repo). PW_MODULE: path to playwright/index.mjs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [shotsFile, outDir] = process.argv.slice(2);
const video = process.argv.includes("--video");
const { chromium } = await import(pathToFileURL(process.env.PW_MODULE).href);
mkdirSync(outDir, { recursive: true });
const shots = JSON.parse(readFileSync(shotsFile, "utf8"));
const ctx = await chromium.launchPersistentContext(process.env.PW_PROFILE, {
  headless: true, viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1,
  ...(video ? { recordVideo: { dir: join(outDir, "_video"), size: { width: 1440, height: 900 } } } : {}),
});
const page = ctx.pages()[0] ?? (await ctx.newPage());
const log = [];
const t0 = Date.now();
for (const s of shots) {
  const start = (Date.now() - t0) / 1000;
  try {
    if (s.url) await page.goto(s.url, { waitUntil: "domcontentloaded", timeout: 90000 });
    for (const text of s.click ?? []) {
      // "/regex/" matches by pattern; anything else is exact text.
      const loc = text.startsWith("/") ? page.getByText(new RegExp(text.slice(1, -1))) : page.getByText(text, { exact: true });
      await loc.first().click({ timeout: 60000 });
      await page.waitForTimeout(2500);
    }
    for (const f of s.fill ?? []) {
      await page.getByPlaceholder(new RegExp(f.placeholder)).first().fill(f.text, { timeout: 30000 });
      await page.keyboard.press("Enter");
    }
    await page.waitForTimeout(s.wait ?? 10000);
    // Optional: bring an element into view (any Playwright selector), then settle.
    if (s.scrollTo) {
      await page.locator(s.scrollTo).first().evaluate((el) => el.scrollIntoView({ block: "center" })).catch(() => {});
      await page.waitForTimeout(1500);
    }
    if (/login\.microsoftonline|Sign in to your account/i.test(page.url() + (await page.title()))) {
      log.push({ name: s.name, status: "needs sign-in", url: s.url });
      continue;
    }
    for (const css of s.hide ?? []) await page.locator(css).evaluateAll((els) => els.forEach((e) => (e.style.visibility = "hidden"))).catch(() => {});
    await page.screenshot({ path: join(outDir, `${s.name}.png`) });
    log.push({ name: s.name, status: "captured", start, end: (Date.now() - t0) / 1000, title: await page.title() });
  } catch (e) {
    log.push({ name: s.name, status: "error", error: e.message.slice(0, 160) });
  }
}
const vid = page.video();
await ctx.close();
if (vid) log.push({ video: await vid.path() });
writeFileSync(join(outDir, "capture-log.json"), JSON.stringify(log, null, 2));
console.log(log.map((l) => `${l.name ?? "video"}: ${l.status ?? l.video}${l.error ? " " + l.error : ""}`).join("\n"));
