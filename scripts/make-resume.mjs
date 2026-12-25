// Builds the one-page, ATS-friendly resume PDF (single column, real text, standard headings) from the content below.
// Usage: node scripts/make-resume.mjs <out.pdf> [--private]
//   default   public copy for the website: no phone number, no "open to relocation" line
//   --private full copy for job applications (adds phone and the relocation line)
// Content: src/data/resume.json (also used by /resume/ and /experience/). Edit it there, then rebuild.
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
const { certLines, publicTitle, publicSummary, fillSummary } = await import("../src/lib/resume-view.mjs");
const C = JSON.parse(rf(new URL("../src/data/certifications.json", import.meta.url), "utf8"));
const pub = (t) => (full ? t : publicSummary(publicTitle(t)));
// The phone number stays out of this public repo: it is read from resume.private.json (git-ignored), only for --private.
let phone;
if (full) {
  try { phone = JSON.parse(rf(new URL("../resume.private.json", import.meta.url), "utf8")).phone; } catch { /* handled below */ }
  if (!phone) { console.error('--private needs resume.private.json in the project folder: { "phone": "..." }'); process.exit(1); }
}
const R = {
  ...J,
  summary: pub(fillSummary(J.summary, C)),
  jobs: J.jobs.map((j) => [pub(j.title) + (j.location ? `, ${j.location}` : ""), j.period, j.points]),
  certs: certLines(C, J.extraCertLines),
  contact: [
    ["Dhaka, Bangladesh", ...(full ? [phone] : []), "srsohan014@gmail.com"].join(" | "),
    "linkedin.com/in/srsohan014 | github.com/SRS014 | srs014.github.io",
    ...(full ? ["Open to Relocation & International Roles"] : []),
  ],
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Plain black and white, standard fonts: the safest format for applicant tracking systems and printing. The /resume/ web page carries the brand colours.
// The page stays single column, plain real text, no images, so applicant tracking systems read it cleanly.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sohanur Rahman Sohan - Resume</title><style>
@page { size: A4; margin: 0 }
* { box-sizing: border-box; margin: 0 }
body { font-family: Arial, "Liberation Sans", Helvetica, sans-serif; font-size: 8.6pt; line-height: 1.3; color: #000; padding: 9mm 12mm 8mm; position: relative; -webkit-print-color-adjust: exact; print-color-adjust: exact }
b { font-weight: 700 }
h1 { text-align: center; font: 700 16pt/1.1 Arial, "Liberation Sans", sans-serif; letter-spacing: .03em; margin-top: 0 }
.c { text-align: center; color: #222 }
h2 { font: 700 9.4pt/1.2 Arial, "Liberation Sans", sans-serif; text-transform: uppercase; letter-spacing: .04em; color: #000; border-bottom: 1px solid #000; margin: 6px 0 3px; padding-bottom: 1px }
p { margin: 0 0 2px }
.row { display: flex; justify-content: space-between; gap: 12px; font-weight: 700; margin-top: 4px }
.row .d { white-space: nowrap }
ul { margin: 1px 0 0 14px; padding: 0 } li { margin: 0 0 .5px }
</style></head><body>
<h1>${R.name}</h1>
${R.contact.map((l) => `<p class="c">${esc(l)}</p>`).join("")}
<h2>Professional Summary</h2><p>${esc(R.summary)}</p>
<h2>Core Technical Skills</h2>${R.skills.map((s) => `<p><b>${esc(s.label)}:</b> ${esc(s.items)}</p>`).join("")}
<h2>Professional Experience</h2>${R.jobs.map(([t, d, b]) => `<div class="row"><span>${esc(t)}</span><span class="d">${esc(d)}</span></div><ul>${b.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}
<h2>Community &amp; Thought Leadership</h2>${R.community.map((x) => `<p>${esc(x).replace(/^(Portfolio:)/, "<b>$1</b>")}</p>`).join("")}
<h2>Certifications</h2>${R.certs.map((l) => `<p>${l.label ? `<b>${esc(l.label)}:</b> ` : ""}${esc(l.text)}</p>`).join("")}
<h2>Education</h2>${R.education.map((e) => `<div class="row" style="font-weight:400"><span><b>${esc(e.degree)}</b>, ${esc(e.school)}${e.details ? `. ${esc(e.details)}` : ""}</span><span class="d">${esc(e.period)}</span></div>`).join("")}<p><b>Languages:</b> ${esc(R.languages)}</p>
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
