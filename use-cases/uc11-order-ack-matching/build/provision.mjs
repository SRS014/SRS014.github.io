// UC11: creates the SRSOrderAck solution with four tables and loads the five purchase orders from
// samples/purchase-orders.json. Safe to re-run. Then reads the POs back and compares them with the JSON.
//
//   cd use-cases/tools && npm install
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com node ../uc11-order-ack-matching/build/provision.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { connect, label, required } from "../../tools/dataverse.mjs";

const PUBLISHER = { uniquename: "srsportfolio", friendlyname: "Sohan portfolio builds", customizationprefix: "srs", customizationoptionvalueprefix: 10577 };
const SOLUTION = { uniquename: "SRSOrderAck", friendlyname: "SRS Order Acknowledgment Matching", version: "1.0.0.0" };
const OPT = PUBLISHER.customizationoptionvalueprefix * 10000;
const PO = "srs_purchaseorder", LINE = "srs_poline", ACK = "srs_acknowledgment", OUT = "srs_matchoutcome";

const str = (SchemaName, DisplayName, MaxLength = 200) => ({ "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), MaxLength, FormatName: { Value: "Text" } });
const memo = (SchemaName, DisplayName) => ({ "@odata.type": "Microsoft.Dynamics.CRM.MemoAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), MaxLength: 10000, Format: "TextArea" });
const dec = (SchemaName, DisplayName, Precision = 2) => ({ "@odata.type": "Microsoft.Dynamics.CRM.DecimalAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), Precision, MinValue: 0, MaxValue: 1000000000 });
const int = (SchemaName, DisplayName) => ({ "@odata.type": "Microsoft.Dynamics.CRM.IntegerAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), MinValue: 0, MaxValue: 100000, Format: "None" });
const date = (SchemaName, DisplayName) => ({ "@odata.type": "Microsoft.Dynamics.CRM.DateTimeAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false), Format: "DateOnly", DateTimeBehavior: { Value: "DateOnly" } });
const choice = (SchemaName, DisplayName, options) => ({ "@odata.type": "Microsoft.Dynamics.CRM.PicklistAttributeMetadata", SchemaName, DisplayName: label(DisplayName), RequiredLevel: required(false),
  OptionSet: { "@odata.type": "Microsoft.Dynamics.CRM.OptionSetMetadata", IsGlobal: false, OptionSetType: "Picklist", Options: options.map((o, i) => ({ Value: OPT + i, Label: label(o) })) } });

export const SOURCES = ["Rules parser", "AI prompt", "Expected extraction (test input)"];
const tables = {
  [PO]: { display: ["Purchase order", "Purchase orders"], primary: ["srs_ponumber", "PO number"], columns: [str("srs_supplier", "Supplier"), date("srs_requesteddelivery", "Requested delivery")] },
  [LINE]: { display: ["PO line", "PO lines"], primary: ["srs_item", "Item"], columns: [int("srs_linenumber", "Line number"), dec("srs_quantity", "Quantity", 2), dec("srs_unitprice", "Unit price", 2)] },
  [ACK]: { display: ["Acknowledgment", "Acknowledgments"], primary: ["srs_name", "Name"], columns: [memo("srs_rawtext", "Raw text"), memo("srs_extraction", "Extraction (JSON)"), choice("srs_extractionsource", "Extraction source", SOURCES)] },
  [OUT]: { display: ["Match outcome", "Match outcomes"], primary: ["srs_name", "Name"], columns: [choice("srs_outcome", "Outcome", ["Match", "Exception"]), memo("srs_reasons", "Reasons"), str("srs_rulesversion", "Rules version", 100)] },
};
const lookups = [[PO, LINE, "srs_purchaseorder", "Purchase order"], [PO, ACK, "srs_purchaseorder", "Purchase order"], [ACK, OUT, "srs_acknowledgment", "Acknowledgment"]];

const { api: api0 } = await connect();
const { api } = await connect({ solution: SOLUTION.uniquename });
let pub = (await api0("GET", `publishers?$select=publisherid&$filter=uniquename eq '${PUBLISHER.uniquename}'`)).value[0];
if (!pub) pub = { publisherid: (await api0("POST", "publishers", PUBLISHER))["@entityId"] };
if (!(await api0("GET", `solutions?$select=solutionid&$filter=uniquename eq '${SOLUTION.uniquename}'`)).value.length) {
  await api0("POST", "solutions", { ...SOLUTION, "publisherid@odata.bind": `/publishers(${pub.publisherid})` }); console.log(`+ solution ${SOLUTION.uniquename}`);
}
for (const [T, def] of Object.entries(tables)) {
  if (!(await api("GET", `EntityDefinitions(LogicalName='${T}')?$select=LogicalName`, undefined, { allow404: true }))) {
    await api("POST", "EntityDefinitions", { "@odata.type": "Microsoft.Dynamics.CRM.EntityMetadata", SchemaName: T, DisplayName: label(def.display[0]), DisplayCollectionName: label(def.display[1]),
      Description: label("UC11 sample table (Corvane Procurement, fictional)"), OwnershipType: "UserOwned", IsActivity: false, HasActivities: false, HasNotes: false,
      Attributes: [{ ...str(def.primary[0], def.primary[1]), IsPrimaryName: true, RequiredLevel: required(true) }] });
    console.log(`+ table ${T}`);
  }
  for (const col of def.columns) {
    const ln = col.SchemaName.toLowerCase();
    if (await api("GET", `EntityDefinitions(LogicalName='${T}')/Attributes(LogicalName='${ln}')?$select=LogicalName`, undefined, { allow404: true })) continue;
    await api("POST", `EntityDefinitions(LogicalName='${T}')/Attributes`, col); console.log(`  + ${T}.${ln}`);
  }
}
for (const [from, to, schema, display] of lookups) {
  const rel = `${schema}_${to}`;
  if (await api("GET", `RelationshipDefinitions(SchemaName='${rel}')?$select=SchemaName`, undefined, { allow404: true })) continue;
  await api("POST", "RelationshipDefinitions", { "@odata.type": "Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata", SchemaName: rel, ReferencedEntity: from, ReferencingEntity: to,
    CascadeConfiguration: { Assign: "NoCascade", Delete: to === LINE ? "Cascade" : "RemoveLink", Merge: "NoCascade", Reparent: "NoCascade", Share: "NoCascade", Unshare: "NoCascade", RollupView: "NoCascade" },
    Lookup: { "@odata.type": "Microsoft.Dynamics.CRM.LookupAttributeMetadata", SchemaName: schema, DisplayName: label(display), RequiredLevel: required(false) } });
  console.log(`+ lookup ${to}.${schema} -> ${from}`);
}
await api0("POST", "PublishAllXml", {});
const set = {};
for (const T of [PO, LINE, ACK, OUT]) set[T] = (await api0("GET", `EntityDefinitions(LogicalName='${T}')?$select=EntitySetName`)).EntitySetName;
const nav = {};
for (const [from, to, schema] of lookups) nav[`${to}.${schema}`] = (await api0("GET", `EntityDefinitions(LogicalName='${to}')/ManyToOneRelationships?$select=ReferencingEntityNavigationPropertyName&$filter=SchemaName eq '${schema}_${to}'`)).value[0].ReferencingEntityNavigationPropertyName;

const pos = JSON.parse(readFileSync(new URL("../samples/purchase-orders.json", import.meta.url), "utf8"));
for (const p of pos) {
  let row = (await api0("GET", `${set[PO]}?$select=srs_purchaseorderid&$filter=srs_ponumber eq '${p.poNumber}'`)).value[0];
  if (row) continue;
  const id = (await api0("POST", set[PO], { srs_ponumber: p.poNumber, srs_supplier: p.supplier, srs_requesteddelivery: p.requestedDelivery }))["@entityId"];
  for (const [i, l] of p.lines.entries()) await api0("POST", set[LINE], { srs_item: l.item, srs_linenumber: i + 1, srs_quantity: l.quantity, srs_unitprice: l.unitPrice, [`${nav[`${LINE}.srs_purchaseorder`]}@odata.bind`]: `/${set[PO]}(${id})` });
  console.log(`+ ${p.poNumber} (${p.lines.length} lines)`);
}
// Read back and compare with the JSON.
const back = (await api0("GET", `${set[PO]}?$select=srs_ponumber,srs_supplier,srs_requesteddelivery&$orderby=srs_ponumber`)).value;
const diffs = [];
for (const p of pos) {
  const r = back.find((b) => b.srs_ponumber === p.poNumber);
  if (!r) { diffs.push(`${p.poNumber} missing`); continue; }
  if (r.srs_supplier !== p.supplier) diffs.push(`${p.poNumber} supplier`);
  if (r.srs_requesteddelivery !== p.requestedDelivery) diffs.push(`${p.poNumber} date ${r.srs_requesteddelivery}`);
  const lines = (await api0("GET", `${set[LINE]}?$select=srs_item,srs_linenumber,srs_quantity,srs_unitprice&$filter=_srs_purchaseorder_value eq ${r.srs_purchaseorderid}&$orderby=srs_linenumber`)).value;
  if (lines.length !== p.lines.length) diffs.push(`${p.poNumber} line count ${lines.length}`);
  p.lines.forEach((l, i) => { const b = lines[i]; if (!b || b.srs_item !== l.item || Number(b.srs_quantity) !== l.quantity || Number(b.srs_unitprice) !== l.unitPrice) diffs.push(`${p.poNumber} line ${i + 1}`); });
}
const out = { ranAt: new Date().toISOString(), entitySets: set, navigation: nav, purchaseOrders: back.length, lines: pos.reduce((n, p) => n + p.lines.length, 0), differences: diffs, pass: diffs.length === 0 && back.length === pos.length };
writeFileSync(new URL("../evidence/provision.json", import.meta.url), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
