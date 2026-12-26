// Runs one step against the browser-server: node step.mjs <snippet.mjs> [shot.png]
// The snippet default-exports async ({ page, context }) => any; its return value is printed.
import { pathToFileURL } from "node:url";
const { chromium } = await import(process.env.PW_MODULE ?? "playwright");
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${process.env.CDP_PORT ?? 9334}`);
const context = browser.contexts()[0];
const page = context.pages()[0] ?? (await context.newPage());
try {
  const fn = (await import(pathToFileURL(process.argv[2]).href + `?t=${Date.now()}`)).default;
  const out = await fn({ page, context });
  if (out !== undefined) console.log(typeof out === "string" ? out : JSON.stringify(out, null, 1));
} catch (e) { console.log("ERROR:", e.message.split("\n").slice(0, 6).join("\n")); }
if (process.argv[3]) await page.screenshot({ path: process.argv[3] });
await browser.close().catch(() => {});
