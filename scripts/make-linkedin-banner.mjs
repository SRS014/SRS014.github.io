// LinkedIn profile banner, 1584 x 396 (LinkedIn's recommended size). Output: brand-kit/linkedin-banner.png
// The bottom-left ~420 px sits behind the profile photo, so all text starts right of it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
const root = fileURLToPath(new URL("..", import.meta.url));
const f = (n) => readFileSync(join(root, "public/fonts", n)).toString("base64");
const svg = (n) => Buffer.from(readFileSync(join(root, "scripts/brand", n))).toString("base64");
const rings = Buffer.from(readFileSync(join(root, "public/images/symbol.svg"))).toString("base64");
let chromium;
try { ({ chromium } = await import("playwright")); } catch {
  const { createRequire } = await import("node:module");
  chromium = createRequire(join(execSync("npm root -g").toString().trim(), "x.js"))("playwright").chromium;
}
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Manrope;font-weight:700;src:url(data:font/woff2;base64,${f("manrope-700.woff2")})}
@font-face{font-family:Manrope;font-weight:800;src:url(data:font/woff2;base64,${f("manrope-800.woff2")})}
@font-face{font-family:Inter;font-weight:400;src:url(data:font/woff2;base64,${f("inter-400.woff2")})}
@font-face{font-family:Inter;font-weight:600;src:url(data:font/woff2;base64,${f("inter-600.woff2")})}
body{margin:0}
.b{width:1584px;height:396px;position:relative;overflow:hidden;background:linear-gradient(110deg,#E6F4FA 0%,#EDF7FB 45%,#F3ECF6 100%);font-family:Inter;color:#0F2530}
.b::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:linear-gradient(90deg,#209CCB,#742774,#E3008C)}
.mark{position:absolute;right:-40px;top:58px;width:330px;height:330px;transform:rotate(-8deg)}
.ghost{position:absolute;left:250px;top:-60px;width:240px;height:240px;opacity:.07}
.c{position:absolute;left:500px;top:66px;width:760px}
h1{margin:0;font:800 54px/1.05 Manrope;letter-spacing:-.02em}
h1 span{background:linear-gradient(90deg,#0B5F7E,#742774);-webkit-background-clip:text;background-clip:text;color:transparent}
.d{font:700 25px/1.2 Manrope;color:#0B5F7E;margin-top:12px}
.s{font:400 19px/1.4 Inter;color:#51646E;margin-top:8px}
.rule{width:110px;height:4px;border-radius:2px;background:linear-gradient(90deg,#209CCB,#E3008C);margin:20px 0 18px}
.links{display:flex;gap:56px}
.k{font:600 13px/1 Inter;letter-spacing:.12em;text-transform:uppercase;color:#742774;margin-bottom:8px;display:flex;align-items:center;gap:8px;height:18px}
.k img{width:18px;height:18px}
.v{font:700 24px/1 Manrope;color:#0B5F7E}
</style></head><body><div class="b">
<img class="mark" src="data:image/svg+xml;base64,${svg("sohan-mark.svg")}">
<div class="c"><h1>Think deeper. <span>Build smarter.</span></h1>
<div class="d">Power Platform Developer &amp; Solution Builder</div>
<div class="s">Power Apps · code apps · Copilot agents · Dataverse · Dynamics 365</div>
<div class="rule"></div>
<div class="links"><div><div class="k">Portfolio &amp; resume</div><div class="v">srs014.github.io</div></div>
<div><div class="k"><img src="data:image/svg+xml;base64,${rings}">Blog · The Fusion Platform</div><div class="v">thefusionplatform.wordpress.com</div></div></div></div>
</div></body></html>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1584, height: 396 } });
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: join(root, "brand-kit/linkedin-banner.png") });
await b.close();
console.log("Wrote brand-kit/linkedin-banner.png");
