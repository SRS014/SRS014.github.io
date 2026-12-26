// UC11 step 3: applies the matching rules (build/match.mjs, rules.json) to each acknowledgment and writes an
// srs_acknowledgment row and an srs_matchoutcome row to Dataverse. This script stands in for the cloud flow,
// which wasn't built (see evidence/build-results.md). Extractions come from the prompt builder test outputs.
//
//   DATAVERSE_URL=... node run-matching.mjs [extractions.json]
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";
import { matchAck, normalizePo } from "./match.mjs";
import { parseAck } from "./rules-parser.mjs";

const here = (p) => new URL(p, import.meta.url);
const rules = JSON.parse(readFileSync(here("../rules.json"), "utf8"));
const RULES_VERSION = `qty exact; price ±${rules.tolerances.unitPricePercent}%; late ≤${rules.tolerances.deliveryDaysLate} days`;
const extractions = JSON.parse(readFileSync(process.argv[2] ?? here("../evidence/extraction-prompt-outputs.json"), "utf8"));
const files = readdirSync(here("../samples/")).filter((f) => f.endsWith(".txt")).sort();
const OPT = 105770000;

const { api } = await connect();
const loadPo = async (n) => {
  const p = (await api("GET", `srs_purchaseorders?$select=srs_purchaseorderid,srs_ponumber,srs_requesteddelivery&$filter=srs_ponumber eq '${n}'`)).value[0];
  if (!p) return null;
  const lines = (await api("GET", `srs_polines?$select=srs_item,srs_quantity,srs_unitprice&$filter=_srs_purchaseorder_value eq ${p.srs_purchaseorderid}&$orderby=srs_linenumber`)).value;
  return { id: p.srs_purchaseorderid, poNumber: p.srs_ponumber, requestedDelivery: p.srs_requesteddelivery, lines: lines.map((l) => ({ item: l.srs_item, quantity: Number(l.srs_quantity), unitPrice: Number(l.srs_unitprice) })) };
};

const report = { ranAt: new Date().toISOString(), rulesVersion: RULES_VERSION, ai: {}, rulesParserForComparison: {} };
for (const f of files) {
  const ext = extractions[f];
  const po = await loadPo(normalizePo(ext?.poNumber));
  const result = matchAck(ext, po, rules.tolerances);
  report.ai[f] = result;
  // Idempotent: one acknowledgment row and one outcome row per file name.
  const name = `${f} (AI prompt)`;
  if (!(await api("GET", `srs_acknowledgments?$select=srs_acknowledgmentid&$filter=srs_name eq '${name}'`)).value.length) {
    const ackId = (await api("POST", "srs_acknowledgments", { srs_name: name, srs_rawtext: readFileSync(here(`../samples/${f}`), "utf8"), srs_extraction: JSON.stringify(ext), srs_extractionsource: OPT + 1,
      ...(po ? { "srs_purchaseorder@odata.bind": `/srs_purchaseorders(${po.id})` } : {}) }))["@entityId"];
    await api("POST", "srs_matchoutcomes", { srs_name: `${f}: ${result.outcome}`, srs_outcome: OPT + (result.outcome === "Match" ? 0 : 1), srs_reasons: result.reasons.join("\n") || "All lines within tolerance", srs_rulesversion: RULES_VERSION,
      "srs_acknowledgment@odata.bind": `/srs_acknowledgments(${ackId})` });
  }
  // For comparison only (not written): the same rules on the rules-only parser's output.
  const rp = parseAck(readFileSync(here(`../samples/${f}`), "utf8"));
  report.rulesParserForComparison[f] = matchAck(rp, await loadPo(normalizePo(rp.poNumber)), rules.tolerances).outcome;
}
// Read back what Dataverse now holds.
const rows = (await api("GET", "srs_matchoutcomes?$select=srs_name,srs_reasons&$orderby=srs_name", undefined, { headers: { Prefer: 'odata.include-annotations="OData.Community.Display.V1.FormattedValue"' } })).value;
report.dataverse = rows.map((r) => ({ name: r.srs_name, reasons: r.srs_reasons }));
const expected = { "ack-01-clean.txt": "Match", "ack-02-clean.txt": "Match", "ack-03-price.txt": "Exception", "ack-04-date.txt": "Exception", "ack-05-messy.txt": "Match" };
report.pass = Object.entries(expected).every(([f, o]) => report.ai[f].outcome === o) && rows.length === 5;
report.summary = `${Object.values(report.ai).filter((r) => r.outcome === "Match").length} matches, ${Object.values(report.ai).filter((r) => r.outcome === "Exception").length} exceptions`;
writeFileSync(here("../evidence/matching-run.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ summary: report.summary, pass: report.pass, ai: Object.fromEntries(Object.entries(report.ai).map(([f, r]) => [f, `${r.outcome}${r.reasons.length ? ": " + r.reasons.join("; ") : ""}`])), rulesParser: report.rulesParserForComparison }, null, 1));
