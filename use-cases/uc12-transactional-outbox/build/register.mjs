// UC12: registers the OutboxPlugin assembly and one synchronous step (Contact Update, PostOperation)
// in the SRSOutbox solution. Build the plug-in first:
//   cd ../plugin/OutboxPlugin && dotnet build -c Release
// Safe to re-run: updates the assembly content if it already exists.
import { readFileSync, writeFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";

const DLL = new URL("../plugin/OutboxPlugin/bin/Release/net462/OutboxPlugin.dll", import.meta.url);
const ASM = { name: "OutboxPlugin", version: "1.0.0.0", culture: "neutral", publickeytoken: process.env.PUBLIC_KEY_TOKEN };
const TYPE = "OutboxPlugin.OutboxWriter";
const STEP = "OutboxPlugin.OutboxWriter: Update of contact (PostOperation, sync)";
if (!ASM.publickeytoken) throw new Error("Set PUBLIC_KEY_TOKEN (the token of OutboxPlugin.snk)");

const log = [];
const say = (s) => { console.log(s); log.push(s); };
const { api } = await connect({ solution: "SRSOutbox" });
const content = readFileSync(DLL).toString("base64");

let asm = (await api("GET", `pluginassemblies?$select=pluginassemblyid&$filter=name eq '${ASM.name}'`)).value[0];
if (asm) { await api("PATCH", `pluginassemblies(${asm.pluginassemblyid})`, { content, version: ASM.version }); say("~ assembly content updated"); }
else { asm = { pluginassemblyid: (await api("POST", "pluginassemblies", { ...ASM, content, isolationmode: 2, sourcetype: 0 }))["@entityId"] }; say("+ assembly OutboxPlugin (sandbox, database)"); }

let type = (await api("GET", `plugintypes?$select=plugintypeid&$filter=typename eq '${TYPE}'`)).value[0];
if (!type) { type = { plugintypeid: (await api("POST", "plugintypes", { typename: TYPE, name: TYPE, friendlyname: "Outbox writer", "pluginassemblyid@odata.bind": `/pluginassemblies(${asm.pluginassemblyid})` }))["@entityId"] }; say(`+ plugin type ${TYPE}`); }

const msg = (await api("GET", "sdkmessages?$select=sdkmessageid&$filter=name eq 'Update'")).value[0];
const filter = (await api("GET", `sdkmessagefilters?$select=sdkmessagefilterid&$filter=primaryobjecttypecode eq 'contact' and _sdkmessageid_value eq ${msg.sdkmessageid}`)).value[0];
let step = (await api("GET", `sdkmessageprocessingsteps?$select=sdkmessageprocessingstepid&$filter=name eq '${STEP}'`)).value[0];
if (!step) {
  step = { sdkmessageprocessingstepid: (await api("POST", "sdkmessageprocessingsteps", {
    name: STEP, description: "Writes one srs_outbox row inside the contact update transaction", mode: 0, rank: 1, stage: 40, supporteddeployment: 0, asyncautodelete: false,
    "sdkmessageid@odata.bind": `/sdkmessages(${msg.sdkmessageid})`, "sdkmessagefilterid@odata.bind": `/sdkmessagefilters(${filter.sdkmessagefilterid})`, "plugintypeid@odata.bind": `/plugintypes(${type.plugintypeid})` }))["@entityId"] };
  say("+ step: Update, contact, PostOperation (40), synchronous (mode 0)");
}
const check = await api("GET", `sdkmessageprocessingsteps(${step.sdkmessageprocessingstepid})?$select=stage,mode,statecode`);
const ok = check.stage === 40 && check.mode === 0 && check.statecode === 0;
say(`step read back: stage ${check.stage}, mode ${check.mode} (0 = sync), state ${check.statecode === 0 ? "enabled" : "disabled"}`);
say(ok ? "RESULT: PASS" : "RESULT: FAIL");
writeFileSync(new URL("../evidence/register.log", import.meta.url), log.join("\n") + "\n");
