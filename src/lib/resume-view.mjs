// Shared by the /resume/ and /experience/ pages and scripts/make-resume.mjs, so the web page and the PDF always match.
// Inputs: src/data/resume.json and src/data/certifications.json (both edited in /admin/).

const time = (d) => { const t = Date.parse(d); return Number.isNaN(t) ? 0 : t; };
const levelOrder = { Expert: 0, Associate: 1, Specialty: 2, Fundamentals: 3 };
const short = (name) => name.replace(/^Microsoft( 365)? Certified: /, "");

/** Certification lines for the resume, built from the certifications data. Expired ones are left out. */
export function certLines(C, extra = [], now = new Date()) {
  const active = C.active.filter((c) => !c.expires || time(c.expires) >= now.getTime());
  const sort = (a, b) => levelOrder[a.level] - levelOrder[b.level] || time(b.earned) - time(a.earned);
  const byIssuer = new Map();
  for (const c of [...active].sort(sort)) {
    const issuer = c.issuer ?? "Microsoft";
    if (!byIssuer.has(issuer)) byIssuer.set(issuer, []);
    byIssuer.get(issuer).push(`${c.exam} ${short(c.name)}`);
  }
  const lines = [...byIssuer].map(([issuer, items]) => ({ label: issuer === "Microsoft" ? "Microsoft Certified" : issuer, text: items.join(" | ") }));
  const other = (C.otherCredentials ?? []).sort((a, b) => time(b.earned) - time(a.earned)).map((o) => `${o.name} (${o.issuer})`);
  if (other.length) lines.push({ label: "Other certificates", text: other.join(" | ") });
  for (const x of extra) { const [label, ...rest] = x.split(": "); lines.push(rest.length ? { label, text: rest.join(": ") } : { label: "", text: x }); }
  return lines;
}

/** The public copy drops the "Team Lead" title; the private (application) copy keeps it. */
export const publicTitle = (t) => t.replace(" — Team Lead", "");
export const publicSummary = (s) => s.replace("Developer and Team Lead", "Developer");

/** Fills {certCount} in the summary with the number of active certifications, so the summary never goes stale. */
export function fillSummary(summary, C, now = new Date()) {
  const n = C.active.filter((c) => !c.expires || time(c.expires) >= now.getTime()).length;
  return summary.replace("{certCount}", String(n));
}
