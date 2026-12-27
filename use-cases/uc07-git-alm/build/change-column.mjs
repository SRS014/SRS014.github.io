// UC7 step 5: change ONE column in dev (srs_title MaxLength) and publish the table.
//   node change-column.mjs <newMaxLength>
import { connect } from "../../tools/dataverse.mjs";
const newMax = Number(process.argv[2] ?? 250);
const { api } = await connect({ solution: "SRSServiceOrders" });
const path = "EntityDefinitions(LogicalName='srs_serviceorder')/Attributes(LogicalName='srs_title')/Microsoft.Dynamics.CRM.StringAttributeMetadata";
const attr = await api("GET", path);
console.log("before:", attr.MaxLength);
attr.MaxLength = newMax;
delete attr["@odata.context"];
attr["@odata.type"] = "Microsoft.Dynamics.CRM.StringAttributeMetadata";
await api("PUT", "EntityDefinitions(LogicalName='srs_serviceorder')/Attributes(LogicalName='srs_title')", attr, { headers: { "MSCRM.MergeLabels": "true" } });
await api("POST", "PublishXml", { ParameterXml: "<importexportxml><entities><entity>srs_serviceorder</entity></entities></importexportxml>" });
const after = await api("GET", path + "?$select=MaxLength");
console.log("after:", after.MaxLength);
