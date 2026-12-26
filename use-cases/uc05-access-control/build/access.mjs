// UC5: the access matrix as 3 security roles in SRSServiceOrders, teams holding the roles, and a column
// security profile on srs_contractvalue. Then a privilege test that impersonates a test user through the
// Web API (CallerObjectId header): Requester -> Approver -> removed.
//
// Entra security groups could not be created (the cached Graph token has Group.Read.All only), so the
// roles sit on OWNER teams named as stand-ins for the Entra group teams. The test therefore checks the
// Dataverse privilege model, not Entra group sync or sign-in.
//
//   DATAVERSE_URL=... TEST_USER_OBJECT_ID=<Entra object id of the test user> node build/access.mjs
import { writeFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";
import { addRoleToTeam, appOpenerPrivileges, ensureOwnerTeam, ensureRole, tablePrivileges } from "../../tools/security.mjs";

const SOLUTION = "SRSServiceOrders";
const { api, url } = await connect({ solution: SOLUTION });
const testOid = process.env.TEST_USER_OBJECT_ID;
const evidence = (name, data) => writeFileSync(new URL(`../evidence/${name}`, import.meta.url), JSON.stringify(data, null, 2));
// Every role starts from App Opener's privileges, as a role made in the admin center would. Without them
// a user holding only one of these roles can't open the model-driven app.
const opener = await appOpenerPrivileges(api);
const base = [...opener, { name: "prvReadTransactionCurrency", depth: "org" }, { name: "prvReadUser", depth: "org" }, { name: "prvReadAccount", depth: "org" }, { name: "prvAppendToAccount", depth: "org" }];
const SO = "srs_serviceorder", SLA = "srs_sla", TR = "srs_terminationrequest", AT = "srs_approvaltask";
const all = ["Create", "Read", "Write", "Delete", "Append", "AppendTo", "Assign", "Share"];

// 1. Roles from the matrix (Member's privilege inheritance stays at the default: Direct User (Basic) and Team).
const roles = {
  requester: await ensureRole(api, { solution: SOLUTION, name: "SRS SO Requester", description: "UC5 matrix: own orders (Basic), own SLAs and terminations, read accounts. No contract value.",
    privileges: [...base, ...tablePrivileges([SO], ["Create", "Read", "Write", "Append", "AppendTo"], "user"), ...tablePrivileges([SLA], ["Read", "AppendTo"], "user"),
      ...tablePrivileges([TR], ["Create", "Read", "Append"], "user"), ...tablePrivileges([AT], ["Read"], "user")] }),
  approver: await ensureRole(api, { solution: SOLUTION, name: "SRS SO Approver", description: "UC5 matrix: business unit orders, SLAs and terminations; own (assigned) approval tasks.",
    privileges: [...base, ...tablePrivileges([SO, SLA, TR], ["Read", "Write", "Append", "AppendTo"], "bu"), ...tablePrivileges([AT], ["Read", "Write", "Append"], "user")] }),
  admin: await ensureRole(api, { solution: SOLUTION, name: "SRS SO Admin", description: "UC5 matrix: everything at organization level on the four tables and accounts.",
    privileges: [...base, ...tablePrivileges([SO, SLA, TR, AT], all, "org"), ...tablePrivileges(["Account"], ["Create", "Read", "Write", "Delete", "Append", "AppendTo"], "org")] }),
};
for (const id of Object.values(roles)) await api("PATCH", `roles(${id})`, { isinherited: 1 });
console.log(`roles ready (each includes ${opener.length} App Opener privileges)`);

// Assign the three roles to the "Corvane Service Orders" app (UC3). A user with only read access to apps
// can open an app only if they hold one of the roles assigned to it.
const APP_UNIQUE = "srs_CorvaneServiceOrders";
const app = (await api("GET", `appmodules?$select=appmoduleid&$filter=uniquename eq '${APP_UNIQUE}'`)).value[0];
if (!app) throw new Error(`App ${APP_UNIQUE} not found: run UC3's mda.mjs first.`);
const appRoles = (await api("GET", `appmodules(${app.appmoduleid})/appmoduleroles_association?$select=roleid`)).value.map((r) => r.roleid);
for (const id of Object.values(roles))
  if (!appRoles.includes(id)) await api("POST", `appmodules(${app.appmoduleid})/appmoduleroles_association/$ref`, { "@odata.id": `${url}/api/data/v9.2/roles(${id})` });
await api("POST", "PublishXml", { ParameterXml: `<importexportxml><appmodules><appmodule>{${app.appmoduleid}}</appmodule></appmodules></importexportxml>` });
console.log("roles assigned to the app");

// 2. Teams (owner teams standing in for the Entra group teams).
const teams = {
  requester: await ensureOwnerTeam(api, { name: "SO Requesters", description: "Stand-in for the Entra group team CORV-SO-Requesters (group not created: needs Graph consent)." }),
  approver: await ensureOwnerTeam(api, { name: "SO Approvers", description: "Stand-in for the Entra group team CORV-SO-Approvers (group not created: needs Graph consent)." }),
  admin: await ensureOwnerTeam(api, { name: "SO Admins", description: "Stand-in for the Entra group team CORV-SO-Admins (group not created: needs Graph consent)." }),
};
for (const k of Object.keys(teams)) await addRoleToTeam(api, url, teams[k], roles[k]);
console.log("teams ready");

// 3. Column security on contract value.
const attr = await api("GET", `EntityDefinitions(LogicalName='${SO}')/Attributes(LogicalName='srs_contractvalue')/Microsoft.Dynamics.CRM.MoneyAttributeMetadata`);
if (!attr.IsSecured) {
  const body = Object.fromEntries(Object.entries(attr).filter(([k]) => !k.startsWith("@") && k !== "MetadataId"));
  await api("PUT", `EntityDefinitions(LogicalName='${SO}')/Attributes(${attr.MetadataId})`, { ...body, "@odata.type": "Microsoft.Dynamics.CRM.MoneyAttributeMetadata", IsSecured: true }, { headers: { "MSCRM.MergeLabels": "true" } });
  await api("POST", "PublishXml", { ParameterXml: `<importexportxml><entities><entity>${SO}</entity></entities></importexportxml>` });
  console.log("srs_contractvalue secured");
}
async function ensureProfile(name, description, perms, teamId) {
  let p = (await api("GET", `fieldsecurityprofiles?$select=fieldsecurityprofileid&$filter=name eq '${name}'`)).value[0];
  if (!p) p = { fieldsecurityprofileid: (await api("POST", "fieldsecurityprofiles", { name, description }))["@entityId"] };
  const fp = (await api("GET", `fieldpermissions?$select=fieldpermissionid&$filter=_fieldsecurityprofileid_value eq ${p.fieldsecurityprofileid} and attributelogicalname eq 'srs_contractvalue'`)).value[0];
  const body = { entityname: SO, attributelogicalname: "srs_contractvalue", ...perms };
  if (fp) await api("PATCH", `fieldpermissions(${fp.fieldpermissionid})`, body);
  else await api("POST", "fieldpermissions", { ...body, "fieldsecurityprofileid@odata.bind": `/fieldsecurityprofiles(${p.fieldsecurityprofileid})` });
  const linked = (await api("GET", `fieldsecurityprofiles(${p.fieldsecurityprofileid})/teamprofiles_association?$select=teamid`)).value.some((t) => t.teamid === teamId);
  if (!linked) await api("POST", `fieldsecurityprofiles(${p.fieldsecurityprofileid})/teamprofiles_association/$ref`, { "@odata.id": `${url}/api/data/v9.2/teams(${teamId})` });
  await api("POST", "AddSolutionComponent", { ComponentId: p.fieldsecurityprofileid, ComponentType: 70, SolutionUniqueName: SOLUTION, AddRequiredComponents: false });
  return p.fieldsecurityprofileid;
}
// canread/canupdate/cancreate: 4 = allowed, 0 = not allowed
await ensureProfile("Contract value readers", "UC5: approvers can read contract value.", { canread: 4, canupdate: 0, cancreate: 0 }, teams.approver);
await ensureProfile("Contract value editors", "UC5: admins can read and update contract value.", { canread: 4, canupdate: 4, cancreate: 4 }, teams.admin);
console.log("column security profiles ready");

const setup = { ranAt: new Date().toISOString(), roles: Object.keys(roles).map((k) => `SRS SO ${k[0].toUpperCase()}${k.slice(1)}`), teams: ["SO Requesters", "SO Approvers", "SO Admins"], teamType: "Owner team (stand-in)", columnSecurity: { column: "srs_contractvalue", profiles: { "Contract value readers": "SO Approvers: read", "Contract value editors": "SO Admins: read, update, create" } } };
evidence("setup.json", setup);
if (!testOid) { console.log("No TEST_USER_OBJECT_ID: skipping the impersonation test."); process.exit(0); }

// 4-6. Impersonation test.
const user = (await api("GET", `systemusers?$select=systemuserid&$filter=azureactivedirectoryobjectid eq ${testOid}`)).value[0];
const as = { headers: { CallerObjectId: testOid, Consistency: "Strong" } };
const member = async (team, on) => {
  const has = (await api("GET", `teams(${team})/teammembership_association?$select=systemuserid`)).value.some((u) => u.systemuserid === user.systemuserid);
  if (on && !has) await api("POST", `teams(${team})/teammembership_association/$ref`, { "@odata.id": `${url}/api/data/v9.2/systemusers(${user.systemuserid})` });
  if (!on && has) await api("DELETE", `teams(${team})/teammembership_association(${user.systemuserid})/$ref`);
};
// Errors are kept without record or user ids.
const clean = (m) => m.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<id>").replace(/\(Id=[^)]*\)/g, "").slice(0, 220);
const tryAs = async (fn) => { try { return { ok: true, ...(await fn()) }; } catch (e) { return { ok: false, error: clean(e.message) }; } };
// A refusal counts only if Dataverse said 403 for a missing privilege or access right, not any error.
const refused = (r) => !r.ok && /\(403\)/.test(r.error) && /privilege|ReadAccess|access right/i.test(r.error);
const TEST_TITLE = "UC5 test: requester's own order";
const listOrders = () => tryAs(async () => {
  const rows = (await api("GET", "srs_serviceorders?$select=srs_ordernumber,srs_title,srs_contractvalue&$orderby=srs_ordernumber", undefined, as)).value;
  return { count: rows.length, rows: rows.map((r) => ({ id: r.srs_serviceorderid, order: r.srs_ordernumber, title: r.srs_title, contractValueReturned: r.srs_contractvalue ?? null })) };
});
const so1 = (await api("GET", "srs_serviceorders?$select=srs_serviceorderid&$filter=srs_title eq 'Escalator maintenance, Harbourview'")).value[0].srs_serviceorderid;
// Run 1 sent a contract value on create and was blocked by column security (correct). Later runs leave it out.
const results = { ranAt: new Date().toISOString(), method: "Web API impersonation (CallerObjectId) of the test user, Consistency: Strong", steps: {} };

// Test orders from earlier runs would break "sees only its own order", so remove them first (as admin).
const old = (await api("GET", `srs_serviceorders?$select=srs_serviceorderid&$filter=srs_title eq '${TEST_TITLE.replace(/'/g, "''")}'`)).value;
for (const o of old) await api("DELETE", `srs_serviceorders(${o.srs_serviceorderid})`);
results.removedTestOrdersFromEarlierRuns = old.length;

const allTeams = [teams.requester, teams.approver, teams.admin];
try {
  await member(teams.approver, false); await member(teams.admin, false); await member(teams.requester, true);
  const created = await tryAs(async () => ({ id: (await api("POST", "srs_serviceorders", { srs_title: TEST_TITLE }, as))["@entityId"] }));
  // Give the requester's order a contract value as admin. Then "not returned" can only mean column security hid it.
  let adminSetValue = null;
  if (created.ok) {
    await api("PATCH", `srs_serviceorders(${created.id})`, { srs_contractvalue: 1234 });
    adminSetValue = (await api("GET", `srs_serviceorders(${created.id})?$select=srs_contractvalue`)).srs_contractvalue ?? null;
  }
  const reqList = await listOrders();
  const appMeta = await tryAs(async () => ({
    // What the app loads first: its sitemap, the order form and the order views. Needs the App Opener privileges.
    sitemap: (await api("GET", `sitemaps?$select=sitemapnameunique&$filter=sitemapnameunique eq '${APP_UNIQUE}'`, undefined, as)).value.length,
    forms: (await api("GET", "systemforms?$select=name&$filter=objecttypecode eq 'srs_serviceorder' and type eq 2", undefined, as)).value.length,
    views: (await api("GET", "savedqueries?$select=name&$filter=returnedtypecode eq 'srs_serviceorder' and querytype eq 0", undefined, as)).value.length,
  }));
  results.steps.requester = {
    createOwnOrder: created ? { ok: created.ok, ...(created.error ? { error: created.error } : {}) } : null,
    contractValueSetByAdmin: adminSetValue,
    listOrders: reqList.ok ? { ...reqList, rows: reqList.rows.map(({ id, ...r }) => ({ ...r, isOwnTestOrder: id === created.id })) } : reqList,
    readSomeoneElsesOrder: await tryAs(async () => ({ row: (await api("GET", `srs_serviceorders(${so1})?$select=srs_title`, undefined, as)).srs_title })),
    readAppMetadata: appMeta,
    expected: "Creates an order; sees only that order; its contract value (set by an admin) is not returned; reading SO1 is refused with 403; can read the app's sitemap, order form and views.",
  };
  await member(teams.requester, false); await member(teams.approver, true);
  const totalOrders = (await api("GET", "srs_serviceorders?$select=srs_ordernumber")).value.length;
  const apList = await listOrders();
  results.steps.approver = { listOrders: apList.ok ? { ...apList, rows: apList.rows.map(({ id, ...r }) => r) } : apList, totalOrdersAsAdmin: totalOrders, expected: "Sees every order in the business unit and their contract values." };
  await member(teams.approver, false);
  const removedAt = Date.now();
  const afterRemoval = await listOrders();
  results.steps.removed = { listOrders: afterRemoval, secondsFromRemovalToCheck: (Date.now() - removedAt) / 1000, expected: "Refused with 403 for a missing read privilege.", note: "Owner-team removal applies at once. Learn says an Entra group removal applies the next time the user authenticates; that path was not tested." };

  const r = results.steps;
  const reqRows = r.requester.listOrders.rows ?? [];
  results.pass = {
    requesterOwnOnly: created.ok && reqList.ok && reqRows.length === 1 && reqRows[0].isOwnTestOrder,
    requesterContractValueHidden: adminSetValue !== null && reqList.ok && reqRows.length > 0 && reqRows.every((x) => x.contractValueReturned === null),
    requesterCantReadOthers: refused(r.requester.readSomeoneElsesOrder),
    requesterCanReadAppMetadata: appMeta.ok && appMeta.sitemap === 1 && appMeta.forms > 0 && appMeta.views > 0,
    approverSeesBU: apList.ok && apList.count === totalOrders,
    approverSeesContractValue: apList.ok && apList.rows.every((x) => x.contractValueReturned !== null),
    removedHasNoAccess: refused(afterRemoval),
  };
} finally {
  // Never leave the test user with access, even if a step above threw.
  for (const t of allTeams) await member(t, false).catch((e) => console.error(`Could not remove the test user from a team: ${clean(e.message)}`));
}
evidence("impersonation-test.json", results);
console.log(JSON.stringify(results.pass));
