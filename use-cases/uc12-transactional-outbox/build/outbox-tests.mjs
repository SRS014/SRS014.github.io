// UC12 checklist steps 1 and 2, run against Dataverse with the plug-in registered.
//  1. Update a contact -> exactly one new Pending outbox row for that contact.
//  2. Update with the FAIL-AFTER-OUTBOX flag -> the call fails, the contact keeps its old value,
//     and no new outbox row exists (both writes rolled back).
// Uses one fictional contact, created if missing. Writes evidence/outbox-tests.json (no IDs).
import { writeFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";

const PENDING = 105770000;
const { api } = await connect();
const NAME = { firstname: "Mira", lastname: "Castell (fictional)" };
let c = (await api("GET", `contacts?$select=contactid,jobtitle&$filter=firstname eq '${NAME.firstname}' and lastname eq '${NAME.lastname}'`)).value[0];
if (!c) c = { contactid: (await api("POST", "contacts", { ...NAME, jobtitle: "Dispatch planner", emailaddress1: "mira.castell@corvane-facilities.example" }))["@entityId"] };
const rows = async () => (await api("GET", `srs_outboxes?$select=srs_messageid,srs_status,srs_attempts,srs_payload&$filter=srs_recordid eq '${c.contactid}'&$orderby=createdon asc`)).value;
const jobtitle = async () => (await api("GET", `contacts(${c.contactid})?$select=jobtitle`)).jobtitle;

const results = [];
// Step 1
const before1 = (await rows()).length;
const title1 = `Dispatch lead ${new Date().toISOString().slice(11, 19)}`;
await api("PATCH", `contacts(${c.contactid})`, { jobtitle: title1 });
const after1 = await rows();
const newRow = after1[after1.length - 1];
const payload = newRow ? JSON.parse(newRow.srs_payload) : null;
const pass1 = after1.length === before1 + 1 && newRow.srs_status === PENDING && newRow.srs_attempts === 0 && payload?.changed?.jobtitle === title1;
results.push({ step: 1, name: "Update a contact writes one Pending outbox row", expected: "rows +1, status Pending, attempts 0, payload has the new job title",
  observed: `rows ${before1} -> ${after1.length}, status ${newRow?.srs_status === PENDING ? "Pending" : newRow?.srs_status}, attempts ${newRow?.srs_attempts}, payload.event ${payload?.event}, payload.changed.jobtitle matches: ${payload?.changed?.jobtitle === title1}`,
  result: pass1 ? "pass" : "fail" });

// Step 2
const before2 = (await rows()).length;
const titleBefore = await jobtitle();
let error = null;
try { await api("PATCH", `contacts(${c.contactid})`, { jobtitle: "Dispatch lead FAIL-AFTER-OUTBOX" }); } catch (e) { error = String(e.message || e); }
const after2 = (await rows()).length;
const titleAfter = await jobtitle();
const pass2 = !!error && /forced failure after the outbox write/.test(error) && after2 === before2 && titleAfter === titleBefore;
results.push({ step: 2, name: "Forced failure after the outbox write rolls back both", expected: "update call fails, outbox rows unchanged, job title unchanged",
  observed: `call failed: ${!!error}; error mentions forced failure: ${/forced failure after the outbox write/.test(error || "")}; rows ${before2} -> ${after2}; job title unchanged: ${titleAfter === titleBefore}`,
  result: pass2 ? "pass" : "fail" });

const out = { ranAt: new Date().toISOString(), contact: `${NAME.firstname} ${NAME.lastname}`, results,
  samplePayload: payload ? { ...payload, messageId: "(guid)", recordId: "(guid)", correlationId: "(guid)" } : null, errorText: error?.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "(guid)").slice(0, 400) };
writeFileSync(new URL("../evidence/outbox-tests.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
for (const r of results) console.log(`step ${r.step}: ${r.result} | ${r.observed}`);
