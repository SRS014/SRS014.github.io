# UC10 build results

Built 26 Dec 2026 (Asia/Dhaka) in the Northlift Trial environment and its Microsoft 365 tenant.

| # | Step | Result |
| --- | --- | --- |
| 1 | 3 policy files in SharePoint; `srs_hrcase` and `srs_leavebalance` with 5 rows each | **Pass.** The tenant has SharePoint (Microsoft 365 E5 Developer licence). I created a communication site, "Meridian HR Policies (fictional)", and uploaded the three files from [../policies/](../policies/) to its Documents library through the SharePoint REST API in the signed-in browser ([screenshot](../../../public/projects/hr-agent-work-iq-dataverse/sharepoint-policies.png)). [../build/provision.mjs](../build/provision.mjs) created the `SRSHRContext` solution, both tables, an "SRS HR Employee" role (read own rows only) and 5 rows each ([provision.json](provision.json)). |
| 2 | Standard-harness agent: policies as knowledge, Dataverse MCP for cases and balances | **Not run: the standard harness isn't in the licence.** Rechecked today: the Agent (Standard) tile on *Explore what else is possible with agents* says "This build option isn't included in your current license" ([screenshot](../../../public/projects/hr-agent-work-iq-dataverse/standard-agent-licence.png)). Chats would also need Copilot Credits, and the environment has none (paid). Instructions written in [../agent/instructions.md](../agent/instructions.md). **Stand-in: 7 of 7 pass** (below). |
| 3 | 10 test questions, marked for Work IQ | **Written; agent answers not run.** [results.csv](results.csv): 3 policy, 3 case, 2 balance, 2 "my context". Q9 and Q10 need Work IQ. The 5 case and balance questions passed as Web API stand-ins. |
| 4 | Work IQ design on paper, with estimator output | **Pass.** [work-iq-design.md](work-iq-design.md). Estimator: 2,760 Copilot Credits a month for the standard agent on my traffic assumptions ([estimator-output.jpg](estimator-output.jpg)). The estimator has no option for the Microsoft Copilot harness, so Work IQ wasn't estimated. |
| 5 | Export | **Pass.** `SRSHRContext` (2 tables and the role) exported and unpacked to [../solution/](../solution/). |

## Stand-in for step 2

[../build/context-standin.mjs](../build/context-standin.mjs) asks the five case and balance questions as the Web API calls the Dataverse MCP tools would make, impersonating the UC5 test user, who has only the SRS HR Employee role on these tables. Output: [context-standin.json](context-standin.json).

| Check | Result |
| --- | --- |
| Q4 finds the employee's laptop claim, Waiting on HR | Pass |
| Q5 lists only the employee's one open case | Pass |
| Q6 finds nothing for a colleague's paternity leave case | Pass |
| Q7 annual leave remaining is 7.5 | Pass |
| Q8 sick days taken is 2 | Pass |
| The employee sees 2 of 5 cases and 2 of 5 balances | Pass |
| Every stored balance adds up (entitled minus taken equals remaining) | Pass |

This shows the data and the row security give the right answers. It doesn't show the agent would pick the right source, call the tool correctly, or word the answer well.

## Notes

- **First provisioning run failed** after creating the tables: the test user couldn't own a row without read access ("missing prvReadsrs_hrcase privilege"). I added the role to the script and ran it again. The failed insert used up case number HR-1000, so cases start at HR-1001. The first run's log was replaced by the second, because it held IDs.
- **Ownership stands in for "the employee".** Rows owned by the test user are "my" rows. Rows owned by me stand in for other employees. There's no separate employee lookup column.
- **The SharePoint site and the role stay in place** for a later agent build. The site holds only the three fictional policies.
- I didn't add Work IQ to any agent, and didn't open a test chat.
