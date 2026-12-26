// Lists the custom text columns on srs_serviceorder (read-only).
import { connect } from "../../tools/dataverse.mjs";
const { api } = await connect();
const r = await api("GET", "EntityDefinitions(LogicalName='srs_serviceorder')/Attributes/Microsoft.Dynamics.CRM.StringAttributeMetadata?$select=LogicalName,MaxLength,Description,IsCustomAttribute&$filter=IsCustomAttribute eq true");
for (const a of r.value) console.log(a.LogicalName, a.MaxLength, JSON.stringify(a.Description?.UserLocalizedLabel?.Label ?? ""));
