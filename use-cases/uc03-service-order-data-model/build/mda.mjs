// UC3 step 5 (scripted half): main forms, default views, sitemap and the model-driven app
// "Corvane Service Orders" in SRSServiceOrders. The business process flow needs the designer (UI).
import { readFileSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";

const schema = JSON.parse(readFileSync(new URL("../schema.json", import.meta.url), "utf8"));
const SOLUTION = schema.solution;
const APP_NAME = "Corvane Service Orders";
const APP_UNIQUE = "srs_CorvaneServiceOrders";
const { url, api } = await connect({ solution: SOLUTION });

const C = {
  text: "{4273EDBD-AC1D-40D3-9FB2-095C621B552D}", memo: "{E0DECE4B-6FC8-4A8F-A065-082708572369}",
  lookup: "{270BD3DB-D9AF-4782-9025-509E298DEC0A}", choice: "{3EF39988-22BB-4F0B-BBBE-64B5A3748AEE}",
  date: "{5B773807-9FB2-42DB-97C3-7A91EFF8ADFF}", money: "{533B9E00-756B-4312-95A0-DC888637AC78}",
  subgrid: "{E7A81278-8635-4D9E-8D4D-59480B391C5B}",
};
let n = 0;
const gid = () => `{${(++n).toString(16).padStart(8, "0")}-3c3c-4a3a-8a3a-c0c0c0c0c0c0}`;
const cell = ([f, l, c]) => `<cell id="${gid()}"><labels><label description="${l}" languagecode="1033" /></labels><control id="${f}" classid="${c}" datafieldname="${f}" /></cell>`;
const subgrid = (name, label, entity, rel, viewId) =>
  `<cell id="${gid()}" rowspan="6" colspan="1" auto="false"><labels><label description="${label}" languagecode="1033" /></labels>` +
  `<control id="${name}" classid="${C.subgrid}" indicationOfSubgrid="true" uniqueid="${gid()}"><parameters><TargetEntityType>${entity}</TargetEntityType>` +
  `<RelationshipName>${rel}</RelationshipName><ViewId>{${viewId}}</ViewId><IsUserView>false</IsUserView><RecordsPerPage>5</RecordsPerPage>` +
  `<AutoExpand>Fixed</AutoExpand><EnableQuickFind>false</EnableQuickFind><EnableViewPicker>false</EnableViewPicker><EnableJumpBar>false</EnableJumpBar>` +
  `<ChartGridMode>Grid</ChartGridMode><VisualizationId /><IsUserChart>false</IsUserChart><EnableChartPicker>false</EnableChartPicker></parameters></control></cell>`;
const section = (label, cells) => `<section showlabel="true" showbar="false" id="${gid()}" columns="1"><labels><label description="${label}" languagecode="1033" /></labels><rows>${cells.map((c) => `<row>${c}</row>`).join("")}</rows></section>`;
const formXml = (sectionsLeft, sectionsRight = []) =>
  `<form shownavigationbar="false" showImage="false" maxWidth="1920"><tabs><tab verticallayout="true" id="${gid()}" IsUserDefined="1" expanded="true" showlabel="false">` +
  `<labels><label description="General" languagecode="1033" /></labels><columns><column width="${sectionsRight.length ? "50%" : "100%"}"><sections>${sectionsLeft.join("")}</sections></column>` +
  (sectionsRight.length ? `<column width="50%"><sections>${sectionsRight.join("")}</sections></column>` : "") + `</columns></tab></tabs></form>`;

async function associatedView(entity) {
  return (await api("GET", `savedqueries?$select=savedqueryid&$filter=returnedtypecode eq '${entity}' and querytype eq 2`)).value[0].savedqueryid;
}
async function mainForm(entity) {
  return (await api("GET", `systemforms?$select=formid&$filter=objecttypecode eq '${entity}' and type eq 2`)).value[0].formid;
}
async function setForm(entity, xml) {
  const id = await mainForm(entity);
  await api("PATCH", `systemforms(${id})`, { formxml: xml });
  return id;
}
async function setDefaultView(entity, cols, idCol, order) {
  const v = (await api("GET", `savedqueries?$select=savedqueryid&$filter=returnedtypecode eq '${entity}' and querytype eq 0 and isdefault eq true`)).value[0];
  const fetchxml = `<fetch version="1.0" mapping="logical"><entity name="${entity}">${cols.map((c) => `<attribute name="${c}" />`).join("")}<attribute name="${idCol}" /><order attribute="${order}" descending="false" /><filter type="and"><condition attribute="statecode" operator="eq" value="0" /></filter></entity></fetch>`;
  const layoutxml = `<grid name="resultset" object="1" jump="${cols[0]}" select="1" icon="1" preview="1"><row name="result" id="${idCol}">${cols.map((c) => `<cell name="${c}" width="150" />`).join("")}</row></grid>`;
  await api("PATCH", `savedqueries(${v.savedqueryid})`, { fetchxml, layoutxml });
  return v.savedqueryid;
}

const slaView = await associatedView("srs_sla");
const taskView = await associatedView("srs_approvaltask");
const termView = await associatedView("srs_terminationrequest");
n = 0x100;
const forms = [
  await setForm("srs_serviceorder", formXml(
    [section("Order", [cell(["srs_ordernumber", "Order number", C.text]), cell(["srs_title", "Title", C.text]), cell(["srs_customer", "Customer", C.lookup]), cell(["srs_status", "Status", C.choice]), cell(["srs_contractvalue", "Contract value", C.money]), cell(["srs_submittedon", "Submitted on", C.date]), cell(["ownerid", "Owner", C.lookup])])],
    [section("SLAs", [subgrid("slas", "SLAs", "srs_sla", "srs_serviceorder_sla_serviceorder", slaView)]), section("Approval tasks", [subgrid("tasks", "Approval tasks", "srs_approvaltask", "srs_serviceorder_approvaltask_serviceorder", taskView)])])),
  await setForm("srs_sla", formXml(
    [section("SLA", [cell(["srs_slanumber", "SLA number", C.text]), cell(["srs_serviceorder", "Service order", C.lookup]), cell(["srs_startdate", "Start date", C.date]), cell(["srs_enddate", "End date", C.date]), cell(["srs_status", "Status", C.choice])])],
    [section("Termination requests", [subgrid("terms", "Termination requests", "srs_terminationrequest", "srs_sla_terminationrequest_sla", termView)])])),
  await setForm("srs_terminationrequest", formXml(
    [section("Termination", [cell(["srs_name", "Name", C.text]), cell(["srs_sla", "SLA", C.lookup]), cell(["srs_reason", "Reason", C.memo]), cell(["srs_requestedend", "Requested end date", C.date]), cell(["srs_status", "Status", C.choice])])],
    [section("Approval tasks", [subgrid("tasks", "Approval tasks", "srs_approvaltask", "srs_terminationrequest_approvaltask_terminationrequest", taskView)])])),
  await setForm("srs_approvaltask", formXml(
    [section("Task", [cell(["srs_name", "Name", C.text]), cell(["srs_tasktype", "Task type", C.choice]), cell(["srs_outcome", "Outcome", C.choice]), cell(["srs_serviceorder", "Service order", C.lookup]), cell(["srs_terminationrequest", "Termination request", C.lookup]), cell(["srs_comment", "Comment", C.memo])])])),
];
console.log("forms updated");
const views = [
  await setDefaultView("srs_serviceorder", ["srs_ordernumber", "srs_title", "srs_customer", "srs_status", "srs_contractvalue", "ownerid"], "srs_serviceorderid", "srs_ordernumber"),
  await setDefaultView("srs_sla", ["srs_slanumber", "srs_serviceorder", "srs_startdate", "srs_enddate", "srs_status"], "srs_slaid", "srs_enddate"),
  await setDefaultView("srs_terminationrequest", ["srs_name", "srs_sla", "srs_requestedend", "srs_status"], "srs_terminationrequestid", "srs_name"),
  await setDefaultView("srs_approvaltask", ["srs_name", "srs_tasktype", "srs_outcome", "srs_serviceorder", "srs_terminationrequest"], "srs_approvaltaskid", "srs_name"),
];
// Once an app lists views for a table, users see only the listed views. So list every public view
// (querytype 0) of the four tables, not just the default: "Inactive ...", "My ..." and the rest.
// query-and-views.mjs (next step) adds the views it creates to the app the same way.
const appTables = ["srs_serviceorder", "srs_sla", "srs_terminationrequest", "srs_approvaltask"];
const extraViews = [];
for (const t of appTables)
  for (const q of (await api("GET", `savedqueries?$select=savedqueryid&$filter=returnedtypecode eq '${t}' and querytype eq 0 and isdefault eq false`)).value)
    extraViews.push(q.savedqueryid);
console.log("views updated");

const sub = (id, entity, title) => `<SubArea Id="${id}" Entity="${entity}" Client="All" Sku="All,OnPremise,Live,SPLA"><Titles><Title LCID="1033" Title="${title}" /></Titles></SubArea>`;
const sitemapxml = `<SiteMap IntroducedVersion="7.0.0.0"><Area Id="srs_area" ShowGroups="true"><Titles><Title LCID="1033" Title="Service orders" /></Titles>` +
  `<Group Id="srs_grp_work" IsProfile="false"><Titles><Title LCID="1033" Title="Work" /></Titles>${sub("srs_sub_orders", "srs_serviceorder", "Service orders")}${sub("srs_sub_slas", "srs_sla", "SLAs")}${sub("srs_sub_terms", "srs_terminationrequest", "Termination requests")}${sub("srs_sub_tasks", "srs_approvaltask", "Approval tasks")}</Group>` +
  `<Group Id="srs_grp_ref" IsProfile="false"><Titles><Title LCID="1033" Title="Customers" /></Titles>${sub("srs_sub_accounts", "account", "Accounts")}</Group></Area></SiteMap>`;

async function findApp() {
  const p = (await api("GET", `appmodules?$select=appmoduleid&$filter=uniquename eq '${APP_UNIQUE}'`)).value[0];
  if (p) return p.appmoduleid;
  return (await api("GET", "appmodules/Microsoft.Dynamics.CRM.RetrieveUnpublishedMultiple()?$select=appmoduleid,uniquename")).value.find((a) => a.uniquename === APP_UNIQUE)?.appmoduleid;
}
let appId = await findApp();
if (!appId) {
  try {
    await api("POST", "appmodules", { name: APP_NAME, uniquename: APP_UNIQUE, description: "UC3: service orders, SLAs, terminations and approval tasks (Corvane Facilities, fictional).", clienttype: 4, formfactor: 1, navigationtype: 0, webresourceid: "953b9fac-1e5e-e611-80d6-00155ded156f" });
  } catch (e) {
    if (!/2147155681|80050135/.test(e.message)) throw e;
  }
  appId = await findApp();
  console.log(`+ app ${APP_NAME}`);
}
let sm = (await api("GET", `sitemaps?$select=sitemapid&$filter=sitemapnameunique eq '${APP_UNIQUE}'`)).value[0];
if (sm) await api("PATCH", `sitemaps(${sm.sitemapid})`, { sitemapxml });
else {
  await api("POST", "sitemaps", { sitemapname: APP_NAME, sitemapnameunique: APP_UNIQUE, sitemapxml, isappaware: true });
  sm = (await api("GET", `sitemaps?$select=sitemapid&$filter=sitemapnameunique eq '${APP_UNIQUE}'`)).value[0];
}
const tables = ["srs_serviceorder", "srs_sla", "srs_terminationrequest", "srs_approvaltask", "account"];
const meta = {};
for (const t of tables) meta[t] = (await api("GET", `EntityDefinitions(LogicalName='${t}')?$select=MetadataId`)).MetadataId;
await api("POST", "AddAppComponents", {
  AppId: appId,
  Components: [
    { "@odata.type": "Microsoft.Dynamics.CRM.sitemap", sitemapid: sm.sitemapid },
    ...tables.map((t) => ({ "@odata.type": "Microsoft.Dynamics.CRM.entity", entityid: meta[t] })),
    ...forms.map((formid) => ({ "@odata.type": "Microsoft.Dynamics.CRM.systemform", formid })),
    ...[...views, ...extraViews].map((savedqueryid) => ({ "@odata.type": "Microsoft.Dynamics.CRM.savedquery", savedqueryid })),
  ],
});
for (const [id, type] of [[appId, 80], [sm.sitemapid, 62]]) await api("POST", "AddSolutionComponent", { ComponentId: id, ComponentType: type, SolutionUniqueName: SOLUTION, AddRequiredComponents: false });
const v = await api("GET", `ValidateApp(AppModuleId=${appId})`);
for (const i of v.AppValidationResponse?.ValidationIssueList ?? []) console.log(`  validate: ${i.ErrorType} ${i.Message}`);
await api("POST", "PublishXml", { ParameterXml: `<importexportxml><entities>${tables.slice(0, 4).map((t) => `<entity>${t}</entity>`).join("")}</entities><sitemaps><sitemap>{${sm.sitemapid}}</sitemap></sitemaps><appmodules><appmodule>{${appId}}</appmodule></appmodules></importexportxml>` });
console.log(`Published app ${appId}: ${url}/main.aspx?appid=${appId}`);
