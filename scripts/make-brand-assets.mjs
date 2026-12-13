// Builds every raster brand asset from the SVG marks in scripts/brand/:
//   public/favicon.svg, favicon-32.png, favicon.ico (16/32/48), apple-touch-icon.png (180), icon-512.png,
//   public/og-image.png (1200x630 social preview), and brand-kit/ PNGs for LinkedIn, GitHub and email signatures.
// Usage: node scripts/make-brand-assets.mjs   (needs Playwright with Chromium; Python Pillow for the .ico)
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, execSync } from "node:child_process";

const root = fileURLToPath(new URL("..", import.meta.url));
const brand = join(root, "scripts/brand"), pub = join(root, "public"), kit = join(root, "brand-kit");
mkdirSync(kit, { recursive: true });
const svg = (n) => readFileSync(join(brand, n), "utf8");
const b64 = (s) => Buffer.from(s).toString("base64");
const font = (n) => readFileSync(join(pub, "fonts", n)).toString("base64");

let chromium;
try { ({ chromium } = await import("playwright")); } catch {
  const { createRequire } = await import("node:module");
  chromium = createRequire(join(execSync("npm root -g").toString().trim(), "x.js"))("playwright").chromium;
}
const browser = await chromium.launch();
async function shot(html, w, h, out, transparent = true) {
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<!doctype html><html><head><style>html,body{margin:0;background:transparent}</style></head><body>${html}</body></html>`);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: out, omitBackground: transparent });
  await p.close();
}
const img = (s, size) => `<img src="data:image/svg+xml;base64,${b64(s)}" width="${size}" height="${size}" style="display:block">`;

copyFileSync(join(brand, "sohan-mark.svg"), join(pub, "favicon.svg"));
copyFileSync(join(brand, "sohan-mark.svg"), join(pub, "images/sohan-mark.svg"));
await shot(img(svg("sohan-mark.svg"), 32), 32, 32, join(pub, "favicon-32.png"));
for (const s of [16, 32, 48]) await shot(img(svg("sohan-mark.svg"), s), s, s, join(kit, `favicon-${s}.png`));
await shot(img(svg("sohan-mark-square.svg"), 180), 180, 180, join(pub, "apple-touch-icon.png"), false);
await shot(img(svg("sohan-mark-square.svg"), 512), 512, 512, join(pub, "icon-512.png"), false);
// Brand kit: avatar (square, LinkedIn/GitHub crop it to a circle), transparent mark, mono mark.
await shot(img(svg("sohan-mark-square.svg"), 800), 800, 800, join(kit, "sohan-avatar-800.png"), false);
await shot(img(svg("sohan-mark.svg"), 1024), 1024, 1024, join(kit, "sohan-mark-1024.png"));
await shot(`<div style="background:#0F2530;padding:64px">${img(svg("sohan-mark-mono.svg"), 512)}</div>`, 640, 640, join(kit, "sohan-mark-mono-on-dark.png"), false);
for (const n of ["sohan-mark.svg", "sohan-mark-mono.svg", "sohan-mark-square.svg"]) copyFileSync(join(brand, n), join(kit, n));
// Lockup for email signatures and slides.
const faces = `@font-face{font-family:Manrope;font-weight:700;src:url(data:font/woff2;base64,${font("manrope-700.woff2")})}@font-face{font-family:Manrope;font-weight:800;src:url(data:font/woff2;base64,${font("manrope-800.woff2")})}@font-face{font-family:Inter;font-weight:400;src:url(data:font/woff2;base64,${font("inter-400.woff2")})}`;
await shot(`<style>${faces}</style><div style="display:flex;align-items:center;gap:28px;padding:24px 32px;width:max-content">${img(svg("sohan-mark.svg"), 120)}<div><div style="font:700 72px/1 Manrope;color:#0F2530;letter-spacing:-.01em">Sohan</div><div style="font:400 26px/1.3 Inter;color:#51646E;margin-top:8px">Power Platform Developer &amp; Solution Builder</div></div></div>`, 900, 170, join(kit, "sohan-lockup.png"));

// Social preview image.
const tokens = readFileSync(join(root, "src/styles/tokens.css"), "utf8");
await shot(`<style>${tokens}${faces}@font-face{font-family:Inter;font-weight:600;src:url(data:font/woff2;base64,${font("inter-600.woff2")})}
.og{width:1200px;height:630px;box-sizing:border-box;background:var(--gradient-sky-wash);position:relative;font-family:Inter;color:var(--color-text);padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between}
.og::before{content:"";position:absolute;left:0;right:0;top:0;height:12px;background:var(--gradient-sky)}
.brand{display:flex;align-items:center;gap:18px;font-family:Manrope;font-weight:800;font-size:44px}
h1{margin:0;font-family:Manrope;font-weight:800;font-size:84px;line-height:1.02;letter-spacing:-.02em}
.g{background:var(--gradient-sky-fill);-webkit-background-clip:text;background-clip:text;color:transparent}
.d{font-family:Manrope;font-weight:700;font-size:32px;color:var(--color-primary);margin-top:18px}.u{font-size:24px;color:var(--color-text-muted)}</style>
<div class="og"><div class="brand">${img(svg("sohan-mark.svg"), 68)}Sohan</div><div><h1>Think deeper.<br><span class="g">Build smarter.</span></h1>
<div class="d">Power Platform Developer &amp; Solution Builder</div></div><div class="u">srs014.github.io · Sohanur Rahman Sohan · Dhaka, Bangladesh</div></div>`, 1200, 630, join(pub, "og-image.png"), false);
await browser.close();

execFileSync("python3", ["-c", `from PIL import Image
ims=[Image.open('${kit}/favicon-%d.png'%s).convert('RGBA') for s in (48,32,16)]
ims[0].save('${pub}/favicon.ico',sizes=[(16,16),(32,32),(48,48)],append_images=ims[1:])`]);
console.log("Wrote favicons, app icons, og-image.png and brand-kit/");
