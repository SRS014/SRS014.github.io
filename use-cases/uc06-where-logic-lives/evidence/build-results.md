# UC6 build results (26 Dec 2026)

| # | Step | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Tables + 200 seed rows | Pass: 20 / 10 / 170 | `row-counts.json`, `provision.log` |
| 2 | Canvas app with the nested ForAll, 3 timed runs | Pass, timed with a label in the app and a network listener, not Monitor | `runs/canvas-slow-run*.json`, `canvas-runs.log`, `../canvas/Screen1.fx.yaml` |
| 3 | Power Fx function, called from the app, 3 timed runs | Pass: the same 142 tasks assigned (canvas runs saved no picks; the code runs' picks are identical, see `picks-comparison.json`) | `runs/canvas-fx-run*.json`, `runs/fx-run*.json`, `timing-runs.log`, `../function/AllocateLocation.fx` |
| 4 | Azure Function locally, 3 timed runs | Pass: same 142 assignments, picks identical to the function and replay runs | `runs/azure-run*.json`, `azure-runs.log`, `func-start.log`, `core-tools-install.log` |
| 5 | Comparison table | Done | `comparison.md` |
| | Solution export and unpack | Pass | `SRSAllocation.zip`, `../solution/` |

Notes:
- Monitor wasn't used. The app shows its own elapsed time (`Now()` before and after) and Playwright counted every request the browser sent to Dataverse during the run. That gives the same two numbers the checklist asks for.
- Core Tools: `npm i -g azure-functions-core-tools@4` installed the package, but npm 11 blocked its download script. Running that script (`lib/install.js`) finished the same install.
- The canvas app was created outside a solution, so it isn't in `SRSAllocation`. Its screen is saved as YAML in `../canvas/`. The `.msapp` and package files were left out because they carry the environment address.
- The custom API with a C# plug-in wasn't built, as the README says.
