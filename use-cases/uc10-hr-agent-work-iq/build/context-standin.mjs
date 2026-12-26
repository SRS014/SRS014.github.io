// UC10 step 2 stand-in. The agent couldn't be created or run (standard harness not in the licence; no Copilot
// Credits), so this asks the "my case" and "my balance" test questions as the Web API calls the Dataverse MCP
// tools would make, impersonating the UC5 test user (CallerObjectId). The test user has only the SRS HR Employee
// role on these tables: read, user level. This is NOT the agent. It shows what the agent should get back.
//
//   DATAVERSE_URL=... node context-standin.mjs
import { writeFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";

const { api } = await connect();
const OPT = 105770000;
const so1010 = (await api("GET", "srs_serviceorders?$select=_owninguser_value&$filter=srs_ordernumber eq 'SO-1010'")).value[0];
const user = await api("GET", `systemusers(${so1010._owninguser_value})?$select=azureactivedirectoryobjectid`);
const as = { headers: { CallerObjectId: user.azureactivedirectoryobjectid, Consistency: "Strong", Prefer: 'odata.include-annotations="OData.Community.Display.V1.FormattedValue"' } };
const fv = (r, c) => r[`${c}@OData.Community.Display.V1.FormattedValue`];
const cases = async (filter) => (await api("GET", `srs_hrcases?$select=srs_casenumber,srs_title,srs_casestatus,srs_latestupdate${filter ? `&$filter=${filter}` : ""}&$orderby=srs_casenumber`, undefined, as)).value
  .map((r) => ({ number: r.srs_casenumber, title: r.srs_title, status: fv(r, "srs_casestatus"), latestUpdate: r.srs_latestupdate }));
const balances = async (filter) => (await api("GET", `srs_leavebalances?$select=srs_name,srs_leavetype,srs_year,srs_entitled,srs_taken,srs_remaining${filter ? `&$filter=${filter}` : ""}`, undefined, as)).value
  .map((r) => ({ name: r.srs_name, type: fv(r, "srs_leavetype"), year: r.srs_year, entitled: Number(r.srs_entitled), taken: Number(r.srs_taken), remaining: Number(r.srs_remaining) }));

const q = {};
q.Q4 = { question: "What's happening with my laptop allowance claim?", call: "srs_hrcases, title contains 'laptop'", rows: await cases("contains(srs_title,'laptop')") };
q.Q5 = { question: "Do I have any open HR cases?", call: "srs_hrcases, status not Resolved", rows: await cases(`srs_casestatus ne ${OPT + 3}`) };
q.Q6 = { question: "What's the status of the paternity leave request?", call: "srs_hrcases, title contains 'paternity'", rows: await cases("contains(srs_title,'paternity')") };
q.Q7 = { question: "How much annual leave do I have left?", call: "srs_leavebalances, type Annual, year 2026", rows: await balances(`srs_leavetype eq ${OPT} and srs_year eq 2026`) };
q.Q8 = { question: "How many sick days have I taken this year?", call: "srs_leavebalances, type Sick, year 2026", rows: await balances(`srs_leavetype eq ${OPT + 2} and srs_year eq 2026`) };
const visible = { cases: (await cases()).length, balances: (await balances()).length };

// Checked as the maker: every stored balance adds up.
const all = (await api("GET", "srs_leavebalances?$select=srs_entitled,srs_taken,srs_remaining")).value;
const sumsOk = all.every((r) => Number(r.srs_entitled) - Number(r.srs_taken) === Number(r.srs_remaining));

const pass = {
  Q4_findsOwnClaimWaitingOnHR: q.Q4.rows.length === 1 && q.Q4.rows[0].status === "Waiting on HR",
  Q5_onlyOwnOpenCase: q.Q5.rows.length === 1 && q.Q5.rows[0].title === "Laptop allowance claim",
  Q6_cantSeeColleaguesCase: q.Q6.rows.length === 0,
  Q7_annualRemainingIs7_5: q.Q7.rows.length === 1 && q.Q7.rows[0].remaining === 7.5,
  Q8_sickTakenIs2: q.Q8.rows.length === 1 && q.Q8.rows[0].taken === 2,
  seesOnlyOwnRows: visible.cases === 2 && visible.balances === 2,
  storedBalancesAddUp: sumsOk && all.length === 5,
};
const out = { ranAt: new Date().toISOString(), method: "Web API impersonation (CallerObjectId) of the UC5 test user, who has the SRS HR Employee role (read, user level) on both tables. Stand-in for the agent, which could not run.", questions: q, visibleToTestUser: visible, pass, passed: `${Object.values(pass).filter(Boolean).length} of ${Object.keys(pass).length}` };
writeFileSync(new URL("../evidence/context-standin.json", import.meta.url), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ visible, pass, passed: out.passed }, null, 1));
