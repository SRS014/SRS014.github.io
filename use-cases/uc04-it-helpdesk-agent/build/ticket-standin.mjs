// UC4 stand-in for build step 3. The agent can't run (see evidence/build-results.md), so this
// writes rows with the values the Open a ticket topic would set for Q9 and Q13 (shorter titles), then runs the
// Check my tickets topic's FetchXML (eq-userid) as the same user. It tests the table and the
// query, not the agent.
import { readFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";
const { api } = await connect();
const yml = readFileSync(new URL("../agent/topics/CheckMyTickets.topic.mcs.yml", import.meta.url), "utf8");
const fetchXml = yml.split("fetchXml: >-")[1].split("output:")[0].split("\n").map((l) => l.trim()).filter(Boolean).join("");
const rows = [
  { q: "Q9", srs_title: "My monitor flickers", srs_description: "My monitor flickers. Not urgent.", srs_category: 105770000, srs_urgency: 105770000, srs_status: 105770000 },
  { q: "Q13", srs_title: "প্রিন্টার কাজ করছে না", srs_description: "প্রিন্টার কাজ করছে না। জরুরি।", srs_category: 105770003, srs_urgency: 105770002, srs_status: 105770000 },
];
const out = { created: [], listed: [], checks: {} };
for (const { q, ...r } of rows) {
  const res = await api("POST", "srs_tickets", r, { headers: { Prefer: "return=representation" } });
  out.created.push({ q, ticket: res.srs_ticketnumber, title: res.srs_title, category: res.srs_category, urgency: res.srs_urgency });
}
const listed = await api("GET", `srs_tickets?fetchXml=${encodeURIComponent(fetchXml)}`, undefined,
  { headers: { Prefer: 'odata.include-annotations="OData.Community.Display.V1.FormattedValue"' } });
out.listed = listed.value.map((t) => ({ ticket: t.srs_ticketnumber, title: t.srs_title, status: t["srs_status@OData.Community.Display.V1.FormattedValue"] }));
out.checks.autonumberFormat = out.created.every((c) => /^TKT-\d{4}$/.test(c.ticket));
out.checks.q9HardwareLow = out.created[0].category === 105770000 && out.created[0].urgency === 105770000;
out.checks.q13PrinterHigh = out.created[1].category === 105770003 && out.created[1].urgency === 105770002;
out.checks.bothListed = out.created.every((c) => out.listed.some((l) => l.ticket === c.ticket));
out.pass = Object.values(out.checks).every(Boolean);
console.log(JSON.stringify(out, null, 1));
