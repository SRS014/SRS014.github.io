---
title: "An agent that can act on Dataverse: the MCP server and a four-tool list"
summary: "A reference build: a Copilot Studio agent reaching service orders through the Dataverse MCP server, trimmed to 4 of 17 tools. It never answered: its harness needs Copilot Credits even to test, and there were none."
pubDate: 2026-12-26
kind: personal
company: "Corvane Facilities (fictional, sample data only)"
role: "Designer and reviewer (built and run with Claude Code)"
tools: ["Copilot Studio", "Dataverse MCP server", "Dataverse", "Dataverse Web API", "Power Platform CLI", "Claude Code", "Playwright"]
outcomes:
  - { value: "4 of 17", label: "Dataverse MCP tools left on: read, describe, search and create. No update, delete or schema tools" }
  - { value: "3 of 3", label: "row security checks passed for a requester, run as Web API calls in place of the agent" }
  - { value: "0", label: "Copilot Credits in the environment. The agent is on the Copilot harness, which needs credits even in the test chat, so it never answered a question" }
video:
  src: "/projects/agent-dataverse-mcp/agent-dataverse-mcp-demo.mp4"
  poster: "/projects/agent-dataverse-mcp/agent-dataverse-mcp-demo-poster.jpg"
  captions: "/projects/agent-dataverse-mcp/agent-dataverse-mcp-demo.vtt"
  title: "Real captures: the agent in Copilot Studio, then Preview, where the environment's lack of Copilot Credits stops every message. No sound. Sped up three times."
  note: "Short because the agent never got to answer. The tool permission panel isn't in the video because it shows my email address; the screenshots below have it replaced."
coverImage: "/projects/agent-dataverse-mcp/tool-permissions-1.png"
coverAlt: "The Edit tool panel for the Dataverse MCP server in Copilot Studio: Allow all off, Read query and Create record on, table and record changes off."
draft: false
---

## The problem

Corvane Facilities runs service orders, SLAs and termination requests in Dataverse. The tables and roles come from earlier cases in this series ([the data model](/case-studies/service-orders-data-model/) and [access control](/case-studies/dataverse-access-control/)), and follow Microsoft's [service order process](https://learn.microsoft.com/power-platform/architecture/reference-architectures/service-order-process).

Coordinators want to ask in chat: "Which SLAs expire this month for my orders?" and "Create a termination request for the first SLA on SO-1005." The chat requirement is my extension, not Learn's.

The first question only reads. The second one writes a record. Once an agent can write, the question isn't just how it reaches the data. It's what it's allowed to do there, and as whom.

## Who it's for

| Who | What they need |
| --- | --- |
| Coordinator | Answers about their own orders, and a quick way to raise a termination request |
| Requester | The same chat, but only their own orders, as Dataverse security already allows |
| Platform owner | An agent that can't do more than the person using it, and can't change the tables |

## What was built

- **An agent, Corvane Service Desk,** in Copilot Studio's new authoring experience, which builds on the **Microsoft Copilot harness**. I'd planned the standard harness and only noticed afterwards: the agent has Skills and Memory settings, which Learn lists as Copilot harness features, and its exported configuration names a Copilot recognizer. Its instructions name the three tables and the columns to use, tell it to answer only from the tools, and forbid updates, deletes and table changes.
- **One tool: the Dataverse MCP server.** It's in Copilot Studio's MCP catalogue. Adding it created a Dataverse connection. Authentication is set to the end user, so the tool runs as whoever is chatting.
- **A trimmed tool list.** The tool panel offered 17 tools. That isn't the same as Learn's list, which names 16, including `search_data`. The panel also had skill tools Learn doesn't mention. I left four on: `read_query`, `describe`, `search` (which searches table definitions) and `create_record`. The other 13, including update, delete, the table tools, custom API calls and file transfer, are off.
- **Defaults removed.** A new agent starts with the Work IQ tool and a "Search all websites" knowledge source. Neither belongs here.
- **The agent in its own solution,** exported and unpacked into the repo.

The knowledge-only version and an external MCP client weren't built. More on that below.

![The agent in Copilot Studio: instructions naming the three tables, and one tool, the Dataverse MCP server.](/projects/agent-dataverse-mcp/agent-build.png)

## Architecture

![A coordinator chats with the agent. The agent's only tool is the Dataverse MCP server with four tools on. It runs as the signed-in user, so Dataverse security decides what each person sees. Dataverse as knowledge is the read-only alternative.](/projects/agent-dataverse-mcp/architecture.svg)

## How it works

The agent decides which tool to call from the question and its instructions. For a read, the plan is: `describe` to confirm the table and column names, then `read_query` with a SQL `SELECT`. For the create: find the SLA with `read_query`, then `create_record` with the SLA linked.

**As whom?** The tool is set to the end user's account. Learn says the MCP server "respects Dataverse security roles and row-level security. Users can only access tables and records that their security role permits." So a requester asking about SLAs should only get rows from their own orders, and a create on someone else's SLA should fail. The agent doesn't need its own copy of the rules.

**What can it do?** That's the tool list. With update and delete off, a confused prompt or a clever user can't make it change an order. With the table tools off, it can't add a column to a production table. Instructions say "never delete", but instructions are a request to a model. A switched-off tool isn't there to call.

![The bottom half of the tool list: Search and Describe on, skills and file tools off.](/projects/agent-dataverse-mcp/tool-permissions-2.png)

The allow-list is stored with the agent. In the exported solution, the MCP tool's definition carries `allowedTools: [read_query, create_record, search, describe]`. That means the security decision can be reviewed in a pull request like any other change.

## Key decisions

**How should the agent reach Dataverse?**

| | Dataverse MCP server as a tool | Dataverse as a knowledge source | A specific connector action (for example, the Dataverse connector's "Add a new row") |
| --- | --- | --- | --- |
| Read | Yes, with SQL `SELECT` through `read_query` | Yes, by retrieval over the tables | Only through actions you add one by one |
| Create the termination request | Yes, `create_record` | No, knowledge only reads | Yes, but you wire each table and column |
| Runs as | The end user (as configured here) | The end user; requires "Authenticate with Microsoft" | Depends on the connection you choose |
| Scope control | Turn tools off one by one | Up to 15 tables per source | Exactly the actions you add |
| Extra setup | None in Copilot Studio; its client is allowed by default | Dataverse search must be on, which adds Dataverse capacity cost | One action per operation |
| Cost | Copilot Credits for the agent and its tool calls | Copilot Credits | Copilot Credits |

**Recommendation:** the Dataverse MCP server, trimmed to the four tools the job needs. The agent has to act as well as read, and it has to act as the user. The MCP server does both with one tool, and Dataverse security does the gatekeeping.

**What would change it:** if coordinators only ever read, across a handful of tables. Then I'd use Dataverse as knowledge. There'd be nothing to misuse, because there'd be nothing that writes.

## Test results

Northlift Trial environment, 26 December 2026. Details and raw output are in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc09-agent-dataverse-mcp).

| # | Step | Result |
| --- | --- | --- |
| 1 | Agent with the MCP server; trim the tools | **Pass on the second try.** The first trim showed "Your agent has been saved", but after a reload all 17 tools were on again. The second held. |
| 2 | Ask the three questions as me | **Not run.** Every message got the reply below. The Copilot harness needs credits even to test, and there were none. |
| 3 | Same questions with Dataverse knowledge only | **Not run.** Same block. |
| 4 | Security test as the requester | **Agent test not run.** A stand-in **passed** (below). |
| 5 | An external MCP client (Claude Code) | **Not run: paid.** |

![Preview with two questions. Both got "This agent can't respond because its environment is out of Copilot Credits."](/projects/agent-dataverse-mcp/out-of-credits.png)

**Why it never answered.** The Copilot Studio licensing page showed 0 Copilot Credits purchased, 0 assigned, and no billing plan. The agent is on the Microsoft Copilot harness, and Learn's [enforcement page for that harness](https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/enforcement-policy-credits) says that with no credits, makers "can't ... preview and test agents". Learn's [billing overview](https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/billing-credit-overview) says the Copilot harness "charges credits from the moment you start building", while on the standard harness "billing starts after publishing". So a standard harness agent might have answered in the test chat without credits. I couldn't have tried it here, though: a later build in this series (UC4) found that Copilot Studio wouldn't create a standard harness agent in this tenant at all: "This build option isn't included in your current license", and the classic experience said the trial had expired. Getting credits means buying them or linking an Azure subscription for pay-as-you-go. I didn't spend money, so steps 2 and 3 didn't run. Step 5 needs billing set up too, so it didn't either.

**The stand-in for step 4.** The MCP server's security comes from Dataverse, so I asked the same three things directly through the Web API, impersonating the test user while they were in the Requesters team only:

| Ask | Requester got | Pass? |
| --- | --- | --- |
| SLAs ending this month | None. They own one order, which has no SLAs | Pass |
| Status of SO-1006 | Not visible | Pass |
| Create a termination request on SLA-1002 (someone else's) | Refused: "does not have AppendToAccess right(s) ... of entity SLA" | Pass |

This shows what the agent should get back for that user. It doesn't show that the agent got it. Team membership was put back afterwards.

**The trim that didn't stick.** I found it by reloading the page and checking, not by trusting the save message. My first export, taken before the second trim, had no `allowedTools` at all, so all 17 tools would have shipped. I didn't keep that export, so this rests on my build notes.

## What it should be worth

Expected, not measured:

- **Faster answers for coordinators.** A question in chat instead of a view, filter and export. I couldn't time it, because the agent never answered.
- **Fewer ways to go wrong.** With update and delete off, the worst a bad prompt can do is create termination requests the user was allowed to create anyway. Nothing gets changed or removed.
- **One set of rules.** The agent can't see more than the user can in the app, because it is the user.

## Limits

- **The agent never answered a question.** Everything about its answers is design, not test. The harness is the likely reason the test chat was blocked, but the standard harness wasn't available in this tenant either.
- **The security test ran without the agent.** It checks Dataverse, which Learn says the MCP server relies on. It also tests only the refusal. The design's other half, that a create on an SLA the requester can see succeeds, wasn't tested: this requester has no SLAs. A real test needs the requester signed in to the test chat.
- **The knowledge-only comparison wasn't built.**
- **The first tool trim didn't save,** with no error. I don't know why. The second, with a longer wait before saving, did.
- **`search_data` wasn't offered.** Learn says it only appears when Dataverse search is on. It isn't here.
- **It's on the Microsoft Copilot harness, not the standard harness I planned.** The new experience creates Copilot harness agents unless you open the classic experience first. Learn says Copilot harness agents use usage-based Copilot Credits and that, for simple work, it "may introduce unnecessary reasoning, latency, and Copilot Credit consumption". For three short questions, the standard harness is the better fit, but this tenant's licence doesn't include it. The harness is probably also why the test chat was blocked (see above).
- **The agent was made outside a solution,** so its names use the default publisher prefix. I added it to a solution afterwards.
- **The tool list might change.** Learn notes that the server's tools were renamed once already, and that allow-lists by name need reviewing when that happens. The panel's list already differs from Learn's.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- With a licence that includes standard agents, rebuild it on the standard harness from the classic experience, inside the solution from the start, so it uses the `srs` prefix and moves with the tables. Then try the three questions in the test chat, which Learn suggests doesn't need credits on that harness, and record the tool calls in debug mode.
- Run the security test with the requester signed in to the test chat, including a create on an SLA they can see.
- Build the knowledge-only agent and ask it the same three questions.
- Add a check to the export pull request that fails if `allowedTools` is missing or grows.

## Tools used

Copilot Studio (new authoring experience, Microsoft Copilot harness), the Dataverse MCP server, Dataverse and its Web API for the security check, Power Platform CLI (`pac`) for the export, Claude Code, and Playwright to drive the browser and take the screen captures.

## Planning something similar?

Write the tool list before the instructions. For each tool, ask what happens if the model calls it at the worst moment. If the answer is bad and the job doesn't need it, turn it off. Then reload and check that it stayed off. The [blog post](/writing/agent-tool-list-security/) has the story.
