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
