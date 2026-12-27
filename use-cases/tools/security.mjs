// Helpers for security roles and teams (used by UC3 and UC5).
const depthName = { user: "Basic", bu: "Local", deep: "Deep", org: "Global" };

export async function rootBusinessUnit(api) {
  return (await api("GET", "businessunits?$select=businessunitid&$filter=_parentbusinessunitid_value eq null")).value[0].businessunitid;
}

// privileges: [{ name: "prvReadsrs_serviceorder", depth: "user" | "bu" | "deep" | "org" }]
const rank = { user: 1, bu: 2, deep: 3, org: 4 };
export async function ensureRole(api, { name, description, privileges: input, solution }) {
  // One entry per privilege, keeping the deepest access level asked for.
  const byName = new Map();
  for (const p of input) if (!byName.has(p.name) || rank[p.depth] > rank[byName.get(p.name).depth]) byName.set(p.name, p);
  const privileges = [...byName.values()];
  const bu = await rootBusinessUnit(api);
  let role = (await api("GET", `roles?$select=roleid&$filter=name eq '${name}' and _businessunitid_value eq ${bu}`)).value[0];
  if (!role) {
    const id = (await api("POST", "roles", { name, description, "businessunitid@odata.bind": `/businessunits(${bu})` }, { headers: solution ? { "MSCRM.SolutionUniqueName": solution } : {} }))["@entityId"];
    role = { roleid: id };
    console.log(`+ role ${name}`);
  }
  const names = privileges.map((p) => p.name);
  const found = [];
  for (let i = 0; i < names.length; i += 15) {
    const chunk = names.slice(i, i + 15);
    found.push(...(await api("GET", `privileges?$select=privilegeid,name&$filter=${chunk.map((n) => `name eq '${n}'`).join(" or ")}`)).value);
  }
  const missing = names.filter((n) => !found.some((f) => f.name === n));
  if (missing.length) throw new Error(`Unknown privileges: ${missing.join(", ")}`);
  await api("POST", `roles(${role.roleid})/Microsoft.Dynamics.CRM.ReplacePrivilegesRole`, {
    Privileges: privileges.map((p) => ({ PrivilegeId: found.find((f) => f.name === p.name).privilegeid, Depth: depthName[p.depth], BusinessUnitId: bu })),
  });
  return role.roleid;
}

// The privileges of the predefined App Opener role, as [{ name, depth }]. Roles made in the admin
// center include these by default ("Include App Opener privileges for running Model-Driven apps").
// Roles made through the Web API don't, so a user holding only such a role can't open a model-driven app.
const depthKey = { Basic: "user", Local: "bu", Deep: "deep", Global: "org" };
export async function appOpenerPrivileges(api) {
  const bu = await rootBusinessUnit(api);
  const role = (await api("GET", `roles?$select=roleid&$filter=name eq 'App Opener' and _businessunitid_value eq ${bu}`)).value[0];
  if (!role) throw new Error("Predefined role 'App Opener' not found in the root business unit.");
  const held = (await api("GET", `RetrieveRolePrivilegesRole(RoleId=${role.roleid})`)).RolePrivileges;
  const names = new Map();
  const ids = held.map((p) => p.PrivilegeId);
  for (let i = 0; i < ids.length; i += 15) {
    const chunk = ids.slice(i, i + 15);
    for (const p of (await api("GET", `privileges?$select=privilegeid,name&$filter=${chunk.map((id) => `privilegeid eq ${id}`).join(" or ")}`)).value) names.set(p.privilegeid, p.name);
  }
  return held.map((p) => ({ name: names.get(p.PrivilegeId), depth: depthKey[p.Depth] }));
}

export async function ensureOwnerTeam(api, { name, description }) {
  const bu = await rootBusinessUnit(api);
  const me = (await api("GET", "WhoAmI")).UserId;
  let team = (await api("GET", `teams?$select=teamid&$filter=name eq '${name}'`)).value[0];
  if (!team) {
    team = { teamid: (await api("POST", "teams", { name, description, teamtype: 0, "businessunitid@odata.bind": `/businessunits(${bu})`, "administratorid@odata.bind": `/systemusers(${me})` }))["@entityId"] };
    console.log(`+ team ${name}`);
  }
  return team.teamid;
}

export async function addRoleToTeam(api, url, teamId, roleId) {
  const has = (await api("GET", `teams(${teamId})/teamroles_association?$select=roleid`)).value.some((r) => r.roleid === roleId);
  if (!has) await api("POST", `teams(${teamId})/teamroles_association/$ref`, { "@odata.id": `${url}/api/data/v9.2/roles(${roleId})` });
}

// Basic table privileges for a list of custom tables at one depth.
export function tablePrivileges(tables, verbs, depth) {
  return tables.flatMap((t) => verbs.map((v) => ({ name: `prv${v}${t}`, depth })));
}
