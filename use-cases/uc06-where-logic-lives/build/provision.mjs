// UC6: SRSAllocation solution, 4 tables and 200 seed rows (Tasklane Field Services, fictional).
// Safe to re-run: skips what exists, and only seeds empty tables.
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com node provision.mjs
import { writeFileSync } from "node:fs";
import { connect, label, required } from "../../tools/dataverse.mjs";

const SOLUTION = { uniquename: "SRSAllocation", friendlyname: "SRS Allocation (UC6)", version: "1.0.0.0" };
const ev = (f) => new URL(`../evidence/${f}`, import.meta.url);

const str = (name, disp, len = 100) => ({ "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName: name, DisplayName: label(disp), RequiredLevel: required(false), MaxLength: len, FormatName: { Value: "Text" } });
const int = (name, disp) => ({ "@odata.type": "Microsoft.Dynamics.CRM.IntegerAttributeMetadata", SchemaName: name, DisplayName: label(disp), RequiredLevel: required(false), Format: "None", MinValue: 0, MaxValue: 10000 });

const tables = [
  { name: "srs_resource", disp: "Resource", plural: "Resources", cols: [str("srs_skill", "Skill")] },
  { name: "srs_location", disp: "Location", plural: "Locations", cols: [] },
  { name: "srs_worktask", disp: "Work task", plural: "Work tasks", cols: [str("srs_requiredskill", "Required skill"), int("srs_hours", "Hours")] },
  { name: "srs_assignment", disp: "Assignment", plural: "Assignments", cols: [int("srs_hours", "Hours"), str("srs_run", "Run")] },
];
const rels = [
  { referenced: "srs_location", referencing: "srs_worktask", lookup: "srs_location", disp: "Location" },
  { referenced: "srs_resource", referencing: "srs_assignment", lookup: "srs_resource", disp: "Resource" },
  { referenced: "srs_worktask", referencing: "srs_assignment", lookup: "srs_worktask", disp: "Work task" },
];

const { url, api: api0 } = await connect();
const { api } = await connect({ solution: SOLUTION.uniquename });
console.log("Connected.");
const pub = (await api0("GET", "publishers?$select=publisherid&$filter=uniquename eq 'srsportfolio'")).value[0];
if (!(await api0("GET", `solutions?$select=solutionid&$filter=uniquename eq '${SOLUTION.uniquename}'`)).value.length) {
  await api0("POST", "solutions", { ...SOLUTION, "publisherid@odata.bind": `/publishers(${pub.publisherid})` });
  console.log(`+ solution ${SOLUTION.uniquename}`);
}
for (const t of tables) {
  if (!(await api("GET", `EntityDefinitions(LogicalName='${t.name}')?$select=LogicalName`, undefined, { allow404: true }))) {
    await api("POST", "EntityDefinitions", {
      "@odata.type": "Microsoft.Dynamics.CRM.EntityMetadata", SchemaName: t.name, DisplayName: label(t.disp),
      DisplayCollectionName: label(t.plural), Description: label(`UC6 ${t.disp} (Tasklane Field Services, fictional)`),
      OwnershipType: "UserOwned", IsActivity: false, HasActivities: false, HasNotes: false,
      Attributes: [{ ...str("srs_name", "Name"), IsPrimaryName: true }],
    });
    console.log(`+ table ${t.name}`);
  }
  for (const c of t.cols) {
    if (await api("GET", `EntityDefinitions(LogicalName='${t.name}')/Attributes(LogicalName='${c.SchemaName}')?$select=LogicalName`, undefined, { allow404: true })) continue;
    await api("POST", `EntityDefinitions(LogicalName='${t.name}')/Attributes`, c);
    console.log(`  + ${t.name}.${c.SchemaName}`);
  }
}
for (const r of rels) {
  const sn = `${r.referenced}_${r.referencing.replace(/^srs_/, "")}`;
  if (await api("GET", `RelationshipDefinitions(SchemaName='${sn}')?$select=SchemaName`, undefined, { allow404: true })) continue;
  await api("POST", "RelationshipDefinitions", {
    "@odata.type": "Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata", SchemaName: sn,
    ReferencedEntity: r.referenced, ReferencingEntity: r.referencing,
    CascadeConfiguration: { Assign: "NoCascade", Delete: "RemoveLink", Merge: "NoCascade", Reparent: "NoCascade", Share: "NoCascade", Unshare: "NoCascade", RollupView: "NoCascade" },
    Lookup: { "@odata.type": "Microsoft.Dynamics.CRM.LookupAttributeMetadata", SchemaName: r.lookup, DisplayName: label(r.disp), RequiredLevel: required(false) },
  });
  console.log(`+ relationship ${sn}`);
}
await api0("POST", "PublishAllXml", {});
console.log("Published.");

// Seed: 20 resources (5 skills x 4), 10 locations, 170 tasks (17 per location).
// 6 required skills cycle over tasks; "Crane" has no resource, so some tasks stay unassigned on purpose.
const SKILLS = ["Electrical", "Mechanical", "Plumbing", "HVAC", "Carpentry"];
const TASK_SKILLS = [...SKILLS, "Crane"];
const count = async (set) => (await api0("GET", `${set}?$select=srs_name&$count=true&$top=1`, undefined, { headers: { Prefer: 'odata.maxpagesize=1' } }))["@odata.count"];
async function pool(items, fn, n = 6) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; }

if ((await count("srs_resources")) === 0) {
  await pool(Array.from({ length: 20 }, (_, i) => i), (i) => api0("POST", "srs_resources", { srs_name: `RES-${String(i + 1).padStart(2, "0")}`, srs_skill: SKILLS[i % 5] }));
  console.log("+ 20 resources");
}
let locs = (await api0("GET", "srs_locations?$select=srs_name,srs_locationid&$orderby=srs_name")).value;
if (!locs.length) {
  await pool(Array.from({ length: 10 }, (_, i) => i), (i) => api0("POST", "srs_locations", { srs_name: `LOC-${String(i + 1).padStart(2, "0")}` }));
  locs = (await api0("GET", "srs_locations?$select=srs_name,srs_locationid&$orderby=srs_name")).value;
  console.log("+ 10 locations");
}
if ((await count("srs_worktasks")) === 0) {
  const rows = [];
  locs.forEach((l, li) => { for (let j = 0; j < 17; j++) { const n = li * 17 + j; rows.push({ srs_name: `TSK-${String(n + 1).padStart(3, "0")}`, srs_requiredskill: TASK_SKILLS[n % 6], srs_hours: 1 + (n % 8), "srs_location@odata.bind": `/srs_locations(${l.srs_locationid})` }); } });
  await pool(rows, (r) => api0("POST", "srs_worktasks", r));
  console.log("+ 170 work tasks");
}
const counts = { resources: await count("srs_resources"), locations: await count("srs_locations"), worktasks: await count("srs_worktasks"), assignments: await count("srs_assignments") };
const pass = counts.resources === 20 && counts.locations === 10 && counts.worktasks === 170;
writeFileSync(ev("row-counts.json"), JSON.stringify({ step: 1, expected: { resources: 20, locations: 10, worktasks: 170 }, counts, result: pass ? "pass" : "fail", at: new Date().toISOString() }, null, 2));
console.log(counts, pass ? "PASS" : "FAIL");
