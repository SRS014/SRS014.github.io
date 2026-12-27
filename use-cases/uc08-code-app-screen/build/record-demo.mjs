// Records the published code app for the case study video: tree view, price summary, the blocked
// custom configuration, then choosing CFG-A (which writes a real srs_quoteselection row).
// Writes capture-log.json + _video/*.webm in the format make-video.mjs reads.
//   PW_MODULE=... PW_PROFILE=... PP_ENV_ID=... APP_ID=... node record-demo.mjs <outDir>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const { chromium } = await import(pathToFileURL(process.env.PW_MODULE).href);
const ctx = await chromium.launchPersistentContext(process.env.PW_PROFILE, { headless: true, viewport: { width: 1440, height: 900 },
  recordVideo: { dir: join(out, "_video"), size: { width: 1440, height: 900 } } });
const page = ctx.pages()[0] ?? (await ctx.newPage());
const t0 = Date.now(); const log = [];
const shot = async (name, fn) => { const start = (Date.now() - t0) / 1000;
  try { await fn(); await page.screenshot({ path: join(out, `${name}.png`) }); log.push({ name, status: "captured", start, end: (Date.now() - t0) / 1000 }); }
  catch (e) { log.push({ name, status: "error", error: e.message.split("\n")[0] }); } };
const app = () => page.frames().find((f) => f.url().includes("environment.api"));
await shot("01-tree", async () => {
  await page.goto(`https://apps.powerapps.com/play/e/${process.env.PP_ENV_ID}/app/${process.env.APP_ID}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(30000); await app().getByText("Component tree").first().waitFor(); await page.waitForTimeout(2000);
});
await shot("02-summary", async () => { await app().getByRole("tab", { name: "Price summary" }).click(); await page.waitForTimeout(3000); });
await shot("03-custom-blocked", async () => { await app().getByRole("button", { name: /CFG-B/ }).first().click();
  await app().getByRole("tab", { name: "Component tree" }).click(); await page.waitForTimeout(3500); });
await shot("04-saved", async () => { await app().getByRole("button", { name: /CFG-A/ }).first().click(); await page.waitForTimeout(1500);
  await app().getByRole("button", { name: "Choose CFG-A" }).click(); await app().getByText(/Saved CFG-A|Save failed/).waitFor({ timeout: 30000 }); await page.waitForTimeout(3500); });
await ctx.close();
log.push({ video: join(out, "_video") });
writeFileSync(join(out, "capture-log.json"), JSON.stringify(log, null, 2));
console.log(log.map((l) => `${l.name ?? "video"}: ${l.status ?? ""} ${l.error ?? ""}`).join("\n"));
