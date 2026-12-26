// Puts the Corvane Service Desk agent and its components in their own unmanaged solution, for export.
import { connect } from "../../tools/dataverse.mjs";
const { api } = await connect();
const bot = (await api("GET", "bots?$select=botid,name,schemaname&$filter=name eq 'Corvane Service Desk'")).value[0];
console.log("agent found:", !!bot, bot?.schemaname);
const def = (await api("GET", "solutioncomponentdefinitions?$select=solutioncomponenttype,name&$filter=name eq 'bot'")).value[0];
console.log("bot component type:", def?.solutioncomponenttype);
let sol = (await api("GET", "solutions?$select=solutionid&$filter=uniquename eq 'SRSServiceDeskAgent'")).value[0];
if (!sol) {
  const pub = (await api("GET", "publishers?$select=publisherid&$filter=customizationprefix eq 'srs'")).value[0];
  await api("POST", "solutions", { uniquename: "SRSServiceDeskAgent", friendlyname: "SRS Service Desk Agent (UC9)", version: "1.0.0.0", "publisherid@odata.bind": `/publishers(${pub.publisherid})` });
  console.log("solution created");
}
await api("POST", "AddSolutionComponent", { ComponentId: bot.botid, ComponentType: def.solutioncomponenttype, SolutionUniqueName: "SRSServiceDeskAgent", AddRequiredComponents: true, DoNotIncludeSubcomponents: false });
const comps = await api("GET", `solutioncomponents?$select=componenttype&$filter=_solutionid_value eq ${(await api("GET", "solutions?$select=solutionid&$filter=uniquename eq 'SRSServiceDeskAgent'")).value[0].solutionid}`);
const counts = {}; for (const c of comps.value) counts[c.componenttype] = (counts[c.componenttype] ?? 0) + 1;
console.log("components by type:", JSON.stringify(counts));
