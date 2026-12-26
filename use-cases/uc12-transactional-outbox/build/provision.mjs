// UC12: creates the SRSOutbox solution and the srs_outbox table. Safe to re-run.
//
//   cd use-cases/tools && npm install
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com node ../uc12-transactional-outbox/build/provision.mjs
import { writeFileSync } from "node:fs";
import { connect, label, required } from "../../tools/dataverse.mjs";

const PUBLISHER = { uniquename: "srsportfolio", friendlyname: "Sohan portfolio builds", customizationprefix: "srs", customizationoptionvalueprefix: 10577 };
const SOLUTION = { uniquename: "SRSOutbox", friendlyname: "SRS Transactional Outbox", version: "1.0.0.0" };
const OPT = PUBLISHER.customizationoptionvalueprefix * 10000;
const T = "srs_outbox";
export const STATUS = { Pending: OPT, Sent: OPT + 1, Failed: OPT + 2 };

const str = (SchemaName, DisplayName, MaxLength = 200) => ({ "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), MaxLength, FormatName: { Value: "Text" } });
const memo = (SchemaName, DisplayName) => ({ "@odata.type": "Microsoft.Dynamics.CRM.MemoAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), MaxLength: 10000, Format: "TextArea" });
const int = (SchemaName, DisplayName) => ({ "@odata.type": "Microsoft.Dynamics.CRM.IntegerAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), MinValue: 0, MaxValue: 100000, Format: "None" });
const choice = (SchemaName, DisplayName, options) => ({ "@odata.type": "Microsoft.Dynamics.CRM.PicklistAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false),
  OptionSet: { "@odata.type": "Microsoft.Dynamics.CRM.OptionSetMetadata", IsGlobal: false, OptionSetType: "Picklist", Options: options.map((o, i) => ({ Value: OPT + i, Label: label(o) })) } });

const columns = [str("srs_entity", "Entity", 100), str("srs_recordid", "Record ID", 100), memo("srs_payload", "Payload (JSON)"),
  choice("srs_status", "Status", Object.keys(STATUS)), int("srs_attempts", "Attempts"), str("srs_lasterror", "Last error", 1000)];

const log = [];
const say = (s) => { console.log(s); log.push(s); };
const { api: api0 } = await connect();
const { api } = await connect({ solution: SOLUTION.uniquename });
let pub = (await api0("GET", `publishers?$select=publisherid&$filter=uniquename eq '${PUBLISHER.uniquename}'`)).value[0];
if (!pub) pub = { publisherid: (await api0("POST", "publishers", PUBLISHER))["@entityId"] };
if (!(await api0("GET", `solutions?$select=solutionid&$filter=uniquename eq '${SOLUTION.uniquename}'`)).value.length) {
  await api0("POST", "solutions", { ...SOLUTION, "publisherid@odata.bind": `/publishers(${pub.publisherid})` }); say(`+ solution ${SOLUTION.uniquename}`);
}
if (!(await api("GET", `EntityDefinitions(LogicalName='${T}')?$select=LogicalName`, undefined, { allow404: true }))) {
  await api("POST", "EntityDefinitions", { "@odata.type": "Microsoft.Dynamics.CRM.EntityMetadata", SchemaName: T, DisplayName: label("Outbox message"), DisplayCollectionName: label("Outbox messages"),
    Description: label("UC12 transactional outbox (Corvane Facilities, fictional)"), OwnershipType: "UserOwned", IsActivity: false, HasActivities: false, HasNotes: false,
    Attributes: [{ ...str("srs_messageid", "Message ID", 100), IsPrimaryName: true, RequiredLevel: required(true) }] });
  say(`+ table ${T}`);
}
for (const col of columns) {
  const ln = col.SchemaName.toLowerCase();
  if (await api("GET", `EntityDefinitions(LogicalName='${T}')/Attributes(LogicalName='${ln}')?$select=LogicalName`, undefined, { allow404: true })) continue;
  await api("POST", `EntityDefinitions(LogicalName='${T}')/Attributes`, col); say(`  + ${T}.${ln}`);
}
await api0("POST", "PublishAllXml", {});
const def = await api0("GET", `EntityDefinitions(LogicalName='${T}')?$select=EntitySetName&$expand=Attributes($select=LogicalName;$filter=IsCustomAttribute eq true)`);
const got = def.Attributes.map((a) => a.LogicalName).sort();
const want = ["srs_messageid", ...columns.map((c) => c.SchemaName.toLowerCase())].sort();
const missing = want.filter((w) => !got.includes(w));
say(`entity set: ${def.EntitySetName}; columns present: ${want.length - missing.length}/${want.length}${missing.length ? "; missing " + missing.join(",") : ""}`);
say(missing.length ? "RESULT: FAIL" : "RESULT: PASS");
writeFileSync(new URL("../evidence/provision.log", import.meta.url), log.join("\n") + "\n");
