// Prints the agent's id for a local capture run (output goes to a scratch file, not the repo).
import { connect } from "../../tools/dataverse.mjs";
const { api } = await connect();
console.log((await api("GET", "bots?$select=botid&$filter=name eq 'Corvane Service Desk'")).value[0].botid);
