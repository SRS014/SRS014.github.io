// Builds the one-page, ATS-friendly resume PDF (single column, real text, standard headings) from the content below.
// Usage: node scripts/make-resume.mjs <out.pdf> [--private]
//   default   public copy for the website: no phone number, no "open to relocation" line
//   --private full copy for job applications (adds phone and the relocation line)
// The content is Sohan's own resume text (2026-12 one-page A4 version). Edit it here, then rebuild.
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [out, flag] = process.argv.slice(2);
if (!out) { console.error("Usage: node scripts/make-resume.mjs <out.pdf> [--private]"); process.exit(1); }
const full = flag === "--private";

// One source of truth: src/data/resume.json also feeds the /resume/ page, so the page and the PDF can never differ.
import { readFileSync as rf } from "node:fs";
const J = JSON.parse(rf(new URL("../src/data/resume.json", import.meta.url), "utf8"));
// Public copy shows the site designation ("Power Platform Developer"); the private copy keeps the exact job title.
const pub = (t) => (full ? t : t.replace(" — Team Lead", "").replace("Developer and Team Lead", "Developer"));
const R = {
  ...J,
  summary: pub(J.summary),
  jobs: J.jobs.map(([t, d, b]) => [pub(t), d, b]),
  contact: [
    ["Dhaka, Bangladesh", ...(full ? ["+880 1773-008535"] : []), "srsohan014@gmail.com"].join(" | "),
    "linkedin.com/in/srsohan014 | github.com/SRS014 | srs014.github.io",
    ...(full ? ["Open to Relocation & International Roles"] : []),
  ],
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Fusion Sky brand (scripts/brand/tokens.json): Manrope headings, Inter body, primary-blue section heads, line gradient at the top.
// The page stays single column, plain real text, no images, so applicant tracking systems read it cleanly.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const T = JSON.parse(readFileSync(join(here, "brand/tokens.json"), "utf8"));
const C = T.color, G = T.gradient;
const fonts = join(here, "../public/fonts");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sohanur Rahman Sohan - Resume</title><style>
@font-face { font-family: Manrope; font-weight: 700; src: url("file://${fonts}/manrope-700.woff2") }
@font-face { font-family: Manrope; font-weight: 800; src: url("file://${fonts}/manrope-800.woff2") }
@font-face { font-family: Inter; font-weight: 400; src: url("file://${fonts}/inter-400.woff2") }
@font-face { font-family: Inter; font-weight: 600; src: url("file://${fonts}/inter-600.woff2") }
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0 }
body { font-family: Inter, Arial, sans-serif; font-size: 8.5pt; line-height: 1.3; color: ${C.text}; padding: 9mm 12mm 8mm; position: relative; -webkit-print-color-adjust: exact; print-color-adjust: exact }
body::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2.2mm; background: linear-gradient(90deg, ${G.sky.join(", ")}) }
b { font-weight: 600 }
h1 { text-align: center; font: 800 16pt/1.1 Manrope, Arial, sans-serif; letter-spacing: .03em; margin-top: 2mm }
.c { text-align: center; color: ${C.text_muted} }
h2 { font: 700 9.2pt/1.2 Manrope, Arial, sans-serif; text-transform: uppercase; letter-spacing: .04em; color: ${C.primary}; border-bottom: 1.2px solid ${C.secondary}; margin: 6px 0 3px; padding-bottom: 1px }
p { margin: 0 0 2px }
.row { display: flex; justify-content: space-between; gap: 12px; font-weight: 600; margin-top: 4px }
.row .d { color: ${C.primary}; white-space: nowrap }
ul { margin: 1px 0 0 14px; padding: 0 } li { margin: 0 0 .5px }
</style></head><body>
<h1>${R.name}</h1>
${R.contact.map((l) => `<p class="c">${esc(l)}</p>`).join("")}
<h2>Professional Summary</h2><p>${esc(R.summary)}</p>
<h2>Core Technical Skills</h2>${R.skills.map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(v)}</p>`).join("")}
<h2>Professional Experience</h2>${R.jobs.map(([t, d, b]) => `<div class="row"><span>${esc(t)}</span><span class="d">${esc(d)}</span></div><ul>${b.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}
<h2>Community &amp; Thought Leadership</h2>${R.community.map((x) => `<p>${x.startsWith("<b>") ? x.replace(/&/g, "&amp;") : esc(x)}</p>`).join("")}
<h2>Certifications</h2>${R.certs.map((x) => `<p>${x.replace(/&/g, "&amp;")}</p>`).join("")}
<h2>Education</h2>${R.education.map(([t, d]) => `<div class="row" style="font-weight:400"><span>${t}</span><span class="d">${d}</span></div>`).join("")}<p>${R.languages}</p>
</body></html>`;

let chromium;
try { ({ chromium } = await import("playwright")); } catch {
  const { createRequire } = await import("node:module"); const { execSync } = await import("node:child_process");
  chromium = createRequire(join(execSync("npm root -g").toString().trim(), "x.js"))("playwright").chromium;
}
const dir = mkdtempSync(join(tmpdir(), "resume-")); const f = join(dir, "r.html"); writeFileSync(f, html);
const b = await chromium.launch(); const p = await b.newPage();
await p.goto("file://" + f); await p.evaluate(() => document.fonts.ready); await p.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true }); await b.close();
console.log("Wrote", out);
