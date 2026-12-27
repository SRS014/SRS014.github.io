// UC6: compares which resource each task got, across every saved run, against azure-run1.
// Writes evidence/picks-comparison.json. Runs with no saved picks (the canvas runs) are listed as such.
//   node build/compare-picks.mjs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const dir = new URL("../evidence/runs/", import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
const ref = JSON.parse(readFileSync(new URL("azure-run1.json", dir), "utf8")).picks;
const runs = files.map((f) => {
  const d = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
  if (!d.picks) return { run: f.replace(".json", ""), picksSaved: false };
  const diff = Object.keys({ ...ref, ...d.picks }).filter((k) => ref[k] !== d.picks[k]);
  return { run: f.replace(".json", ""), picksSaved: true, tasks: Object.keys(d.picks).length, differentFromAzureRun1: diff.length };
});
const perResource = Object.values(ref).reduce((a, r) => ((a[r] = (a[r] ?? 0) + 1), a), {});
const out = {
  checkedAt: new Date().toISOString(), reference: "azure-run1",
  runs,
  summary: {
    runsWithPicks: runs.filter((r) => r.picksSaved).length,
    identicalToReference: runs.filter((r) => r.picksSaved && r.differentFromAzureRun1 === 0).length,
    runsWithoutPicks: runs.filter((r) => !r.picksSaved).map((r) => r.run),
  },
  resourcesUsedByTheRule: { count: Object.keys(perResource).length, of: 20, tasksPerResource: perResource },
};
writeFileSync(new URL("../evidence/picks-comparison.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out.summary), JSON.stringify(out.resourcesUsedByTheRule));
