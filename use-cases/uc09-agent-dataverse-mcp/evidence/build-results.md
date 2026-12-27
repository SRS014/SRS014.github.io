# UC9 build results

Built 26 Dec 2026 (Asia/Dhaka) in the Northlift Trial environment, using the UC3 tables and the UC5 roles and test user. The agent was built in the new Copilot Studio authoring experience, which creates agents on the **Microsoft Copilot harness**, not the standard harness the README planned. I noticed afterwards: the agent has Skills, Memory and Computer use settings (Copilot harness features in Learn's harness comparison), and `configuration.json` names `CLICopilotRecognizer`. Learn: standard harness agents are created from the classic experience.

## What was built

- **Agent "Corvane Service Desk"** in Copilot Studio. Instructions name the three tables and the columns to use, say to answer only from the tools, and forbid updates, deletes and schema changes.
- **One tool: the Microsoft Dataverse MCP Server**, added from Tools > MCP. Authentication: "End user account" (the export shows `authMode: Invoker`).
- **Tool list trimmed to 4 of 17:** `read_query`, `describe`, `search` (metadata) and `create_record` on; the other 13 off. `search_data` wasn't offered: Learn says it only appears when Dataverse search is on.
- **Defaults removed:** the Work IQ tool and the "Search all websites" knowledge source that a new agent starts with.
- **Solution `SRSServiceDeskAgent`** holding the agent, exported and unpacked to [../solution/](../solution/). The agent was created outside a solution, so its schema names use the default publisher prefix (`crbe0_`), not `srs`.

## Steps

| # | Step | Result |
| --- | --- | --- |
| 1 | Agent with the Dataverse MCP server; trim tools | **Pass on the second try.** The first trim looked saved ("Your agent has been saved") but after a reload all 17 tools were on again. The second time I waited longer between Done and Save; after a reload only the 4 stayed on. The export then showed `allowedTools: [read_query, create_record, search, describe]`. The first export, taken before that, had no `allowedTools` at all. That first export wasn't kept: this rests on the build notes. |
| 2 | The three asks as me | **Not run** (no credits; the Copilot harness needs them even to preview). Every message got "This agent can't respond because its environment is out of Copilot Credits. Contact your admin to add more credits." Tried twice (asks 1 and 2). The counter in Preview showed 0 credits. |
| 3 | The same asks with Dataverse knowledge only | **Not run.** Same block: Preview needs credits on this harness. Also not built: Dataverse knowledge needs Dataverse search turned on, and Learn says the search index adds Dataverse capacity cost. |
| 4 | Security test as the UC5 test user | **Agent test not run** (needs credits, and the test user would need to sign in to the test chat). **Stand-in passed:** the same three asks as Web API calls impersonating the test user in SO Requesters only. Sees no December SLAs, can't see SO-1006, and creating a termination request on SLA-1002 is refused ("does not have AppendToAccess right(s) ... of entity SLA"). Team membership restored afterwards. Only the refusal half of the pass rule was tested: the requester has no SLAs, so "the create succeeds for an SLA they can see" wasn't. [security-standin.json](security-standin.json) |
| 5 | Claude Code over the MCP server | **Not run: paid.** No billing set up. The client would also have to be allowed by an admin first. |

## Why there are no credits

Power Platform admin center, Licensing > Copilot Studio, 26 Dec 2026: Copilot Credits capacity purchased 0, assigned 0; no billing plans. The page says: "To use agents that you've created and to track usage, you'll need to set up a billing plan." A billing plan links an Azure subscription for pay-as-you-go. Learn: when an environment has no credits, makers "can't ... preview and test agents".

The same page listed 450 credits used this month by an agent in another case study (Kestrelmoor HR Assist). Whatever capacity covered that is gone now.

## Why the harness matters here

The "can't ... preview and test agents" rule is on Learn's [enforcement page for Copilot harness agents](https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/enforcement-policy-credits). Learn's [billing overview](https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/billing-credit-overview) says: "Billing starts after publishing, unlike the Microsoft Copilot harness, which charges credits from the moment you start building." Learn's [standard harness licensing page](https://learn.microsoft.com/microsoft-copilot-studio/billing-licensing) says a trial licence lets you "test your agents using the test chat panel". So a standard harness agent might have answered in the test chat with 0 credits. It couldn't be tried: a later build in this series (UC4) found that Copilot Studio wouldn't create a standard harness agent in this tenant at all: "This build option isn't included in your current license", and the classic experience said the trial had expired (see ../../uc04-it-helpdesk-agent/evidence/build-results.md on the UC4 branch).

## The tool panel's list

The Edit tool panel showed 17 tools. These 15 names are readable in the two screenshots: Read query, Invoke api, Create table, Update table, Delete table, Create record, Update record, Delete record, Search, List skill versions, Upsert skill, Create skill resource, Delete skill, Describe and Init file upload. A 16th row is cut off at the bottom; its description starts "Step 2 of file upload". The 17th is below the fold and wasn't captured. Learn's list names 16 tools, including `search_data` (not offered here) and not the two skill-version and skill-resource tools, so the panel and Learn don't match exactly.

## Expected answers (owner view)

From the UC3 sample data ([expected-data-as-owner.txt](expected-data-as-owner.txt)):

| Ask | Expected for the owner |
| --- | --- |
| Which SLAs expire this month for my orders? | SLA-1000 (30 Dec, SO-1004) and SLA-1002 (31 Dec, SO-1005), the orders I own. SLA-1005 (29 Dec, SO-1007) too if team orders count: SO-1007 is owned by the Corvane Field Team. |
| What's the status of SO-1006? | Submitted |
| Create a termination request for the first SLA on SO-1005, reason "replaced" | A new row linked to SLA-1002 |

The README's examples used SO-0001 and SO-0003; the real order numbers start at SO-1004.

## Screens

- `agent-build.png`, `out-of-credits.png`: real captures. Only the owner's name shows, no email address.
- `tool-permissions-1.png`, `tool-permissions-2.png`: the Edit tool panel. Before the capture, the connection's email address was replaced with the text "(my account)" in the page, and the long tool descriptions were cut to one line so the switches fit.
- The video has two shots. A third shot, typing the create request into the chat, failed twice to find the chat box, so I dropped it. The Preview shot already shows the credit error.
