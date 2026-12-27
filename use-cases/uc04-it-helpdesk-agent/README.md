# UC4 · IT help desk agent in Bangla and English

**Company:** Meridian Manufacturing (fictional). **Scenario:** [Microsoft Learn: multilingual IT self-service agent](https://learn.microsoft.com/power-platform/architecture/reference-architectures/multilingual-it-self-service-agent). Employees reach IT through several portals, phone lines and an outsourced chat desk; many requests repeat (find a procedure, order a standard device, check a ticket).

**Question:** is an agent the right answer, which harness should it run on, and how do I test answer quality before release?

## Decision note (draft)

- **Recommendation:** a Copilot Studio agent on the standard harness. The work is bounded (answer, find a catalog item, open or check a ticket), and Learn's harness guidance points short, bounded tasks to the standard harness. It can be built and tested on a trial.
- **Rejected:** the Microsoft Copilot harness (more reasoning than the job needs, billed by usage); the ITSM vendor's own bot (another tool for employees to learn, and no Bangla test data); a better FAQ page (can't open or check tickets).
- **What would change it:** requests that need long multi-step reasoning over files, or a client already paying for Copilot Credits. Then the Microsoft Copilot harness. Also: poor Bangla scores on the test set.
- **Learn check (26 Dec 2026):** Bangla isn't on Copilot Studio's supported list for generative answers, orchestration or user language. Learn says other languages "might be inconsistent". The agent's primary language is English, and Bangla answers rely on the model alone, so the Bangla questions decide whether this design ships.

## Agent scope (one page)

| Does | Refuses | Hands off to a person |
| --- | --- | --- |
| Answers from the 5 IT how-to guides | Resetting someone else's password | Anything about security incidents or lost devices |
| Opens a ticket (writes to the Dataverse Ticket table) | Admin rights or software outside the catalog | When the user asks for a person, or after 2 failed answers |
| Lists my open tickets | Questions outside IT (HR, pay, leave) | Hardware damage |

Topics: **Open a ticket** (asks category, short description, urgency; writes `srs_ticket`), **Check my tickets** (lists the user's open tickets). Everything else: generative answers over the knowledge files.

## Knowledge files

Write 5 short guides (each about 300 words, English with a Bangla version in the same file): Connect to office Wi-Fi · Set up multi-factor sign-in · Request a standard laptop · Fix a printer that won't print · Reset your own password. Fictional, no real company procedures.

## Test set

[test-set.csv](test-set.csv): 15 questions, 10 English and 5 Bangla, each with the expected behaviour (answer, topic, refuse or hand off) and what a pass looks like. Run it in the test pane (or the evaluation feature, which is **preview**). Score each: pass, partial or fail. Run once with the default model and, if the setting allows on a trial, again with a Claude model; record both.

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | Write scope (above) and the 5 guides | 0.5 | Files in `knowledge/` |
| 2 | Copilot Studio trial; agent on the standard harness, generative orchestration on, guides as knowledge | 1.5 | Agent answers Q1 in the test pane |
| 3 | `srs_ticket` table (title, category choice, urgency choice, status, requester) and the 2 topics | 1 | Q9 creates a row; Q10 lists it |
| 4 | Run the 15 questions; save results to `evidence/results-default.csv` | 0.75 | Scores recorded |
| 5 | Switch model (Claude, if allowed) and rerun; `evidence/results-claude.csv` | 0.25 | Scores recorded, or "not available on trial" |
| 6 | Export solution | 0.25 | Files committed |

Publishing to Teams needs a paid licence: mark it "not run: paid". Record whether test-pane chats use credits on a trial, if the UI shows it.

## Content

- **Title:** Designing an IT help agent that answers in Bangla and English, and knows when it shouldn't
- **Hook:** The most important part of my agent was the list of things it refuses to do.
- **Outline:** 1. Scope, refusals and hand-off on one page. 2. Standard vs Microsoft Copilot harness. 3. The 15-question bilingual test set and what it caught.

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/multilingual-it-self-service-agent
- https://learn.microsoft.com/microsoft-copilot-studio/guidance/choose-harness
- https://learn.microsoft.com/microsoft-copilot-studio/harnesses-overview
- https://learn.microsoft.com/microsoft-copilot-studio/billing-licensing
- https://learn.microsoft.com/microsoft-copilot-studio/authoring-select-agent-model

## Results (26 Dec 2026)

Full log: [evidence/build-results.md](evidence/build-results.md).

| # | Result |
| --- | --- |
| 1 | **Pass.** Five bilingual guides in [knowledge/](knowledge/) |
| 2 | **Not run: blocked by licence.** Standard agent tile: "This build option isn't included in your current license." Classic experience: "Your trial has expired." Both routes failed; trial extension left for the owner |
| 3 | **Table pass; topics written as YAML in [agent/](agent/), not imported.** Agent test not run; stand-in (Web API write plus the topic's FetchXML) **4 of 4 pass** |
| 4 | **Not run** (no agent). Sheet ready: [evidence/results-default.csv](evidence/results-default.csv) |
| 5 | **Not run** (no agent). Learn lists Claude models for the standard harness; they need admin approval as external models |
| 6 | **Pass.** `SRSITHelpDesk` exported and unpacked to [solution/](solution/) |

## Review fixes (PR #25)

- Step 4 no longer gives the missing credits as a reason: with no agent, it's moot, and Learn says standard harness billing starts after publishing.
- "Bangla can't be added as a secondary language" is softened: Learn doesn't say it outright, and it couldn't be checked without an agent.
- The ticket stand-in is described as rows with the topic's values, not the exact rows: the topic copies the description into the title.
- New limit: the urgency synonyms overlap ("urgent" sits inside "not urgent"). Untested.
- The connector-names limit now says the Azure CLI is installed but needs the owner to sign in.
- `capture-log.json` no longer holds a local file path.
