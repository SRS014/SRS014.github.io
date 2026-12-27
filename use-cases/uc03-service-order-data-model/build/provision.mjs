// UC3: creates the srs publisher, the SRSServiceOrders solution, and the four tables,
// columns, local choices and 1:N relationships from ../schema.json. Safe to re-run.
//
//   cd use-cases/tools && npm install
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com node ../uc03-service-order-data-model/build/provision.mjs
import { readFileSync } from "node:fs";
import { connect, label, required } from "../../tools/dataverse.mjs";

const schema = JSON.parse(readFileSync(new URL("../schema.json", import.meta.url), "utf8"));
const PUBLISHER = { uniquename: "srsportfolio", friendlyname: "Sohan portfolio builds", customizationprefix: "srs", customizationoptionvalueprefix: 10577 };
const SOLUTION = { uniquename: schema.solution, friendlyname: "SRS Service Orders", version: "1.0.0.0" };
const OPT = PUBLISHER.customizationoptionvalueprefix * 10000;

const plural = { srs_serviceorder: "Service orders", srs_sla: "SLAs", srs_terminationrequest: "Termination requests", srs_approvaltask: "Approval tasks" };
const display = {
  srs_ordernumber: "Order number", srs_title: "Title", srs_status: "Status", srs_contractvalue: "Contract value",
  srs_submittedon: "Submitted on", srs_slanumber: "SLA number", srs_startdate: "Start date", srs_enddate: "End date",
  srs_name: "Name", srs_reason: "Reason", srs_requestedend: "Requested end date", srs_tasktype: "Task type",
  srs_outcome: "Outcome", srs_comment: "Comment",
};
const lookupDisplay = { srs_customer: "Customer", srs_serviceorder: "Service order", srs_sla: "SLA", srs_terminationrequest: "Termination request" };

function columnBody(col) {
  const common = { SchemaName: col.name, DisplayName: label(display[col.name] ?? col.name), RequiredLevel: required(false) };
  const t = (n) => ({ "@odata.type": `Microsoft.Dynamics.CRM.${n}`, ...common });
  switch (col.type) {
    case "String": return { ...t("StringAttributeMetadata"), MaxLength: col.maxLength ?? 100, FormatName: { Value: "Text" } };
    case "Memo": return { ...t("MemoAttributeMetadata"), MaxLength: col.maxLength ?? 2000, Format: "TextArea" };
    case "DateOnly": return { ...t("DateTimeAttributeMetadata"), Format: "DateOnly", DateTimeBehavior: { Value: "DateOnly" } };
    case "Currency": return { ...t("MoneyAttributeMetadata"), PrecisionSource: 2, MinValue: 0, MaxValue: 1000000000 };
    case "Choice":
      return {
        ...t("PicklistAttributeMetadata"),
        OptionSet: {
          "@odata.type": "Microsoft.Dynamics.CRM.OptionSetMetadata", IsGlobal: false, OptionSetType: "Picklist",
          // A value's number is its place in the list, so retired options keep their place but aren't created.
          Options: col.options.map((o, i) => ({ Value: OPT + i, Label: label(o) })).filter((_, i) => !(col.retiredOptions ?? []).includes(col.options[i])),
        },
      };
    default: throw new Error(`no body for ${col.type}`);
  }
}

const { url, api: api0 } = await connect();
const { api } = await connect({ solution: SOLUTION.uniquename });
console.log(`Connected to ${url}`);

let pub = (await api0("GET", `publishers?$select=publisherid&$filter=uniquename eq '${PUBLISHER.uniquename}'`)).value[0];
if (!pub) pub = { publisherid: (await api0("POST", "publishers", PUBLISHER))["@entityId"] }, console.log("+ publisher srs");
if (!(await api0("GET", `solutions?$select=solutionid&$filter=uniquename eq '${SOLUTION.uniquename}'`)).value.length) {
  await api0("POST", "solutions", { ...SOLUTION, "publisherid@odata.bind": `/publishers(${pub.publisherid})` });
  console.log(`+ solution ${SOLUTION.uniquename}`);
}

for (const table of schema.tables) {
  const name = table.logicalName;
  const primary = table.columns.find((c) => c.name === table.primaryName);
  if (!(await api("GET", `EntityDefinitions(LogicalName='${name}')?$select=LogicalName`, undefined, { allow404: true }))) {
    const prim = {
      "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName: primary.name, IsPrimaryName: true,
      DisplayName: label(display[primary.name]), RequiredLevel: required(primary.type !== "Autonumber"),
      MaxLength: primary.maxLength ?? 100, FormatName: { Value: "Text" },
      ...(primary.type === "Autonumber" ? { AutoNumberFormat: primary.format.replace("SEQNUM:4", "SEQNUM:4") } : {}),
    };
    await api("POST", "EntityDefinitions", {
      "@odata.type": "Microsoft.Dynamics.CRM.EntityMetadata", SchemaName: name, DisplayName: label(table.displayName),
      DisplayCollectionName: label(plural[name]), Description: label(`UC3 ${table.displayName} (Corvane Facilities, fictional)`),
      OwnershipType: table.ownership, IsActivity: false, HasActivities: false, HasNotes: true,
      IsAuditEnabled: { Value: true, CanBeChanged: true, ManagedPropertyLogicalName: "canmodifyauditsettings" },
      Attributes: [prim],
    });
    console.log(`+ table ${name}`);
  }
  for (const col of table.columns) {
    if (col.name === table.primaryName || col.type === "Lookup") continue;
    if (await api("GET", `EntityDefinitions(LogicalName='${name}')/Attributes(LogicalName='${col.name}')?$select=LogicalName`, undefined, { allow404: true })) continue;
    await api("POST", `EntityDefinitions(LogicalName='${name}')/Attributes`, columnBody(col));
    console.log(`  + ${name}.${col.name}`);
  }
}

// Retired choice values: delete them if an earlier run created them, once no row uses them.
for (const table of schema.tables)
  for (const col of table.columns.filter((c) => c.type === "Choice" && c.retiredOptions?.length))
    for (const text of col.retiredOptions) {
      const value = OPT + col.options.indexOf(text);
      const meta = await api("GET", `EntityDefinitions(LogicalName='${table.logicalName}')/Attributes(LogicalName='${col.name}')/Microsoft.Dynamics.CRM.PicklistAttributeMetadata?$select=LogicalName&$expand=OptionSet($select=Options)`);
      if (!meta.OptionSet.Options.some((o) => o.Value === value)) continue;
      const set = (await api("GET", `EntityDefinitions(LogicalName='${table.logicalName}')?$select=EntitySetName`)).EntitySetName;
      const inUse = (await api("GET", `${set}?$select=${col.name}&$filter=${col.name} eq ${value}&$top=1`)).value.length;
      if (inUse) throw new Error(`${table.logicalName}.${col.name} '${text}' is still used by rows. Change them before retiring it.`);
      await api("POST", "DeleteOptionValue", { EntityLogicalName: table.logicalName, AttributeLogicalName: col.name, Value: value });
      console.log(`- ${table.logicalName}.${col.name} option '${text}' (${value}) retired`);
    }

// 1:N relationships (lookups). Restrict delete where the child must not be orphaned.
const rels = [];
for (const table of schema.tables)
  for (const col of table.columns.filter((c) => c.type === "Lookup"))
    rels.push({ referenced: col.target, referencing: table.logicalName, lookup: col.name, delete: /restrict/i.test(col.relationship ?? "") || col.target === "account" ? "Restrict" : "RemoveLink" });
for (const r of rels) {
  const schemaName = `srs_${r.referenced.replace(/^srs_/, "")}_${r.referencing.replace(/^srs_/, "")}_${r.lookup.replace(/^srs_/, "")}`;
  const existing = await api("GET", `RelationshipDefinitions(SchemaName='${schemaName}')/Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata`, undefined, { allow404: true });
  if (existing) {
    if (existing.CascadeConfiguration.Delete !== r.delete) {
      // An earlier run created it with a different delete rule: update it in place.
      const { "@odata.context": _ctx, ...body } = existing;
      body["@odata.type"] = "Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata";
      body.CascadeConfiguration.Delete = r.delete;
      await api("PUT", `RelationshipDefinitions(${existing.MetadataId})`, body, { headers: { "MSCRM.MergeLabels": "true" } });
      console.log(`~ relationship ${schemaName} (delete: ${r.delete})`);
    }
    continue;
  }
  await api("POST", "RelationshipDefinitions", {
    "@odata.type": "Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata", SchemaName: schemaName,
    ReferencedEntity: r.referenced, ReferencingEntity: r.referencing,
    CascadeConfiguration: { Assign: "NoCascade", Delete: r.delete, Merge: "NoCascade", Reparent: "NoCascade", Share: "NoCascade", Unshare: "NoCascade", RollupView: "NoCascade" },
    Lookup: { "@odata.type": "Microsoft.Dynamics.CRM.LookupAttributeMetadata", SchemaName: r.lookup, DisplayName: label(lookupDisplay[r.lookup]), RequiredLevel: required(false) },
  });
  console.log(`+ relationship ${schemaName} (delete: ${r.delete})`);
}

// Account is shared master data: add it to the solution without its subcomponents.
const acct = await api("GET", "EntityDefinitions(LogicalName='account')?$select=MetadataId");
await api0("POST", "AddSolutionComponent", { ComponentId: acct.MetadataId, ComponentType: 1, SolutionUniqueName: SOLUTION.uniquename, AddRequiredComponents: false, DoNotIncludeSubcomponents: true });

await api0("POST", "PublishAllXml", {});
console.log("Published.");
