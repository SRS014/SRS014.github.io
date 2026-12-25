// Renders the UC2 discovery guide and options memo to PDF. Run: node scripts/uc2/make-pdfs.mjs
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
let pw; try { pw = await import("playwright"); } catch { pw = createRequire(execSync("npm root -g").toString().trim() + "/")("playwright"); }
const dir = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(dir, "../../public/projects/bill-copy-options-memo");
const browser = await pw.chromium.launch();
const page = await browser.newPage();
for (const name of ["options-memo", "discovery-guide"]) {
  await page.goto("file://" + path.join(dir, name + ".html"));
  await page.pdf({ path: path.join(out, name + ".pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
  console.log("wrote", name + ".pdf");
}
// Cover: first page of the memo as an image
await page.setViewportSize({ width: 1200, height: 630 });
await page.goto("file://" + path.join(dir, "options-memo.html"));
await page.addStyleTag({ content: "body{padding:48px 64px;font-size:15px} h1{font-size:40px}" });
await page.screenshot({ path: path.join(out, "cover.png") });
await browser.close();
