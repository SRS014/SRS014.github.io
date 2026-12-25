# UC4 build results

Built 26 Dec 2026 (Asia/Dhaka) in the Northlift Trial environment. Copilot Studio wouldn't let me create an agent on the standard harness, so the agent itself is a design: instructions and two topics as Copilot Studio YAML in [../agent/](../agent/), not imported. Everything around it is real: the guides, the ticket table, the solution export, and a stand-in test of the table and the topic's query.

## Steps

| # | Step | Result |
| --- | --- | --- |
| 1 | Scope and the 5 guides | **Pass.** Five guides in [../knowledge/](../knowledge/), English then Bangla in each file, 245 to 289 English words each. Fictional procedures for Meridian Manufacturing. The scope table is in the README. |
| 2 | Agent on the standard harness, generative orchestration, guides as knowledge | **Not run: blocked by licence. Failed on both routes Learn gives.** (a) Home > *Explore what else is possible with agents* > *Build with standard orchestration*: the Agent (Standard) tile is greyed out with "This build option isn't included in your current license. Choose another option or contact your admin about licensing." ([standard-agent-licence.png](../../../public/projects/it-helpdesk-agent-bangla-english/standard-agent-licence.png)) (b) More options > *Open classic experience* > Skip feedback: a new tab opened on a "Select a team" dialog for Teams agents, with "Your trial has expired. Learn more or extend your trial" and Continue disabled ([classic-trial-expired.png](../../../public/projects/it-helpdesk-agent-bangla-english/classic-trial-expired.png)). Extending the trial is an action on the owner's account, so I left it for the owner. I didn't build it on the Microsoft Copilot harness instead: that's the option the decision note rejects, and UC9 already showed the environment can't run chats. |
| 3 | `srs_ticket` table and the 2 topics | **Table: pass. Topics: written, not imported.** [../build/provision.mjs](../build/provision.mjs) created the `SRSITHelpDesk` solution and `srs_ticket`: Title, Ticket number (autonumber `TKT-{SEQNUM:4}`), Description, Category (Hardware, Software, Network, Printer, Account, Other), Urgency (Low, Medium, High), Status (Open, In progress, Resolved, Closed) and Requester (lookup to user). [provision.log](provision.log). Topics: [OpenTicket](../agent/topics/OpenTicket.topic.mcs.yml) and [CheckMyTickets](../agent/topics/CheckMyTickets.topic.mcs.yml). **Pass check (Q9 creates a row, Q10 lists it): agent not run. Stand-in passed 4 of 4:** [../build/ticket-standin.mjs](../build/ticket-standin.mjs) wrote the rows the topic would write for Q9 and Q13 through the Web API as me, then ran the Check my tickets FetchXML (`ownerid eq-userid`) copied from the topic file. TKT-1000 (Hardware, Low) and TKT-1001 (Printer, High, Bangla title) were created and both came back as Open. [ticket-standin.json](ticket-standin.json) |
| 4 | Run the 15 questions | **Not run.** No agent (step 2), and the environment has 0 Copilot Credits (UC9 evidence). [results-default.csv](results-default.csv) lists all 15 as "not run" so the sheet is ready to score. |
| 5 | Rerun with a Claude model | **Not run.** No agent. From Learn (checked 26 Dec 2026): Claude Sonnet 4.6, Opus 4.6, 4.7 and 4.8 are listed for the standard harness, GA, cross-geo outside the US. They're external models: an admin has to turn them on in the Power Platform admin center and allow Anthropic in the Microsoft 365 admin center. Sonnet 4.6 is listed to retire on 15 Jan 2027. I couldn't see the model picker because no standard agent exists. |
| 6 | Export solution | **Pass.** `SRSITHelpDesk` exported (unmanaged) and unpacked to [../solution/SRSITHelpDesk/](../solution/SRSITHelpDesk/). It holds the table only; there's no agent to add. |
| - | Publish to Teams | **Not run: paid** (as the README expected). |
| - | Do test-pane chats use credits on a trial? | **Not answered.** The new home page labels agents "Uses Copilot Credits" and says Copilot harness agents use credits "as you create and edit it". No standard agent, so no test pane to check. |

## What Learn changed in the design

- **Bangla isn't on Copilot Studio's language list.** Learn's [Language support](https://learn.microsoft.com/microsoft-copilot-studio/authoring-language-support) page lists the languages for "Generative answers and orchestration, and user language". Bangla (Bengali) isn't one of them. The generative answers FAQ says you "might be able to use other languages, but the answers generated might be inconsistent". So the agent's primary language has to be English, Bangla can't be added as a secondary language, and Bangla answers depend on the model alone. That makes the 5 Bangla test questions the most important ones, not a nice extra.
- **The test set is 10 English and 5 Bangla questions**, not 8 and 7 as the README first said. Fixed in the README.
- **Model choice is an admin decision for Claude.** See step 5.

## Screens

- `home-harness.png`, `standard-agent-licence.png`, `ticket-table.png`: real captures from the video run ([capture-log.json](capture-log.json)). Only the owner's name shows.
- `classic-trial-expired.png`: real capture of the classic experience tab.
- The video (23 s, sped up three times) is the three captures in order.
