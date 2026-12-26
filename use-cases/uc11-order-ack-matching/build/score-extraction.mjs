// Scores extraction outputs against samples/expected-extractions.json, field by field.
//   node build/score-extraction.mjs rules            (runs the rules-only parser)
//   node build/score-extraction.mjs <outputs.json>   (scores saved outputs, e.g. from the prompt builder)
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { parseAck } from "./rules-parser.mjs";
import { normalizePo } from "./match.mjs";

const here = (p) => new URL(p, import.meta.url);
const expected = JSON.parse(readFileSync(here("../samples/expected-extractions.json"), "utf8"));
const files = readdirSync(here("../samples/")).filter((f) => f.endsWith(".txt")).sort();
const arg = process.argv[2] ?? "rules";
const outputs = arg === "rules" ? Object.fromEntries(files.map((f) => [f, parseAck(readFileSync(here(`../samples/${f}`), "utf8"))])) : JSON.parse(readFileSync(arg, "utf8"));
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const results = {};
for (const f of files) {
  const e = expected[f], o = outputs[f] ?? {};
  const checks = { poNumber: normalizePo(o.poNumber) === e.poNumber, confirmedDelivery: o.confirmedDelivery === e.confirmedDelivery, lineCount: (o.lines ?? []).length === e.lines.length };
  checks.lines = e.lines.every(([item, q, p]) => (o.lines ?? []).some((l) => norm(l.item) === norm(item) && l.quantity === q && Math.abs(l.unitPrice - p) < 1e-9));
  results[f] = { allCorrect: Object.values(checks).every(Boolean), checks, output: o };
}
const correct = Object.values(results).filter((r) => r.allCorrect).length;
const summary = { source: arg === "rules" ? "rules-only parser (build/rules-parser.mjs)" : arg, ranAt: new Date().toISOString(), fullyCorrect: `${correct} of ${files.length}`, results };
if (arg === "rules") writeFileSync(here("../evidence/extraction-rules-parser.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ fullyCorrect: summary.fullyCorrect, perFile: Object.fromEntries(Object.entries(results).map(([f, r]) => [f, r.checks])) }, null, 1));
