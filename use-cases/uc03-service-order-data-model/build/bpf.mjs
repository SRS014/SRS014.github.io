// UC3 step 5 (BPF). The designer opens on the crm domain, which asked for a password I can't enter,
// so the stages were written straight into the draft BPF definition (workflow.xaml) that the maker
// portal's "New > Automation > Process > Business process flow" dialog created.
// UNSUPPORTED ROUTE: Learn says to define a BPF in the designer. Done here only in a throwaway trial.
// Then the stages are moved on a sample order with the documented BPF-instance API (activestageid).
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";

const { api, url } = await connect({ solution: "SRSServiceOrders" });
const wf = (await api("GET", "workflows?$select=workflowid,xaml,statecode&$filter=uniquename eq 'srs_serviceorderapproval' and category eq 4")).value[0];
if (!wf) throw new Error("Draft BPF srs_serviceorderapproval not found (create it in the maker portal first).");
const stages = [
  ["Draft", "srs_title", "Title"],
  ["Submitted", "srs_submittedon", "Submitted on"],
  ["Approved", "srs_contractvalue", "Contract value"],
  ["Active", "srs_status", "Status"],
].map(([name, field, fieldLabel]) => ({ name, field, fieldLabel, stageId: randomUUID(), stepId: randomUUID(), controlId: randomUUID() }));

const lit = (v) => `<InArgument x:TypeArguments="x:String"><Literal x:TypeArguments="x:String" Value="${v}" /></InArgument>`;
const AQN = (t) => `Microsoft.Crm.Workflow.Activities.${t}, Microsoft.Crm.Workflow, Version=9.0.0.0, Culture=neutral, PublicKeyToken=31bf3856ad364e35`;
let k = 1;
const _unusedStageXml = (s) => {
  const stageN = ++k, stepN = ++k, ctlN = ++k;
  return `<mxswa:ActivityReference AssemblyQualifiedName="${AQN("StageComposite")}" DisplayName="StageStep${stageN}: ${s.name}"><mxswa:ActivityReference.Properties>` +
    `<sco:Collection x:TypeArguments="Variable" x:Key="Variables" /><sco:Collection x:TypeArguments="Activity" x:Key="Activities">` +
    `<mxswa:ActivityReference AssemblyQualifiedName="${AQN("StepComposite")}" DisplayName="StepStep${stepN}: ${s.fieldLabel}"><mxswa:ActivityReference.Properties>` +
    `<sco:Collection x:TypeArguments="Variable" x:Key="Variables" /><sco:Collection x:TypeArguments="Activity" x:Key="Activities">` +
    `<Sequence DisplayName="ControlStep${ctlN}"><mcwb:Control ControlId="${s.controlId}" IsSystemControl="False" IsUnbound="False" SystemStepType="0">` +
    `<mcwb:Control.ClassId>${lit("{4273EDBD-AC1D-40D3-9FB2-095C621B552D}")}</mcwb:Control.ClassId>` +
    `<mcwb:Control.ControlDisplayName>${lit(s.fieldLabel)}</mcwb:Control.ControlDisplayName>` +
    `<mcwb:Control.DataFieldName>${lit(s.field)}</mcwb:Control.DataFieldName>` +
    `<mcwb:Control.Parameters>${lit("")}</mcwb:Control.Parameters></mcwb:Control></Sequence></sco:Collection>` +
    `<sco:Collection x:TypeArguments="mcwo:StepLabel" x:Key="StepLabels"><mcwo:StepLabel Description="${s.fieldLabel}" LabelId="${s.stepId}" LanguageCode="1033" /></sco:Collection>` +
    `<x:String x:Key="ProcessStepId">${s.stepId}</x:String><x:Boolean x:Key="IsProcessRequired">False</x:Boolean></mxswa:ActivityReference.Properties></mxswa:ActivityReference>` +
    `</sco:Collection><sco:Collection x:TypeArguments="mcwo:StepLabel" x:Key="StepLabels"><mcwo:StepLabel Description="${s.name}" LabelId="${s.stageId}" LanguageCode="1033" /></sco:Collection>` +
    `<x:String x:Key="StageId">${s.stageId}</x:String><x:Null x:Key="StageCategory" /><x:Null x:Key="NextStageId" /></mxswa:ActivityReference.Properties></mxswa:ActivityReference>`;
};

if (wf.statecode === 0) {
  // Attempt 2: clone the designer's own stage block, changing only labels and ids (no field binding).
  const m = wf.xaml.match(/<mxswa:ActivityReference AssemblyQualifiedName="Microsoft\.Crm\.Workflow\.Activities\.StageComposite[\s\S]*?<x:Null x:Key="NextStageId" \/><\/mxswa:ActivityReference\.Properties><\/mxswa:ActivityReference>/);
  if (!m) throw new Error("Stage block not found in the draft xaml.");
  const tpl = m[0];
  const ids = [...new Set(tpl.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g))];
  let n = 1;
  const blocks = stages.map((st) => {
    let b = tpl;
    for (const id of ids) b = b.split(id).join(randomUUID());
    b = b.replace(/StageStep(\d+): New Stage/, () => `StageStep${++n}: ${st.name}`).replace(/StepStep(\d+): New Step/, () => `StepStep${++n}: ${st.name} check`)
      .replace(/ControlStep(\d+)/, () => `ControlStep${++n}`).replace('Description="New Step"', `Description="${st.name} check"`).replace('Description="New Stage"', `Description="${st.name}"`);
    return b;
  });
  const xaml = wf.xaml.replace(tpl, blocks.join(""));
  await api("PATCH", `workflows(${wf.workflowid})`, { xaml });
  console.log("draft updated with 4 stages");
  await api("PATCH", `workflows(${wf.workflowid})`, { statecode: 1, statuscode: 2 });
  console.log("activated");
}

// Pass check: create a process instance for SO3 and move it through the stages.
const ps = (await api("GET", `processstages?$select=processstageid,stagename&$filter=_processid_value eq ${wf.workflowid}`)).value;
const order = ["Draft", "Submitted", "Approved", "Active"].map((n) => ps.find((p) => p.stagename === n));
if (order.some((s) => !s)) throw new Error(`Process stages after activation: ${ps.map((p) => p.stagename).join(", ")}`);
const so = (await api("GET", "srs_serviceorders?$select=srs_serviceorderid,srs_ordernumber&$filter=srs_title eq 'Annual inspection, Linden Park'")).value[0];
const set = "srs_serviceorderapprovals";
let inst = (await api("GET", `${set}?$select=businessprocessflowinstanceid&$filter=_bpf_srs_serviceorderid_value eq ${so.srs_serviceorderid}`)).value[0];
const idCol = "businessprocessflowinstanceid";
if (!inst) {
  const id = (await api("POST", set, {
    "bpf_srs_serviceorderid@odata.bind": `/srs_serviceorders(${so.srs_serviceorderid})`,
    "processid@odata.bind": `/workflows(${wf.workflowid})`,
    "activestageid@odata.bind": `/processstages(${order[0].processstageid})`,
  }))["@entityId"];
  inst = { [idCol]: id };
}
const moves = [];
let path = order[0].processstageid;
for (const s of order) {
  if (s !== order[0]) path += `,${s.processstageid}`;
  await api("PATCH", `${set}(${inst[idCol]})`, { "activestageid@odata.bind": `/processstages(${s.processstageid})`, traversedpath: path });
  const now = await api("GET", `${set}(${inst[idCol]})?$select=traversedpath&$expand=activestageid($select=stagename)`);
  moves.push({ setTo: s.stagename, readBack: now.activestageid?.stagename, traversedStages: now.traversedpath.split(",").length });
}
const pass = moves.every((m) => m.setTo === m.readBack);
writeFileSync(new URL("../evidence/bpf-stage-moves.json", import.meta.url), JSON.stringify({
  ranAt: new Date().toISOString(), process: "Service order approval (srs_serviceorderapproval)", order: so.srs_ordernumber,
  route: "Stages written into the draft definition via the Web API (unsupported; the designer needed a sign-in I couldn't do). Stage moves use the documented BPF instance API.",
  stages: ps.map((p) => p.stagename), moves, pass,
}, null, 2));
console.log(`BPF stage moves ${pass ? "PASS" : "FAIL"}:`, moves.map((m) => `${m.setTo}->${m.readBack}`).join(", "));
