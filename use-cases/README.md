# Use case build kit (UC1–UC12)

My 12 architecture use cases, one folder each. Every folder holds the **design half**: the decision note, the design (ERD, matrix, test set, workflows, samples) and a build checklist with pass criteria. The **build half** needs my Power Platform environments, so it runs from Claude Code on my PC with [BUILD-PROMPT.md](BUILD-PROMPT.md), one case at a time, the same way UC1 was built.

A case study goes on the site only after its build is really run and checked. Nothing here is a result yet.

| # | Use case | Design | Build | Site |
| --- | --- | --- | --- | --- |
| 1 | Offline site requests: canvas, model-driven or Forms | Done | Built, phone sync finding open | Live, closed |
| 2 | Discovery call and options memo: bill copy requests | Done | No build needed. Mock call not held | Pull request |
| 3 | [Service orders, SLAs and terminations: data model](uc03-service-order-data-model/) | Done | Built 26 Dec in Northlift Trial (fresh trial blocked: tenant limit 1). Tables, data, hard query, audit, export pass. BPF failed (designer needs sign-in). App not opened | Draft PR |
| 4 | [IT help desk agent in Bangla and English](uc04-it-helpdesk-agent/) | Done | Built 26 Dec, partly. Guides, ticket table and export pass; ticket stand-in 4 of 4. Agent not created: standard harness not in the licence, classic experience says trial expired. Topics written as YAML. 15-question test not run. Bangla isn't on Copilot Studio's language list | Draft PR |
| 5 | [Access control: Entra groups, teams, column security](uc05-access-control/) | Done | Built 26 Dec. 3 roles (with App Opener privileges, assigned to the app), column security, 7 of 7 impersonation checks pass after review fixes. Entra groups not created (needs Graph consent): owner teams as stand-ins | Draft PR |
| 6 | [Where heavy logic lives](uc06-where-logic-lives/) | Done | Built 26 Dec. Canvas app, Dataverse function (preview) and local Azure Function all timed, 15 of 15 runs assigned the same 142 tasks (picks identical in all 11 runs that saved them). C# custom API described, not built | Draft PR |
| 7 | [Short-lived environments: Git as the source of truth](uc07-git-alm/) | Done | Built 26 Dec. Public template repo; sign-in, export, pull request and one-column diff pass. Managed pack failed, fixed (export both, fix in an open template PR), then passed. Import not run: no target environment | Draft PR |
| 8 | [Code app, React web resource or custom page](uc08-code-app-screen/) | Done | Built 26 Dec. Code app published (npm Power Apps CLI), 9 of 9 unit tests, selection row written. ParseJSON version built as a canvas screen in Studio Preview (not embedded); found a format bug by eye. React web resource not built | Draft PR |
| 9 | [Agent reaching Dataverse: MCP, knowledge or connector](uc09-agent-dataverse-mcp/) | Done | Built 26 Dec. Agent with the Dataverse MCP server, 4 of 17 tools (first trim didn't save, second did). Chat not run: no Copilot Credits, which the Copilot harness needs even to test (standard harness agents aren't in this licence, UC4). Row security stand-in 3 of 3 via Web API | Draft PR |
| 10 | [HR agent context: Work IQ, Dataverse or both](uc10-hr-agent-work-iq/) | Done | Built 26 Dec, partly. SharePoint policies, HR tables, employee role and export pass; case and balance stand-in 7 of 7. Agent not created: standard harness not in the licence, no Copilot Credits. Work IQ on paper with estimator output (standard agent only) | Draft PR |
| 11 | [Order acknowledgment matching](uc11-order-ack-matching/) | Done, samples written | Built 26 Dec. Tables and POs pass; prompt builder extraction 5 of 5 (rules-only parser 3 of 5); rules 5 of 5 tests, 3 matches and 2 exceptions written. Flow and Teams not built (Azure CLI needs sign-in; credits). Claude not available in the prompt builder. Foundry not run: paid | Draft PR |
| 12 | [Transactional Outbox with Dataverse](uc12-transactional-outbox/) | Done | Built 26 Dec. Outbox table and sync plug-in pass; forced failure rolls back both. Publisher and idempotent consumer pass on a local stand-in queue (3 applied, 1 duplicate skipped). Service Bus emulator not run: Docker needs WSL, which needs admin rights. Direct flow compared on paper | Draft PR |

## Build order

UC3 → UC5 → UC6 → UC7 share one solution (`SRSServiceOrders`) in trial environment A. UC9 reuses UC3's tables and UC5's test user. UC4, UC8, UC10, UC11 and UC12 stand alone.

**Deadline:** trial environment A was the UC1 environment (Northlift Trial), which expires around 6 January 2027. Create a fresh trial for UC3 so the series isn't tied to it, and export the solution to Git at the end of every case (UC7 makes that automatic).

## Rules for every case

- Fictional company and sample data only. Never employer or client data.
- No invented numbers. Every outcome on a case study is something that was run and checked, with the evidence file named.
- Microsoft figures are labelled as Microsoft's. My arithmetic is labelled as mine.
- Preview features are called preview.
- Credentials never go into the repo. Secrets go in GitHub Secrets or stay on the PC.
