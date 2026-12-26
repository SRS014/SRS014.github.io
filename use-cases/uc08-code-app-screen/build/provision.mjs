// UC8: creates the SRSQuoteScreen solution (srs publisher from UC3) and the srs_quoteselection table.
// Safe to re-run.
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com node ../uc08-code-app-screen/build/provision.mjs
import { connect, label, required } from "../../tools/dataverse.mjs";

const SOLUTION = { uniquename: "SRSQuoteScreen", friendlyname: "SRS Quote Screen", version: "1.0.0.0" };
const T = "srs_quoteselection";
const str = (SchemaName, DisplayName, MaxLength) => ({ "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName,
  DisplayName: label(DisplayName), RequiredLevel: required(false), MaxLength, FormatName: { Value: "Text" } });
const columns = [
  str("srs_quoteid", "Quote ID", 20),
  str("srs_configurationcode", "Configuration code", 20),
  { "@odata.type": "Microsoft.Dynamics.CRM.DecimalAttributeMetadata", SchemaName: "srs_total", DisplayName: label("Total (USD)"),
    RequiredLevel: required(false), Precision: 2, MinValue: 0, MaxValue: 100000000 },
];

const { api: api0 } = await connect();
const { api } = await connect({ solution: SOLUTION.uniquename });
const pub = (await api0("GET", "publishers?$select=publisherid&$filter=uniquename eq 'srsportfolio'")).value[0];
if (!pub) throw new Error("Run UC3 provision first: the srs publisher is missing");
if (!(await api0("GET", `solutions?$select=solutionid&$filter=uniquename eq '${SOLUTION.uniquename}'`)).value.length) {
  await api0("POST", "solutions", { ...SOLUTION, "publisherid@odata.bind": `/publishers(${pub.publisherid})` });
  console.log(`+ solution ${SOLUTION.uniquename}`);
}
if (!(await api("GET", `EntityDefinitions(LogicalName='${T}')?$select=LogicalName`, undefined, { allow404: true }))) {
  await api("POST", "EntityDefinitions", {
    "@odata.type": "Microsoft.Dynamics.CRM.EntityMetadata", SchemaName: T, DisplayName: label("Quote selection"),
    DisplayCollectionName: label("Quote selections"), Description: label("UC8 chosen lift configuration (Liftgear Quotes, fictional)"),
    OwnershipType: "UserOwned", IsActivity: false, HasActivities: false, HasNotes: false,
    Attributes: [{ ...str("srs_name", "Name", 100), IsPrimaryName: true, RequiredLevel: required(true) }],
  });
  console.log(`+ table ${T}`);
}
for (const col of columns) {
  const ln = col.SchemaName.toLowerCase();
  if (await api("GET", `EntityDefinitions(LogicalName='${T}')/Attributes(LogicalName='${ln}')?$select=LogicalName`, undefined, { allow404: true })) continue;
  await api("POST", `EntityDefinitions(LogicalName='${T}')/Attributes`, col);
  console.log(`  + ${ln}`);
}
await api0("POST", "PublishAllXml", {});
const meta = await api("GET", `EntityDefinitions(LogicalName='${T}')?$select=EntitySetName`);
console.log(`entity set: ${meta.EntitySetName}`);
