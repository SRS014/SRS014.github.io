// Reads the UC3 sample data to work out what each of the three asks should return (read-only).
import { connect } from "../../tools/dataverse.mjs";
const { api } = await connect();
const orders = await api("GET", "srs_serviceorders?$select=srs_ordernumber,srs_title,srs_status&$expand=owninguser($select=fullname),owningteam($select=name)&$orderby=srs_ordernumber");
console.log("ORDERS");
for (const o of orders.value) console.log(o.srs_ordernumber, "|", o.srs_title, "| status", o.srs_status, "| owner", o.owningteam ? "team " + o.owningteam.name : "user");
const slas = await api("GET", "srs_slas?$select=srs_slanumber,srs_enddate,srs_startdate,srs_status&$expand=srs_serviceorder($select=srs_ordernumber)&$orderby=srs_enddate");
console.log("SLAS");
for (const s of slas.value) console.log(s.srs_slanumber, "| status", s.srs_status, "| ends", s.srs_enddate?.slice(0, 10), "| order", s.srs_serviceorder?.srs_ordernumber);
const tr = await api("GET", "srs_terminationrequests?$select=srs_name,srs_reason,srs_status,createdon&$expand=srs_sla($select=srs_slanumber)");
console.log("TERMINATION REQUESTS", tr.value.length);
for (const t of tr.value) console.log(t.srs_name, "|", t.srs_reason, "| sla", t.srs_sla?.srs_slanumber, "|", t.createdon.slice(0, 10));
