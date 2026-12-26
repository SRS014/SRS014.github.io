// UC3 step 6: "all SLAs ending this month for orders I own" as two system views and two Web API
// queries (FetchXML and OData). Also the "Expiring" view (end date in the next 30 days), and the
// trial audit check the README asks for. Writes evidence/query-result.json and evidence/audit-check.json.
// Run after mda.mjs: it adds the two views to the "Corvane Service Orders" app, because an app that
// lists views for a table shows users only those views.
import { readFileSync, writeFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";

const here = (p) => new URL(p, import.meta.url);
const schema = JSON.parse(readFileSync(here("../schema.json"), "utf8"));
const { api } = await connect({ solution: schema.solution });
const OPT = 10577 * 10000;
const slaStatus = schema.tables.find((t) => t.logicalName === "srs_sla").columns.find((c) => c.name === "srs_status").options;
const ACTIVE = OPT + slaStatus.indexOf("Active");
const me = (await api("GET", "WhoAmI")).UserId;

const columns = ["srs_slanumber", "srs_startdate", "srs_enddate", "srs_status", "srs_serviceorder"];
const fetchMine = `<fetch><entity name="srs_sla">${columns.map((c) => `<attribute name="${c}"/>`).join("")}<attribute name="srs_slaid"/>
<order attribute="srs_enddate"/><filter><condition attribute="srs_enddate" operator="this-month"/><condition attribute="statecode" operator="eq" value="0"/><condition attribute="srs_status" operator="eq" value="${ACTIVE}"/></filter>
<link-entity name="srs_serviceorder" from="srs_serviceorderid" to="srs_serviceorder" alias="so"><attribute name="srs_ordernumber"/><attribute name="srs_title"/>
<filter><condition attribute="ownerid" operator="eq-userid"/></filter></link-entity></entity></fetch>`;
const fetchExpiring = `<fetch><entity name="srs_sla">${columns.map((c) => `<attribute name="${c}"/>`).join("")}<attribute name="srs_slaid"/>
<order attribute="srs_enddate"/><filter><condition attribute="srs_enddate" operator="next-x-days" value="30"/><condition attribute="statecode" operator="eq" value="0"/><condition attribute="srs_status" operator="eq" value="${ACTIVE}"/></filter></entity></fetch>`;
const layout = (w) => `<grid name="resultset" object="10" jump="srs_slanumber" select="1" icon="1" preview="1"><row name="result" id="srs_slaid">${columns.map((c) => `<cell name="${c}" width="${w}"/>`).join("")}</row></grid>`;

async function ensureView(name, description, fetchxml) {
  const found = (await api("GET", `savedqueries?$select=savedqueryid&$filter=name eq '${name}' and returnedtypecode eq 'srs_sla'`)).value[0];
  const body = { name, description, fetchxml: fetchxml.replace(/\n/g, ""), layoutxml: layout(140), querytype: 0, returnedtypecode: "srs_sla" };
  if (found) { await api("PATCH", `savedqueries(${found.savedqueryid})`, body); return found.savedqueryid; }
  console.log(`+ view ${name}`);
  return (await api("POST", "savedqueries", body))["@entityId"];
}
const newViews = [
  await ensureView("SLAs ending this month for my orders", "UC3 hard query: active SLAs with an end date this month, on service orders the current user owns.", fetchMine),
  await ensureView("Expiring SLAs (next 30 days)", "Active SLAs with an end date in the next 30 days. Expiring is this filter, not a stored status, so it can't go stale.", fetchExpiring),
];
const app = (await api("GET", "appmodules?$select=appmoduleid&$filter=uniquename eq 'srs_CorvaneServiceOrders'")).value[0];
if (app) await api("POST", "AddAppComponents", { AppId: app.appmoduleid, Components: newViews.map((savedqueryid) => ({ "@odata.type": "Microsoft.Dynamics.CRM.savedquery", savedqueryid })) });
else console.warn("App not found: run mda.mjs, then this script again, so the app lists these views.");
await api("POST", "PublishXml", { ParameterXml: `<importexportxml><entities><entity>srs_sla</entity></entities>${app ? `<appmodules><appmodule>{${app.appmoduleid}}</appmodule></appmodules>` : ""}</importexportxml>` });

const viaFetch = (await api("GET", `srs_slas?fetchXml=${encodeURIComponent(fetchMine.replace(/\n/g, ""))}`, undefined, { headers: { Prefer: 'odata.include-annotations="OData.Community.Display.V1.FormattedValue"' } })).value;
const odataPath = `srs_slas?$select=srs_slanumber,srs_enddate&$expand=srs_serviceorder($select=srs_ordernumber,srs_title)&$filter=Microsoft.Dynamics.CRM.ThisMonth(PropertyName='srs_enddate') and statecode eq 0 and srs_status eq ${ACTIVE} and srs_serviceorder/_ownerid_value eq ${me}&$orderby=srs_enddate`;
const viaOdata = (await api("GET", odataPath)).value;
const expiring = (await api("GET", `srs_slas?fetchXml=${encodeURIComponent(fetchExpiring.replace(/\n/g, ""))}`)).value;

const pick = (r) => ({ sla: r.srs_slanumber, end: r.srs_enddate, order: r["so.srs_ordernumber"] ?? r.srs_serviceorder?.srs_ordernumber, title: r["so.srs_title"] ?? r.srs_serviceorder?.srs_title });
const expectedTitles = ["Escalator maintenance, Harbourview", "Lift modernisation, Eastgate block B"];
const fetchRows = viaFetch.map(pick);
const odataRows = viaOdata.map(pick);
const pass = [fetchRows, odataRows].every((rows) => rows.length === 2 && expectedTitles.every((t) => rows.some((r) => r.title === t)));
writeFileSync(here("../evidence/query-result.json"), JSON.stringify({
  ranAt: new Date().toISOString(), question: "All SLAs ending this month for orders I own",
  expected: "2 rows: first SLA of 'Escalator maintenance, Harbourview' and first SLA of 'Lift modernisation, Eastgate block B'. The 'Door sensor retrofit' SLA also ends this month but its order is owned by Corvane Field Team, so it must not appear.",
  pass, fetchXml: { query: fetchMine.replace(/\n/g, ""), rows: fetchRows }, odata: { query: odataPath.replace(me, "<my user id>"), rows: odataRows },
  expiringNext30Days: expiring.map(pick),
}, null, 2));
console.log(`hard query ${pass ? "PASS" : "FAIL"}: fetch ${fetchRows.length} row(s), OData ${odataRows.length} row(s); expiring view ${expiring.length} row(s)`);

// Audit in a trial: turn it on for the org (tables were created with auditing on), change a row, read the audit log.
const org = (await api("GET", "organizations?$select=organizationid,isauditenabled")).value[0];
if (!org.isauditenabled) await api("PATCH", `organizations(${org.organizationid})`, { isauditenabled: true });
const so3 = (await api("GET", "srs_serviceorders?$select=srs_serviceorderid&$filter=srs_title eq 'Annual inspection, Linden Park'")).value[0];
await api("PATCH", `srs_serviceorders(${so3.srs_serviceorderid})`, { srs_title: "Annual inspection, Linden Park (audit test)" });
await api("PATCH", `srs_serviceorders(${so3.srs_serviceorderid})`, { srs_title: "Annual inspection, Linden Park" });
// Audit rows can take minutes to show up. Read once after 5 seconds, then every 15 seconds for up to
// 5 minutes, and keep every read so the evidence shows what was seen and when.
const changedAt = new Date(Date.now() - 2000).toISOString();
const readAudit = async () => (await api("GET", `audits?$select=action,operation,createdon&$filter=_objectid_value eq ${so3.srs_serviceorderid} and operation eq 2 and createdon ge ${changedAt}&$orderby=createdon asc`)).value;
const reads = [];
let audits = [];
for (let waited = 5; waited <= 300; waited += waited === 5 ? 10 : 15) {
  await new Promise((r) => setTimeout(r, (waited === 5 ? 5 : waited === 15 ? 10 : 15) * 1000));
  audits = await readAudit();
  reads.push({ at: new Date().toISOString(), secondsAfterChange: waited, updateRows: audits.length });
  if (audits.length >= 2) break;
}
const orgAfter = (await api("GET", "organizations?$select=isauditenabled")).value[0];
writeFileSync(here("../evidence/audit-check.json"), JSON.stringify({
  ranAt: new Date().toISOString(), orgAuditBefore: org.isauditenabled, orgAuditAfter: orgAfter.isauditenabled,
  change: "Updated the title of the 'Annual inspection' order twice", changedAfter: changedAt,
  reads, auditRowsFound: audits.length,
  rows: audits.map((a) => ({ createdon: a.createdon, operation: a.operation, action: a.action })),
  answer: audits.length >= 2 ? `Auditing works in this trial environment: both update rows were readable ${reads.at(-1).secondsAfterChange} seconds after the change.` : `Only ${audits.length} of 2 update rows were returned within 5 minutes.`,
}, null, 2));
console.log(`audit: org on=${orgAfter.isauditenabled}, ${audits.length} update row(s) after ${reads.at(-1).secondsAfterChange}s`);
