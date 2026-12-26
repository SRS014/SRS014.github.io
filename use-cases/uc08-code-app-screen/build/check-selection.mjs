// UC8 step 2 check: reads srs_quoteselection rows back through the Web API (not through the app)
// and reports which solution holds the code app. App id comes from APP_ID; it isn't printed.
import { connect } from "../../tools/dataverse.mjs";
const { api } = await connect();
const rows = (await api("GET", "srs_quoteselections?$select=srs_name,srs_quoteid,srs_configurationcode,srs_total,createdon&$orderby=createdon desc")).value
  .map(({ srs_name, srs_quoteid, srs_configurationcode, srs_total, createdon }) => ({ srs_name, srs_quoteid, srs_configurationcode, srs_total, createdon }));
const out = { rows, expected: { srs_configurationcode: "CFG-A", srs_total: 39152 } };
out.pass = rows.some((r) => r.srs_quoteid === "Q-24017" && r.srs_configurationcode === "CFG-A" && Number(r.srs_total) === 39152);
if (process.env.APP_ID) {
  const comps = (await api("GET", `solutioncomponents?$select=componenttype&$filter=objectid eq ${process.env.APP_ID}&$expand=solutionid($select=uniquename)`)).value;
  out.appSolutions = comps.map((c) => ({ solution: c.solutionid.uniquename, componenttype: c.componenttype }));
}
console.log(JSON.stringify(out, null, 1));
