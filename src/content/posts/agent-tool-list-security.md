---
title: "MCP, knowledge or a connector? How my agent should reach Dataverse"
description: "The day my agent could create records, its tool list became a security decision. Building a Dataverse MCP agent, and what happened when it ran out of credits."
pubDate: 2026-12-26
category: "Copilot Studio and AI"
tags: ["Copilot Studio", "Dataverse", "MCP", "Security", "Agents", "Architecture"]
coverImage: "/projects/agent-dataverse-mcp/architecture.svg"
coverAlt: "Diagram: a Copilot Studio agent reaches Dataverse through the Dataverse MCP server with four of seventeen tools turned on."
featured: false
draft: false
---

The day my agent could create records, its tool list became a security decision.

## Two questions, one difference

The coordinators at Corvane Facilities, a made-up company with made-up data, want to ask two things in chat:

- "Which SLAs expire this month for my orders?"
- "Create a termination request for the first SLA on SO-1005."

They look similar. They aren't. The first one reads. The second one writes a row into a business table. An agent that only reads can, at worst, show you something you could already see. An agent that writes can change things.

So before deciding how the agent reaches Dataverse, I had to decide what it's allowed to do there, and as whom.

## Three ways in

**Dataverse as a knowledge source.** Point the agent at up to 15 tables and it retrieves answers from them. It's simple and runs as the user. But it only reads, so it can't create the termination request. It also needs Dataverse search turned on, which adds capacity cost.

**A connector action.** Add the Dataverse connector's "Add a new row" as a tool, wired to one table. Precise, but you build one action per operation, and reading needs more actions.

**The Dataverse MCP server.** One tool that gives the agent a set of Dataverse operations: query, describe, create, update, delete, even create and change tables. It runs as the signed-in user, and Learn says it respects Dataverse security roles and row-level security.

I picked the MCP server, because the agent has to read and write as the user. But "a set of Dataverse operations" is exactly the problem. The tool panel listed 17 of them.

## The tool list

In Copilot Studio, the MCP tool has a panel with a switch per operation. "Allow all" is on by default. I turned it off and went down the list asking one question: what happens if the model calls this at the worst possible moment?

- `delete_record`: an order disappears. Off.
- `update_record`: an SLA's end date changes and nobody notices. Off.
- `create_table`, `update_table`, `delete_table`: someone's production schema changes because of a chat message. Off.
- `invoke_api`, the file tools, the skill tools: the job doesn't need them. Off.
- `read_query`, `describe`, `search`: reading, as the user. On.
- `create_record`: needed for the termination request. On, and it's the one I'd watch.

Four of seventeen. The instructions also say "never update or delete", but instructions are a request to a model. A tool that's switched off isn't there to call.

## What happened

I clicked Done, then Save. "Your agent has been saved." Then I reloaded the page to take a screenshot, and all 17 tools were back on.

No error. Just a save message and a setting that didn't stick. The second time I waited longer before saving, and it held. When I exported the agent's solution afterwards, the tool definition had a new line: `allowedTools: [read_query, create_record, search, describe]`. The export from before the second save didn't have it. That agent would have shipped with delete switched on.

One more thing I only noticed later: the new Copilot Studio experience had put the agent on the Microsoft Copilot harness, the heavier one built for long, reasoning-heavy work. For three short questions I'd meant the standard harness.

Then I asked my first question, and got this: "This agent can't respond because its environment is out of Copilot Credits."

The trial tenant had no credits and no billing plan. This is where the harness mattered. Learn says Copilot harness agents use credits from the moment you start building, testing included, while standard harness billing starts after publishing. So the agent I'd planned might have answered without credits. But a later build in this series found that this tenant's licence doesn't include standard harness agents at all, so that door was shut too. Getting credits means buying them or linking an Azure subscription, and I don't spend money on these builds. So the agent is built, trimmed and secured, and it has never answered a question.

I could still test the part the agent relies on. The MCP server's security comes from Dataverse, so I asked the same three things through the Web API, impersonating a test user who's only a requester. They saw no SLAs from other people's orders, couldn't see someone else's order, and got "does not have AppendToAccess" when they tried to create a termination request on someone else's SLA. That's what the agent should get for that user. It isn't proof that it would.

## Takeaway

When an agent can act, write its tool list before its instructions, and treat every tool as something it will eventually call at the wrong moment. Then reload and check. A save message isn't the same as a saved setting. Check which harness you're on before you start, not after: it decides what even a test costs. And if the allow-list ends up in your solution files, put it under review like any other code.

The [case study](/case-studies/agent-dataverse-mcp/) has the full results, including what didn't run and why.
