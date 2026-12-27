// UC6: records a real, silent screen capture of the built pieces for the demo video.
// Shots: the solution (function + custom API), then the published canvas app
// running the nested ForAll and the Dataverse function. Writes <out>/capture-log.json and <out>/_video/*.webm.
//   PW_MODULE=... PW_PROFILE=... PP_ENV_ID=... SOLUTION_ID=... APP_ID=... node record-demo.mjs <outDir>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const { chromium } = await import(process.env.PW_MODULE ?? "playwright");
const out = process.argv[2];
mkdirSync(join(out, "_video"), { recursive: true });
const { PP_ENV_ID: ENV, SOLUTION_ID: SOL, APP_ID: APP } = process.env; // environment, SRSAllocation solution and canvas app ids
if (!ENV || !SOL || !APP) throw new Error("Set PP_ENV_ID, SOLUTION_ID and APP_ID");
const ctx = await chromium.launchPersistentContext(process.env.PW_PROFILE, { headless: true, viewport: { width: 1440, height: 900 }, recordVideo: { dir: join(out, "_video"), size: { width: 1440, height: 900 } } });
const page = ctx.pages()[0] ?? (await ctx.newPage());
ctx.on("page", (p) => { if (p !== page) p.close().catch(() => {}); }); // never record a second tab
const t0 = Date.now(), log = [];
const now = () => (Date.now() - t0) / 1000;
async function shot(name, fn) { const start = now(); try { await fn(); log.push({ name, status: "captured", start, end: now(), title: await page.title() }); } catch (e) { log.push({ name, status: "failed", start, end: now(), error: e.message.slice(0, 200) }); } }

await shot("01-solution", async () => {
  await page.goto(`https://make.powerapps.com/environments/${ENV}/solutions/${SOL}`, { waitUntil: "domcontentloaded" });
  await page.getByText("FxExpression").first().waitFor({ timeout: 90000 }); await page.waitForTimeout(12000);
});
await shot("03-app", async () => {
  await page.goto(`https://apps.powerapps.com/play/e/${ENV}/a/${APP}?hidenavbar=true`, { waitUntil: "domcontentloaded" });
  await page.frameLocator("#fullscreen-app-host").getByText("Not run yet").waitFor({ timeout: 90000 }); await page.waitForTimeout(2500);
});
const app = page.frameLocator("#fullscreen-app-host");
const label = app.getByText(/Not run yet| ms$/).first();
async function runButton(text) {
  const before = await label.innerText();
  await app.getByText(text, { exact: true }).click();
  for (let i = 0; i < 1200; i++) { const t = await label.innerText().catch(() => ""); if (/ ms$/.test(t) && t !== before) return t; await page.waitForTimeout(500); }
  throw new Error("no result");
}
let slow, fx;
await shot("04-nested", async () => { slow = await runButton("Run nested ForAll"); });
await shot("05-nested-done", async () => { await page.waitForTimeout(3000); });
await shot("06-function", async () => { fx = await runButton("Run Dataverse function"); });
await shot("07-function-done", async () => { await page.waitForTimeout(4000); });
await ctx.close();
writeFileSync(join(out, "capture-log.json"), JSON.stringify(log, null, 2));
console.log(JSON.stringify({ slow, fx, shots: log.map((l) => `${l.name}:${l.status}`) }));
