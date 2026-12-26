# UC6 comparison: same allocation, three homes

All runs: Northlift Trial environment (a Dataverse trial in the US), client in Dhaka, 26 Dec 2026 (Asia/Dhaka).
Data: 20 resources, 10 locations, 170 tasks. Expected result every time: 142 assignments, 28 tasks unassigned
(every sixth task needs "Crane", and no resource has it). Assignments were deleted before every run.
Every run below passed the same check: 142 rows, each resource's skill matches its task, no task twice.
The runs started from code also saved which resource got each task: all 11 match `azure-run1` (`picks-comparison.json`).
The canvas runs saved no picks, so for them only the task set and skills were checked.
Raw results: `runs/*.json`. **These are trial timings from one machine, not production numbers.**

| Where the logic runs | How it was run | Time, 3 runs (ms) | Median | Requests from the client | Transactions | Who maintains it |
| --- | --- | --- | --- | --- | --- | --- |
| Canvas app, nested ForAll | Real canvas app, Studio preview | 51,073 / 49,635 / 55,887 | 51.1 s | 159 / 142 / 142 | One per Patch (142). A failure halfway leaves half the rows | Makers (Power Fx) |
| Same pattern, replayed from code | Node script, 1 Filter + 1 Patch per task, no caching | 110,745 / 109,543 / 92,102 | 109.5 s | 323 each | One per write | n/a (stand-in only) |
| Dataverse function (preview), called from the canvas app | Real canvas app, `Environment.srs_AllocateLocation` once per location | 14,740 / 12,643 / 11,721 | 12.6 s | 11 / 10 / 10 | One per call (10). Learn: "Functions run in the transaction context" | Makers (Power Fx) |
| Dataverse function (preview), called from code | Web API, unbound action `srs_AllocateLocation`, 10 calls | 12,268 / 12,745 / 12,790 | 12.7 s | 10 each | One per call (10) | Makers (Power Fx) |
| Azure Function (local, Core Tools 4.17.0) | Read 2 tables, POST to the function, write back in one `$batch` changeset | 6,050 / 5,438 / 4,799 | 5.4 s | 4 each | Reads separate; the write is one changeset | Developers (JavaScript), plus hosting and an app registration |

Notes:

- The canvas app sent far fewer requests than my replay (142 against 323). The player cached the repeated
  `Filter(Resources, ...)` reads and sent POST `$batch` calls. The replay is the worst case, not what the app does.
- The first canvas run of each button sent one or more extra requests (159 and 11) because it loaded data the
  later runs reused.
- The Azure Function itself took 0 to 2 ms per run. Almost all of its 5 s was reading the two tables and writing
  142 rows. It ran on my laptop, so there was no cold start, no network hop to Azure and no auth to Dataverse from
  Azure. A hosted version would add all three.
- The function version is called 10 times because it allocates one location per call. A version that takes no
  location and does all 170 tasks in one call wasn't built or timed.
- Ratio, my arithmetic: canvas nested ForAll median 51.1 s / canvas calling the function median 12.6 s = about 4 times.
- The custom API with a C# plug-in wasn't built (the README says describe it from Learn).
- Added after the PR #22 review: `replay-run4` repeats the replay with resources ordered by created date, as the
  Azure path does. It is an order check, not a timed comparison run: same picks as `azure-run1`. The function and the
  canvas app take Dataverse's default order, which matched here because the resources were created in order.
- The rule ignores capacity: 5 of the 20 resources get all 142 tasks (28 or 29 each).
- Neither the function nor the canvas buttons skip tasks that already have an assignment, so a second run doubles
  the rows. The function's `Assigned` output is a running total for the run tag, not a count for the location.
