// UC6: times the same allocation three ways against the trial environment, and checks every run's output.
//   node time-runs.mjs replay|fx|azure <runNo>
// replay : the canvas nested-ForAll request pattern, replayed through the Web API (1 Filter + 1 Patch per task).
//          This is NOT the canvas app itself: it sends the same sequence of requests from this machine.
// fx     : the Dataverse Power Fx function srs_AllocateLocation (preview), called once per location (10 calls).
// azure  : read resources and tasks (2 calls), POST them to the local Azure Function, write the result back
//          in one $batch changeset (1 call).
// Before each run all assignments are deleted, so runs don't see each other's rows.
// "First resource with the skill" needs an order. The replay and Azure paths use created-on order. The
// Power Fx function and the canvas app use LookUp/First, which take Dataverse's default order: in this
// build that gave the same picks, because the resources were created in name order, but it isn't promised.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";

const [mode, runNo = "1"] = process.argv.slice(2);
const FUNC_URL = process.env.FUNC_URL ?? "http://localhost:7071/api/allocate";
const { url, api } = await connect();
let requests = 0;
const call = (...a) => { requests++; return api(...a); };
async function pool(items, fn, n = 8) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k]); } })); }

// clear
const old = (await api("GET", "srs_assignments?$select=srs_assignmentid")).value;
await pool(old, (a) => api("DELETE", `srs_assignments(${a.srs_assignmentid})`));
const tag = `${mode}-run${runNo}`;
requests = 0;
const t0 = performance.now();

if (mode === "replay") {
  const locs = (await call("GET", "srs_locations?$select=srs_locationid,srs_name&$orderby=srs_name")).value;
  for (const l of locs) {
    const tasks = (await call("GET", `srs_worktasks?$select=srs_worktaskid,srs_name,srs_requiredskill,srs_hours&$filter=_srs_location_value eq ${l.srs_locationid}`)).value;
    for (const t of tasks) {
      const r = (await call("GET", `srs_resources?$select=srs_resourceid,srs_name&$filter=srs_skill eq '${t.srs_requiredskill}'&$orderby=createdon&$top=1`)).value[0];
      if (!r) continue;
      await call("POST", "srs_assignments", { srs_name: `${t.srs_name} to ${r.srs_name}`, srs_hours: t.srs_hours, srs_run: tag,
        "srs_resource@odata.bind": `/srs_resources(${r.srs_resourceid})`, "srs_worktask@odata.bind": `/srs_worktasks(${t.srs_worktaskid})` });
    }
  }
} else if (mode === "fx") {
  const names = Array.from({ length: 10 }, (_, i) => `LOC-${String(i + 1).padStart(2, "0")}`);
  const outs = [];
  for (const n of names) outs.push((await call("POST", "srs_AllocateLocation", { LocationName: n, RunTag: tag })).Assigned);
  console.log("function outputs:", outs.join(","));
} else if (mode === "azure") {
  const resources = (await call("GET", "srs_resources?$select=srs_resourceid,srs_name,srs_skill&$orderby=createdon")).value;
  const tasks = (await call("GET", "srs_worktasks?$select=srs_worktaskid,srs_name,srs_requiredskill,srs_hours,_srs_location_value")).value;
  const tf = performance.now();
  const res = await fetch(FUNC_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
    resources: resources.map((r) => ({ id: r.srs_resourceid, skill: r.srs_skill })),
    tasks: tasks.map((t) => ({ id: t.srs_worktaskid, location: t._srs_location_value, skill: t.srs_requiredskill, hours: t.srs_hours })) }) });
  requests++;
  if (!res.ok) throw new Error(`function ${res.status}: ${await res.text()}`);
  const out = await res.json();
  console.log(`function: ${out.assignments.length} assigned, ${out.unassigned.length} unassigned, ${out.ms} ms inside, ${Math.round(performance.now() - tf)} ms round trip`);
  const byId = new Map(tasks.map((t) => [t.srs_worktaskid, t])), rById = new Map(resources.map((r) => [r.srs_resourceid, r]));
  const b = `batch_${Date.now()}`, c = `changeset_${Date.now()}`;
  let body = `--${b}\r\nContent-Type: multipart/mixed; boundary=${c}\r\n\r\n`;
  out.assignments.forEach((a, i) => {
    const t = byId.get(a.task), r = rById.get(a.resource);
    body += `--${c}\r\nContent-Type: application/http\r\nContent-Transfer-Encoding: binary\r\nContent-ID: ${i + 1}\r\n\r\nPOST ${url}/api/data/v9.2/srs_assignments HTTP/1.1\r\nContent-Type: application/json\r\n\r\n` +
      JSON.stringify({ srs_name: `${t.srs_name} to ${r.srs_name}`, srs_hours: a.hours, srs_run: tag, "srs_resource@odata.bind": `/srs_resources(${a.resource})`, "srs_worktask@odata.bind": `/srs_worktasks(${a.task})` }) + "\r\n";
  });
  body += `--${c}--\r\n--${b}--\r\n`;
  await call("POST", "$batch", body, { raw: true, headers: { "Content-Type": `multipart/mixed; boundary=${b}` } });
} else throw new Error("mode must be replay, fx or azure");

const ms = Math.round(performance.now() - t0);

// check: one assignment per task that has a matching resource, skill matches, nothing extra
const rows = (await api("GET", `srs_assignments?$select=srs_name,srs_run&$filter=startswith(srs_run,'${tag}')&$expand=srs_worktask($select=srs_name,srs_requiredskill),srs_resource($select=srs_name,srs_skill)`)).value;
const allTasks = (await api("GET", "srs_worktasks?$select=srs_name,srs_requiredskill")).value;
const skills = new Set((await api("GET", "srs_resources?$select=srs_skill")).value.map((r) => r.srs_skill));
const expected = new Set(allTasks.filter((t) => skills.has(t.srs_requiredskill)).map((t) => t.srs_name));
const got = rows.map((r) => r.srs_worktask?.srs_name);
const skillOk = rows.every((r) => r.srs_resource?.srs_skill === r.srs_worktask?.srs_requiredskill);
const sameSet = got.length === expected.size && new Set(got).size === got.length && got.every((n) => expected.has(n));
const picks = Object.fromEntries(rows.map((r) => [r.srs_worktask.srs_name, r.srs_resource.srs_name]).sort());
let samePicksAsAzureRun1 = null;
try { const ref = JSON.parse(readFileSync(new URL("../evidence/runs/azure-run1.json", import.meta.url), "utf8")).picks; samePicksAsAzureRun1 = Object.keys({ ...ref, ...picks }).every((k) => ref[k] === picks[k]); } catch {}
const result = { mode, run: Number(runNo), tag, ms, requests, assignments: rows.length, expected: expected.size, unassigned: allTasks.length - rows.length,
  skillMatches: skillOk, sameTaskSet: sameSet, samePicksAsAzureRun1, result: skillOk && sameSet ? "pass" : "fail", at: new Date().toISOString() };
mkdirSync(new URL("../evidence/runs/", import.meta.url), { recursive: true });
writeFileSync(new URL(`../evidence/runs/${tag}.json`, import.meta.url), JSON.stringify({ ...result, picks }, null, 2));
console.log(JSON.stringify(result));
