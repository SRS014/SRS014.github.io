// UC4: creates the SRSITHelpDesk solution (srs publisher from UC3) and the srs_ticket table.
// Safe to re-run.
//
//   cd use-cases/tools && npm install
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com node ../uc04-it-helpdesk-agent/build/provision.mjs
import { connect, label, required } from "../../tools/dataverse.mjs";

const PUBLISHER = { uniquename: "srsportfolio", friendlyname: "Sohan portfolio builds", customizationprefix: "srs", customizationoptionvalueprefix: 10577 };
const SOLUTION = { uniquename: "SRSITHelpDesk", friendlyname: "SRS IT Help Desk", version: "1.0.0.0" };
const OPT = PUBLISHER.customizationoptionvalueprefix * 10000;
const T = "srs_ticket";

const choice = (SchemaName, DisplayName, options) => ({
  "@odata.type": "Microsoft.Dynamics.CRM.PicklistAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false),
  OptionSet: { "@odata.type": "Microsoft.Dynamics.CRM.OptionSetMetadata", IsGlobal: false, OptionSetType: "Picklist",
    Options: options.map((o, i) => ({ Value: OPT + i, Label: label(o) })) },
  ...(SchemaName === "srs_status" ? { DefaultFormValue: OPT } : {}),
});
const columns = [
  { "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName: "srs_ticketnumber", DisplayName: label("Ticket number"),
    RequiredLevel: required(false), MaxLength: 20, FormatName: { Value: "Text" }, AutoNumberFormat: "TKT-{SEQNUM:4}" },
  { "@odata.type": "Microsoft.Dynamics.CRM.MemoAttributeMetadata", SchemaName: "srs_description", DisplayName: label("Description"),
    RequiredLevel: required(false), MaxLength: 2000, Format: "TextArea" },
  choice("srs_category", "Category", ["Hardware", "Software", "Network", "Printer", "Account", "Other"]),
  choice("srs_urgency", "Urgency", ["Low", "Medium", "High"]),
  choice("srs_status", "Status", ["Open", "In progress", "Resolved", "Closed"]),
];

const { url, api: api0 } = await connect();
const { api } = await connect({ solution: SOLUTION.uniquename });
console.log("Connected.");

let pub = (await api0("GET", `publishers?$select=publisherid&$filter=uniquename eq '${PUBLISHER.uniquename}'`)).value[0];
if (!pub) pub = { publisherid: (await api0("POST", "publishers", PUBLISHER))["@entityId"] }, console.log("+ publisher srs");
if (!(await api0("GET", `solutions?$select=solutionid&$filter=uniquename eq '${SOLUTION.uniquename}'`)).value.length) {
  await api0("POST", "solutions", { ...SOLUTION, "publisherid@odata.bind": `/publishers(${pub.publisherid})` });
  console.log(`+ solution ${SOLUTION.uniquename}`);
}

if (!(await api("GET", `EntityDefinitions(LogicalName='${T}')?$select=LogicalName`, undefined, { allow404: true }))) {
  await api("POST", "EntityDefinitions", {
    "@odata.type": "Microsoft.Dynamics.CRM.EntityMetadata", SchemaName: T, DisplayName: label("Ticket"),
    DisplayCollectionName: label("Tickets"), Description: label("UC4 IT ticket (Meridian Manufacturing, fictional)"),
    OwnershipType: "UserOwned", IsActivity: false, HasActivities: false, HasNotes: false,
    Attributes: [{ "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName: "srs_title", IsPrimaryName: true,
      DisplayName: label("Title"), RequiredLevel: required(true), MaxLength: 200, FormatName: { Value: "Text" } }],
  });
  console.log(`+ table ${T}`);
}
for (const col of columns) {
  const ln = col.SchemaName.toLowerCase();
  if (await api("GET", `EntityDefinitions(LogicalName='${T}')/Attributes(LogicalName='${ln}')?$select=LogicalName`, undefined, { allow404: true })) continue;
  await api("POST", `EntityDefinitions(LogicalName='${T}')/Attributes`, col);
  console.log(`  + ${ln}`);
}
const rel = "srs_systemuser_ticket_requester";
if (!(await api("GET", `RelationshipDefinitions(SchemaName='${rel}')?$select=SchemaName`, undefined, { allow404: true }))) {
  await api("POST", "RelationshipDefinitions", {
    "@odata.type": "Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata", SchemaName: rel, ReferencedEntity: "systemuser", ReferencingEntity: T,
    CascadeConfiguration: { Assign: "NoCascade", Delete: "RemoveLink", Merge: "NoCascade", Reparent: "NoCascade", Share: "NoCascade", Unshare: "NoCascade", RollupView: "NoCascade" },
    Lookup: { "@odata.type": "Microsoft.Dynamics.CRM.LookupAttributeMetadata", SchemaName: "srs_requester", DisplayName: label("Requester"), RequiredLevel: required(false) },
  });
  console.log(`+ lookup srs_requester -> systemuser`);
}
await api0("POST", "PublishAllXml", {});
const meta = await api("GET", `EntityDefinitions(LogicalName='${T}')?$select=EntitySetName&$expand=Attributes($select=LogicalName,AttributeType;$filter=IsCustomAttribute eq true)`);
console.log(JSON.stringify({ entitySet: meta.EntitySetName, columns: meta.Attributes.map((a) => `${a.LogicalName}:${a.AttributeType}`).sort() }, null, 1));
