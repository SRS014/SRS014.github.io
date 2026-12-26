// UC10: creates the SRSHRContext solution, the srs_hrcase and srs_leavebalance tables, and 5 rows in each.
// Rows owned by the UC5 test user play "the employee asking"; rows owned by the maker play other employees.
// Safe to re-run (rows are matched by name).
//
//   cd use-cases/tools && npm install
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com node ../uc10-hr-agent-work-iq/build/provision.mjs
import { writeFileSync } from "node:fs";
import { connect, label, required } from "../../tools/dataverse.mjs";
import { ensureRole } from "../../tools/security.mjs";

const PUBLISHER = { uniquename: "srsportfolio", friendlyname: "Sohan portfolio builds", customizationprefix: "srs", customizationoptionvalueprefix: 10577 };
const SOLUTION = { uniquename: "SRSHRContext", friendlyname: "SRS HR Context", version: "1.0.0.0" };
const OPT = PUBLISHER.customizationoptionvalueprefix * 10000;
const CASE = "srs_hrcase", BAL = "srs_leavebalance";

const str = (SchemaName, DisplayName, MaxLength = 200, extra = {}) => ({ "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), MaxLength, FormatName: { Value: "Text" }, ...extra });
const memo = (SchemaName, DisplayName) => ({ "@odata.type": "Microsoft.Dynamics.CRM.MemoAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), MaxLength: 2000, Format: "TextArea" });
const dec = (SchemaName, DisplayName) => ({ "@odata.type": "Microsoft.Dynamics.CRM.DecimalAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), Precision: 1, MinValue: 0, MaxValue: 365 });
const int = (SchemaName, DisplayName) => ({ "@odata.type": "Microsoft.Dynamics.CRM.IntegerAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), MinValue: 2000, MaxValue: 2100, Format: "None" });
const choice = (SchemaName, DisplayName, options) => ({
  "@odata.type": "Microsoft.Dynamics.CRM.PicklistAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false),
  OptionSet: { "@odata.type": "Microsoft.Dynamics.CRM.OptionSetMetadata", IsGlobal: false, OptionSetType: "Picklist", Options: options.map((o, i) => ({ Value: OPT + i, Label: label(o) })) },
});
const CATEGORIES = ["Leave", "Pay and allowances", "Equipment", "Training", "Personal details"];
const STATUSES = ["Open", "Waiting on employee", "Waiting on HR", "Resolved"];
const TYPES = ["Annual", "Casual", "Sick", "Parental"];

const tables = {
  [CASE]: { display: ["HR case", "HR cases"], primary: "srs_title", columns: [
    str("srs_casenumber", "Case number", 20, { AutoNumberFormat: "HR-{SEQNUM:4}" }), choice("srs_category", "Category", CATEGORIES),
    choice("srs_casestatus", "Case status", STATUSES), memo("srs_latestupdate", "Latest update")] },
  [BAL]: { display: ["Leave balance", "Leave balances"], primary: "srs_name", columns: [
    choice("srs_leavetype", "Leave type", TYPES), int("srs_year", "Year"), dec("srs_entitled", "Days entitled"), dec("srs_taken", "Days taken"), dec("srs_remaining", "Days remaining")] },
};

const { api: api0, url } = await connect();
const { api } = await connect({ solution: SOLUTION.uniquename });
let pub = (await api0("GET", `publishers?$select=publisherid&$filter=uniquename eq '${PUBLISHER.uniquename}'`)).value[0];
if (!pub) pub = { publisherid: (await api0("POST", "publishers", PUBLISHER))["@entityId"] };
if (!(await api0("GET", `solutions?$select=solutionid&$filter=uniquename eq '${SOLUTION.uniquename}'`)).value.length) {
  await api0("POST", "solutions", { ...SOLUTION, "publisherid@odata.bind": `/publishers(${pub.publisherid})` });
  console.log(`+ solution ${SOLUTION.uniquename}`);
}
for (const [T, def] of Object.entries(tables)) {
  if (!(await api("GET", `EntityDefinitions(LogicalName='${T}')?$select=LogicalName`, undefined, { allow404: true }))) {
    await api("POST", "EntityDefinitions", {
      "@odata.type": "Microsoft.Dynamics.CRM.EntityMetadata", SchemaName: T, DisplayName: label(def.display[0]), DisplayCollectionName: label(def.display[1]),
      Description: label("UC10 sample table (Meridian Manufacturing, fictional)"), OwnershipType: "UserOwned", IsActivity: false, HasActivities: false, HasNotes: false,
      Attributes: [{ ...str(def.primary, def.primary === "srs_title" ? "Title" : "Name"), IsPrimaryName: true, RequiredLevel: required(true) }],
    });
    console.log(`+ table ${T}`);
  }
  for (const col of def.columns) {
    const ln = col.SchemaName.toLowerCase();
    if (await api("GET", `EntityDefinitions(LogicalName='${T}')/Attributes(LogicalName='${ln}')?$select=LogicalName`, undefined, { allow404: true })) continue;
    await api("POST", `EntityDefinitions(LogicalName='${T}')/Attributes`, col);
    console.log(`  + ${T}.${ln}`);
  }
}
await api0("POST", "PublishAllXml", {});
const sets = {};
for (const T of [CASE, BAL]) sets[T] = (await api0("GET", `EntityDefinitions(LogicalName='${T}')?$select=EntitySetName`)).EntitySetName;

// The UC5 test user (owner of service order SO-1010). Its IDs are never printed or saved.
const so1010 = (await api0("GET", "srs_serviceorders?$select=_owninguser_value&$filter=srs_ordernumber eq 'SO-1010'")).value[0];
const employee = so1010?._owninguser_value;
if (!employee) throw new Error("UC5 test user not found (SO-1010). Run UC5 first.");
const me = (await api0("GET", "WhoAmI")).UserId;

// An employee role: read only their own cases and balances (user level). Assigned straight to the test user.
const roleId = await ensureRole(api0, { name: "SRS HR Employee", description: "UC10: read own HR cases and leave balances", solution: SOLUTION.uniquename,
  privileges: [{ name: "prvReadUser", depth: "org" }, { name: `prvRead${CASE}`, depth: "user" }, { name: `prvRead${BAL}`, depth: "user" }] });
const hasRole = (await api0("GET", `systemusers(${employee})/systemuserroles_association?$select=roleid`)).value.some((r) => r.roleid === roleId);
if (!hasRole) await api0("POST", `systemusers(${employee})/systemuserroles_association/$ref`, { "@odata.id": `${url}/api/data/v9.2/roles(${roleId})` }), console.log("+ role SRS HR Employee -> test user");
const owner = (who) => ({ "ownerid@odata.bind": `/systemusers(${who === "employee" ? employee : me})` });

const cases = [
  { who: "employee", srs_title: "Laptop allowance claim", cat: 1, st: 2, srs_latestupdate: "Receipt received on 18 December. HR has checked it and sent it to Finance. Payment expected with the January salary." },
  { who: "employee", srs_title: "Change of bank account", cat: 4, st: 3, srs_latestupdate: "New account added from the December payroll." },
  { who: "other", srs_title: "Paternity leave request", cat: 0, st: 0, srs_latestupdate: "Request received. Waiting for the manager to confirm the dates." },
  { who: "other", srs_title: "Safety training place", cat: 3, st: 1, srs_latestupdate: "HR asked the employee to choose a date in January." },
  { who: "other", srs_title: "Overtime correction for November", cat: 1, st: 0, srs_latestupdate: "Timesheet copy requested from the shift lead." },
];
const balances = [
  { who: "employee", srs_name: "Annual leave 2026 (test employee)", type: 0, srs_entitled: 20, srs_taken: 12.5 },
  { who: "employee", srs_name: "Sick leave 2026 (test employee)", type: 2, srs_entitled: 14, srs_taken: 2 },
  { who: "other", srs_name: "Annual leave 2026 (other employee A)", type: 0, srs_entitled: 20, srs_taken: 18 },
  { who: "other", srs_name: "Casual leave 2026 (other employee A)", type: 1, srs_entitled: 10, srs_taken: 4 },
  { who: "other", srs_name: "Sick leave 2026 (other employee B)", type: 2, srs_entitled: 14, srs_taken: 0 },
];
const out = { ranAt: new Date().toISOString(), tables: sets, cases: [], balances: [] };
for (const c of cases) {
  let row = (await api0("GET", `${sets[CASE]}?$select=srs_hrcaseid&$filter=srs_title eq '${c.srs_title}'`)).value[0];
  if (!row) await api0("POST", sets[CASE], { srs_title: c.srs_title, srs_category: OPT + c.cat, srs_casestatus: OPT + c.st, srs_latestupdate: c.srs_latestupdate, ...owner(c.who) });
  const r = (await api0("GET", `${sets[CASE]}?$select=srs_casenumber,srs_title,srs_casestatus&$filter=srs_title eq '${c.srs_title}'`, undefined, { headers: { Prefer: 'odata.include-annotations="OData.Community.Display.V1.FormattedValue"' } })).value[0];
  out.cases.push({ ownedBy: c.who === "employee" ? "test employee" : "other employee (maker)", number: r.srs_casenumber, title: r.srs_title, status: r["srs_casestatus@OData.Community.Display.V1.FormattedValue"] });
}
for (const b of balances) {
  let row = (await api0("GET", `${sets[BAL]}?$select=srs_leavebalanceid&$filter=srs_name eq '${b.srs_name}'`)).value[0];
  const body = { srs_name: b.srs_name, srs_leavetype: OPT + b.type, srs_year: 2026, srs_entitled: b.srs_entitled, srs_taken: b.srs_taken, srs_remaining: b.srs_entitled - b.srs_taken };
  if (!row) await api0("POST", sets[BAL], { ...body, ...owner(b.who) });
  out.balances.push({ ownedBy: b.who === "employee" ? "test employee" : "other employee (maker)", name: b.srs_name, entitled: body.srs_entitled, taken: body.srs_taken, remaining: body.srs_remaining });
}
writeFileSync(new URL("../evidence/provision.json", import.meta.url), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
