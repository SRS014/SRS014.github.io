# UC6 · Where heavy logic lives: Power Fx function, custom API or Azure Function?

**Company:** Tasklane Field Services (fictional). **Scenario:** [Microsoft Learn: optimize performance of canvas apps](https://learn.microsoft.com/power-platform/architecture/reference-architectures/optimize-performance-canvas-apps). A resource-allocation app loops over resources, locations, tasks and sub-tasks with nested `ForAll`, sending many separate requests to Dataverse.

**Question:** where should complex business logic run: in the canvas app, inside Dataverse (Power Fx function or custom API), or in Azure behind a connector?

## Decision note (draft)

- **Recommendation:** a Dataverse Power Fx function (**preview**) for this case. The logic fits Power Fx, makers must maintain it, and it runs in one transaction in one round trip.
- **Rejected:** a custom API with a C# plug-in (needs .NET skills the makers don't have; keep for external calls or telemetry). An Azure Function behind a custom connector (runs outside the Dataverse transaction; extra hosting).
- **What would change it:** external calls, telemetry, or code Power Fx can't express → custom API. Work beyond the 2-minute plug-in limit or needing scale → Azure Function.

## Design

Tables (in the trial env, own small solution `SRSAllocation`): `srs_resource` (name, skill), `srs_location` (name), `srs_worktask` (location, required skill, hours), `srs_assignment` (resource, task, hours). Seed 200 rows: 20 resources, 10 locations, 170 tasks.

**The slow version (canvas):**

```powerfx
ForAll(Locations As L,
  ForAll(Filter(WorkTasks, Location.Location = L.Location) As T,
    With({r: First(Filter(Resources, Skill = T.'Required skill'))},
      Patch(Assignments, Defaults(Assignments),
        {Resource: r, Task: T, Hours: T.Hours}))))
```

One `Filter` and one `Patch` per task: 170+ round trips.

**The function version:** a Dataverse Power Fx function `srs_AllocateLocation(LocationId)` doing the same work server-side; the app calls it once per location (10 calls) or once in total.

**The Azure version:** [azure-function/allocate.js](azure-function/allocate.js), an HTTP function run locally with Core Tools. It takes the same inputs and returns the assignments; writing them back would need the Web API and is outside one transaction.

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | Tables + 200 seed rows | 0.5 | Counts match |
| 2 | Canvas app with the nested ForAll; time 3 runs with Monitor | 0.5 | Times and request counts saved |
| 3 | Power Fx function; call from app; time 3 runs | 1.5 | Same assignments; times saved |
| 4 | Azure Function locally (`func start`); call with sample input; time | 1.5 | Same assignment list; times saved |
| 5 | One comparison table: round trips, time, transaction, who maintains it | 0.5 | `evidence/comparison.md` |

Skip building the C# custom API; describe it from Learn. Timings in a trial env aren't production numbers: say so.

## Content

- **Title:** Same logic, three homes: Power Fx function, custom API or Azure Function?
- **Hook:** I moved one ForAll out of a canvas app, and the screen stopped waiting.
- **Outline:** 1. The slow pattern and why nested ForAll hurts. 2. Three places the logic can live, timed. 3. A decision table for where logic belongs.

**Review fixes (PR #22, 26 Dec 2026):** "the same assignments" now means the same resource per task where that was recorded. `check.mjs` and `time-runs.mjs` save picks and compare them with `azure-run1`, and `build/compare-picks.mjs` writes `evidence/picks-comparison.json`: all 11 runs with picks are identical, and the 6 canvas runs saved none. The replay now orders resources by created date, like the Azure path (checked in `replay-run4`, not a timed run). Known and left as built, so the timings stay comparable: the deployed function (`function/AllocateLocation.fx`) and the canvas buttons don't skip tasks that already have an assignment, the function's `Assigned` output is a running total for the run tag, and the rule ignores capacity (5 of 20 resources get all 142 tasks).

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/optimize-performance-canvas-apps
- https://learn.microsoft.com/power-apps/maker/data-platform/functions-overview
- https://learn.microsoft.com/power-apps/developer/data-platform/custom-api
- https://learn.microsoft.com/azure/azure-functions/functions-run-local
