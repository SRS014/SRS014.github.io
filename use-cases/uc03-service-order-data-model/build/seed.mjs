// UC3: checks the columns against schema.json (step 3 pass check), loads sample-data.json
// (step 4), and records row counts. Dates are offsets from the build date.
// "other" owner = an owner team, "Corvane Field Team", with a small role on the four tables,
// so no person needs a new role.
//
//   DATAVERSE_URL=... node build/seed.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";
import { addRoleToTeam, ensureOwnerTeam, ensureRole, tablePrivileges } from "../../tools/security.mjs";

const here = (p) => new URL(p, import.meta.url);
const schema = JSON.parse(readFileSync(here("../schema.json"), "utf8"));
const data = JSON.parse(readFileSync(here("../sample-data.json"), "utf8"));
const OPT = 10577 * 10000;
const opt = (table, col, text) => OPT + schema.tables.find((t) => t.logicalName === table).columns.find((c) => c.name === col).options.indexOf(text);

const { api, url } = await connect();
const tables = schema.tables.map((t) => t.logicalName);
const roleId = await ensureRole(api, {
  name: "SRS SO Field Team (UC3 sample owner)", solution: schema.solution,
  description: "Lets the UC3 owner team own sample rows. Basic depth on the four UC3 tables.",
  privileges: [...tablePrivileges(tables, ["Create", "Read", "Write", "Append", "AppendTo", "Assign"], "user"), { name: "prvReadAccount", depth: "org" }, { name: "prvAppendToAccount", depth: "org" }],
});
const teamId = await ensureOwnerTeam(api, { name: "Corvane Field Team", description: "UC3 owner team for sample orders that the builder does not own." });
await addRoleToTeam(api, url, teamId, roleId);

// --- Step 3 pass check: every schema column is in the metadata ---
const metaCheck = {};
for (const t of schema.tables) {
  const attrs = (await api("GET", `EntityDefinitions(LogicalName='${t.logicalName}')/Attributes?$select=LogicalName,AttributeType`)).value;
  const names = new Set(attrs.map((a) => a.LogicalName));
  metaCheck[t.logicalName] = t.columns.map((c) => ({ column: c.name, type: c.type, present: names.has(c.name) }));
}
const missing = Object.values(metaCheck).flat().filter((c) => !c.present);
writeFileSync(here("../evidence/metadata-check.json"), JSON.stringify({ checkedAt: new Date().toISOString(), missing: missing.length, tables: metaCheck }, null, 2));
console.log(`metadata check: ${missing.length} missing column(s)`);

// --- Step 4: sample data ---
// Rows marked endsThisMonth in sample-data.json must end in the build month, so the hard query
// always has its rows. If the sample offset would land in the next month, it is moved to the last
// day of this month, and each move is recorded in row-counts.json. Works on any build date.
const buildDate = new Date();
const today = new Date(Date.UTC(buildDate.getFullYear(), buildDate.getMonth(), buildDate.getDate()));
const daysLeft = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0)).getUTCDate() - today.getUTCDate();
const day = (offset) => { const d = new Date(today); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10); };
const offsetAdjust = {};
const fitMonth = (key, row, field) => {
  if (!row.endsThisMonth || row[field] <= daysLeft) return row[field];
  offsetAdjust[key] = { [field]: daysLeft, sampleValue: row[field] };
  return daysLeft;
};

const existing = (await api("GET", "srs_serviceorders?$select=srs_title&$top=50")).value;
if (existing.length) throw new Error(`Already seeded (${existing.length} orders). Delete them first to re-run.`);

const accounts = {};
for (const name of data.accounts) {
  const found = (await api("GET", `accounts?$select=accountid&$filter=name eq '${name}'`)).value[0];
  accounts[name] = found?.accountid ?? (await api("POST", "accounts", { name }))["@entityId"];
}
const orders = {};
for (const o of data.serviceOrders) {
  const id = (await api("POST", "srs_serviceorders", {
    srs_title: o.title, srs_status: opt("srs_serviceorder", "srs_status", o.status), srs_contractvalue: o.contractValue,
    "srs_customer@odata.bind": `/accounts(${accounts[o.customer]})`,
    ...(o.status !== "Draft" ? { srs_submittedon: day(-30) } : {}),
  }))["@entityId"];
  if (o.owner === "other") await api("PATCH", `srs_serviceorders(${id})`, { "ownerid@odata.bind": `/teams(${teamId})` });
  orders[o.key] = id;
}
const slas = {};
const perOrder = {};
const slaLog = [];
for (const s of data.slas) {
  const n = (perOrder[s.order] = (perOrder[s.order] ?? -1) + 1);
  const endOffset = fitMonth(`${s.order}:${n}`, s, "endOffset");
  const id = (await api("POST", "srs_slas", {
    srs_startdate: day(s.startOffset), srs_enddate: day(endOffset), srs_status: opt("srs_sla", "srs_status", s.status),
    "srs_serviceorder@odata.bind": `/srs_serviceorders(${orders[s.order]})`,
  }))["@entityId"];
  slas[`${s.order}:${n}`] = id;
  slaLog.push({ order: s.order, index: n, start: day(s.startOffset), end: day(endOffset), adjusted: endOffset !== s.endOffset });
}
const slaKey = { "SO5 second SLA": "SO5:1", "SO1 first SLA": "SO1:0" };
const terms = [];
for (const [i, t] of data.terminations.entries()) {
  terms.push((await api("POST", "srs_terminationrequests", {
    srs_name: `Termination ${i + 1}: ${t.sla}`, srs_reason: t.reason, srs_requestedend: day(fitMonth(`termination:${t.sla}`, t, "requestedEndOffset")),
    srs_status: opt("srs_terminationrequest", "srs_status", t.status), "srs_sla@odata.bind": `/srs_slas(${slas[slaKey[t.sla]]})`,
  }))["@entityId"]);
}
for (const t of data.tasks) {
  const target = t.for.startsWith("termination")
    ? { "srs_terminationrequest@odata.bind": `/srs_terminationrequests(${terms[Number(t.for.split(" ")[1]) - 1]})` }
    : { "srs_serviceorder@odata.bind": `/srs_serviceorders(${orders[t.for]})` };
  await api("POST", "srs_approvaltasks", {
    srs_name: `${t.type}: ${t.for}`, srs_tasktype: opt("srs_approvaltask", "srs_tasktype", t.type),
    srs_outcome: opt("srs_approvaltask", "srs_outcome", t.outcome), ...target,
  });
}

const count = async (set, filter = "") => (await api("GET", `${set}?$select=createdon${filter}`)).value.length;
const counts = {
  accounts: (await api("GET", `accounts?$select=name&$filter=${data.accounts.map((a) => `name eq '${a}'`).join(" or ")}`)).value.length,
  serviceOrders: await count("srs_serviceorders"), slas: await count("srs_slas"),
  terminations: await count("srs_terminationrequests"), tasks: await count("srs_approvaltasks"),
};
const expected = { accounts: 3, serviceOrders: 5, slas: 8, terminations: 2, tasks: 6 };
const pass = Object.keys(expected).every((k) => counts[k] === expected[k]);
writeFileSync(here("../evidence/row-counts.json"), JSON.stringify({ seededAt: new Date().toISOString(), buildDate: day(0), daysLeftInMonth: daysLeft, expected, counts, pass, offsetAdjustments: offsetAdjust, slas: slaLog }, null, 2));
console.log(`row counts ${pass ? "PASS" : "FAIL"}:`, counts);
