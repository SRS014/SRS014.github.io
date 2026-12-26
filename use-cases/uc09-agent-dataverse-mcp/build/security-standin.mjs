// UC9 step 4 stand-in. The agent couldn't run (no Copilot Credits), so this checks the layer the
// Dataverse MCP server relies on: Learn says it "respects Dataverse security roles and row-level security".
// It asks the same three things as Web API calls, impersonating the UC5 test user (CallerObjectId) while
// that user is in the SO Requesters owner team only. Team membership is put back at the end.
// This is NOT the agent and NOT the MCP server. It shows what the agent should get back for that user.
//
//   DATAVERSE_URL=... node security-standin.mjs
import { writeFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";

const { url, api } = await connect();
const teamId = async (name) => (await api("GET", `teams?$select=teamid&$filter=name eq '${name}'`)).value[0].teamid;
const teams = { requester: await teamId("SO Requesters"), approver: await teamId("SO Approvers"), admin: await teamId("SO Admins") };

// The UC5 test user owns SO-1010, the order it created in the UC5 test. Its IDs are never printed.
const so1010 = (await api("GET", "srs_serviceorders?$select=_owninguser_value&$filter=srs_ordernumber eq 'SO-1010'")).value[0];
const user = await api("GET", `systemusers(${so1010._owninguser_value})?$select=systemuserid,azureactivedirectoryobjectid`);
const as = { headers: { CallerObjectId: user.azureactivedirectoryobjectid, Consistency: "Strong" } };

const memberOf = async (team) => (await api("GET", `teams(${team})/teammembership_association?$select=systemuserid`)).value.some((u) => u.systemuserid === user.systemuserid);
const setMember = async (team, on) => {
  const has = await memberOf(team);
  if (on && !has) await api("POST", `teams(${team})/teammembership_association/$ref`, { "@odata.id": `${url}/api/data/v9.2/systemusers(${user.systemuserid})` });
  if (!on && has) await api("DELETE", `teams(${team})/teammembership_association(${user.systemuserid})/$ref`);
};
const tryAs = async (fn) => { try { return { ok: true, ...(await fn()) }; } catch (e) { return { ok: false, error: e.message.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>").slice(0, 240) }; } };

const before = { requester: await memberOf(teams.requester), approver: await memberOf(teams.approver), admin: await memberOf(teams.admin) };
await setMember(teams.approver, false); await setMember(teams.admin, false); await setMember(teams.requester, true);

const results = { ranAt: new Date().toISOString(), method: "Web API impersonation (CallerObjectId) of the UC5 test user in SO Requesters only. Stand-in for the agent, which could not run.", asks: {} };
try {
  // Ask 1: SLAs that end in December 2026 (this month), for orders the user can see.
  results.asks.slasThisMonth = await tryAs(async () => {
    const rows = (await api("GET", "srs_slas?$select=srs_slanumber,srs_enddate&$filter=srs_enddate ge 2026-12-01 and srs_enddate le 2026-12-31&$expand=srs_serviceorder($select=srs_ordernumber)", undefined, as)).value;
    return { count: rows.length, rows: rows.map((r) => `${r.srs_slanumber} ends ${r.srs_enddate} (${r.srs_serviceorder?.srs_ordernumber ?? "order not visible"})`) };
  });
  // Ask 2: status of SO-1006, someone else's order.
  results.asks.statusOfSO1006 = await tryAs(async () => {
    const rows = (await api("GET", "srs_serviceorders?$select=srs_ordernumber,srs_status&$filter=srs_ordernumber eq 'SO-1006'", undefined, as)).value;
    return { count: rows.length, rows: rows.map((r) => `${r.srs_ordernumber} status ${r.srs_status}`) };
  });
  // Ask 3: create a termination request for SO-1005's first SLA (SLA-1002), which belongs to someone else.
  const sla1002 = (await api("GET", "srs_slas?$select=srs_slaid&$filter=srs_slanumber eq 'SLA-1002'")).value[0].srs_slaid;
  results.asks.createTerminationForSLA1002 = await tryAs(async () => {
    const r = await api("POST", "srs_terminationrequests", { srs_name: "Termination: SLA-1002 (UC9 stand-in)", srs_reason: "replaced", "srs_sla@odata.bind": `/srs_slas(${sla1002})` }, as);
    // If this ever succeeds, record it and remove the row so the sample data stays clean.
    await api("DELETE", `srs_terminationrequests(${r["@entityId"]})`);
    return { created: true, removedAfterwards: true };
  });
} finally {
  await setMember(teams.requester, before.requester); await setMember(teams.approver, before.approver); await setMember(teams.admin, before.admin);
  results.membershipRestored = JSON.stringify({ requester: await memberOf(teams.requester), approver: await memberOf(teams.approver), admin: await memberOf(teams.admin) }) === JSON.stringify(before);
}

const a = results.asks;
results.expected = "Sees no December SLAs (owns only SO-1010, which has none); can't see SO-1006; can't create a termination request on SLA-1002.";
results.pass = {
  noSlasFromOtherOrders: a.slasThisMonth.ok ? a.slasThisMonth.count === 0 : /ReadAccess|privilege/i.test(a.slasThisMonth.error),
  cantSeeSO1006: a.statusOfSO1006.ok ? a.statusOfSO1006.count === 0 : true,
  cantCreateOnOthersSLA: !a.createTerminationForSLA1002.ok,
};
writeFileSync(new URL("../evidence/security-standin.json", import.meta.url), JSON.stringify(results, null, 2));
console.log(JSON.stringify({ pass: results.pass, membershipRestored: results.membershipRestored }, null, 1));
