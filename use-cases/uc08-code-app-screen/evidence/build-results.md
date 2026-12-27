# UC8 build results

Built 26 Dec 2026 (Asia/Dhaka) in the Northlift Trial environment.

| # | Step | Result |
| --- | --- | --- |
| 1 | Enable code apps; save the sample JSON | **Pass.** Power Platform admin center > Environments > Northlift Trial > Settings > Product > Features > Power Apps Code Apps > Enable code apps: Off to On, saved, still On after a reload ([code-apps-setting.png](../../../public/projects/code-app-vs-custom-page/code-apps-setting.png)). The sample is in [../sample-quote-response.json](../sample-quote-response.json). |
| 2 | Code app: two views, write the selection to `srs_quoteselection` | **Pass.** [../build/provision.mjs](../build/provision.mjs) created the `SRSQuoteScreen` solution and the table ([provision.log](provision.log)). The app ([../code-app/](../code-app/)) was made from Microsoft's Vite template with the npm Power Apps CLI 1.6.0: `pa auth login --device-code`, `pa app init`, `pa app add data-source --connector dataverse --table srs_quoteselection`, `npm run build`, `pa app push`. Unit tests: **9 of 9 pass** (`npm test`). In the published app, choosing CFG-A showed "Saved CFG-A for Q-24017: $39,152". A separate Web API read found the row: Q-24017, CFG-A, 39152 ([selection-check.json](selection-check.json)). Its `appSolutions` list was taken before the app was added to `SRSQuoteScreen`, so it shows only the default solutions; the export below shows the app in `SRSQuoteScreen` (root component type 300). The video run chose CFG-A again, so there are now two such rows. CFG-B's Choose button is disabled by its blocking engineering note. |
| 3 | Custom page with ParseJSON, same views | **Pass, as a canvas screen in Preview, not as an embedded custom page.** Built through the Canvas Authoring coauthoring tools (Studio session opened in the automation browser), compiled, and run in Preview. Same totals as the code app. Pain points recorded in [comparison.md](comparison.md), including a format bug found on screen and fixed. Not saved to the environment, and not added to a model-driven app. |
| 4 | Comparison | **Pass.** [comparison.md](comparison.md) |
| 6 | Export | `SRSQuoteScreen` (table and code app) exported and unpacked to [../solution/](../solution/). The code app landed in the environment's default publisher solution after `pa app push`; [../build/add-app-to-solution.mjs](../build/add-app-to-solution.mjs) added it to `SRSQuoteScreen`. |

## Notes

- **IDs removed.** `power.config.json` (in `code-app/` and in the unpacked solution) held the environment and app IDs. Both are replaced with placeholders in the repo, and the solution zip isn't committed for the same reason.
- **Pushed twice.** I ran `pa app push` twice by mistake; the second push just published a new version.
- **The Power Apps CLI's sign-in** shows as "Power Platform CLI - pac" on the device-code approval page.
- **The README asked to link my 20 April code apps post rather than repeat it.** That post isn't on this site, so I couldn't link it; the owner can add the link.
- The canvas session's join step was done in the automation browser, not by the owner.
