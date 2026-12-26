// pa app push put the code app in the environment's preferred solution. This adds it to
// SRSQuoteScreen (component type 300, canvas app) so it exports with the table. APP_ID from env.
import { connect } from "../../tools/dataverse.mjs";
const { api } = await connect();
await api("POST", "AddSolutionComponent", { ComponentId: process.env.APP_ID, ComponentType: 300, SolutionUniqueName: "SRSQuoteScreen", AddRequiredComponents: false });
console.log("added code app to SRSQuoteScreen");
