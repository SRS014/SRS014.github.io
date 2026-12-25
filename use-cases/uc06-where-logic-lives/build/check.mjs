// UC6: clears assignments (clear) or checks the rows a run wrote (check <runTag> <outName> [jsonFromCanvas]).
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { connect } from "../../tools/dataverse.mjs";
const [cmd, tag, outName, extraFile] = process.argv.slice(2);
const { api } = await connect();
if (cmd === "clear") {
  const old = (await api("GET", "srs_assignments?$select=srs_assignmentid")).value;
  let i = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (i < old.length) await api("DELETE", `srs_assignments(${old[i++].srs_assignmentid})`); }));
  console.log(`cleared ${old.length}`); process.exit(0);
}
const rows = (await api("GET", `srs_assignments?$select=srs_name&$filter=srs_run eq '${tag}'&$expand=srs_worktask($select=srs_name,srs_requiredskill),srs_resource($select=srs_name,srs_skill)`)).value;
const allTasks = (await api("GET", "srs_worktasks?$select=srs_name,srs_requiredskill")).value;
const skills = new Set((await api("GET", "srs_resources?$select=srs_skill")).value.map((r) => r.srs_skill));
const expected = new Set(allTasks.filter((t) => skills.has(t.srs_requiredskill)).map((t) => t.srs_name));
const got = rows.map((r) => r.srs_worktask?.srs_name);
const skillMatches = rows.every((r) => r.srs_resource?.srs_skill === r.srs_worktask?.srs_requiredskill);
const sameTaskSet = got.length === expected.size && new Set(got).size === got.length && got.every((n) => expected.has(n));
const extra = extraFile ? JSON.parse(readFileSync(extraFile, "utf8")) : {};
const result = { ...extra, tag, assignments: rows.length, expected: expected.size, skillMatches, sameTaskSet, result: skillMatches && sameTaskSet ? "pass" : "fail", checkedAt: new Date().toISOString() };
mkdirSync(new URL("../evidence/runs/", import.meta.url), { recursive: true });
writeFileSync(new URL(`../evidence/runs/${outName}.json`, import.meta.url), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
