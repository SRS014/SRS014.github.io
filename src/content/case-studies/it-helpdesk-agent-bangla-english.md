---
title: "An IT help agent in Bangla and English, designed around what it refuses"
summary: "A reference design: an IT help agent with a one-page scope, bilingual guides, a ticket table and a 15-question test set. The table works; the agent couldn't be created on this licence, and Bangla isn't supported."
pubDate: 2026-12-26
kind: personal
company: "Meridian Manufacturing (fictional, sample data only)"
role: "Designer and reviewer (built and run with Claude Code)"
tools: ["Copilot Studio", "Dataverse", "Dataverse Web API", "Power Platform CLI", "Claude Code", "Playwright"]
outcomes:
  - { value: "4 of 4", label: "checks passed on the ticket table and the topic's query, run as Web API calls in place of the agent" }
  - { value: "0 of 15", label: "test questions run: Copilot Studio wouldn't create a standard-harness agent on this licence" }
  - { value: "5", label: "Bangla questions in the test set, and Bangla isn't on Copilot Studio's supported language list" }
video:
  src: "/projects/it-helpdesk-agent-bangla-english/it-helpdesk-demo.mp4"
  poster: "/projects/it-helpdesk-agent-bangla-english/it-helpdesk-demo-poster.jpg"
  captions: "/projects/it-helpdesk-agent-bangla-english/it-helpdesk-demo.vtt"
  title: "Real captures: the Copilot Studio home page and its harness column, the standard agent option blocked by the licence, and the ticket table with a Bangla row. No sound. Sped up three times."
  note: "There's no agent chat in the video because the agent couldn't be created."
coverImage: "/projects/it-helpdesk-agent-bangla-english/architecture.svg"
coverAlt: "Diagram: an employee asks in English or Bangla; the agent answers from five guides, opens or lists tickets in Dataverse, or hands off to a person."
draft: false
---

## The problem

Meridian Manufacturing, a made-up company, has employees who reach IT through several portals, a phone line and an outsourced chat desk. Many requests repeat: how do I connect to Wi-Fi, I forgot my password, I need a laptop for a new starter, what happened to my ticket. Some employees would rather ask in Bangla.

Microsoft describes this pattern in its [multilingual IT self-service agent](https://learn.microsoft.com/power-platform/architecture/reference-architectures/multilingual-it-self-service-agent) reference architecture. My questions were narrower. Is an agent the right answer? Which harness should it run on? And how do I check its answers, in both languages, before anyone uses it?

## Who it's for

| Who | What they need |
| --- | --- |
| Employee | A quick answer or a ticket, in English or Bangla, without finding the right portal |
| Service desk | Fewer repeat questions, and tickets that arrive with a category and urgency already set |
| IT security | An agent that never asks for a password, never resets someone else's, and passes lost devices to a person at once |

## What was built

- **A one-page scope.** Three columns: what the agent does, what it refuses, and when it hands off to a person. It's in the [use case README](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc04-it-helpdesk-agent).
- **Five IT guides,** each in English with a Bangla version in the same file: office Wi-Fi, multi-factor sign-in, requesting a standard laptop, fixing a printer, and resetting your own password. All the procedures are invented.
- **A ticket table in Dataverse,** `srs_ticket`, in its own solution: a ticket number like TKT-1000, title, description, category, urgency, status and requester.
- **The agent's instructions and two topics, written as Copilot Studio YAML.** *Open a ticket* asks for the category, a short description and the urgency, then writes the row. *Check my tickets* lists the employee's own open tickets. These are design files. They weren't imported, because the agent couldn't be created (see Test results).
- **A 15-question test set,** 10 in English and 5 in Bangla. Each question has the expected behaviour (answer, topic, refuse or hand off) and what a pass looks like.

![The ticket table in Power Apps with two test rows: "My monitor flickers" and a Bangla title meaning "the printer isn't working".](/projects/it-helpdesk-agent-bangla-english/ticket-table.png)

## Architecture

![An employee asks in English or Bangla. The agent answers from five guides, uses two topics to write and list tickets in Dataverse as the employee, and hands security issues to a person. The agent box is dashed: designed, not created.](/projects/it-helpdesk-agent-bangla-english/architecture.svg)

## How it works

1. The employee asks a question in English or Bangla.
2. Generative orchestration picks a guide, a topic, or neither. How-to questions are answered from the guides, and the answer names the guide.
3. *Open a ticket* asks only for what's missing. "Open a ticket: my monitor flickers. Not urgent" already has a description and an urgency, so it only needs the category. The topic writes the row through the Dataverse connector, running as the employee, so the employee owns the ticket.
4. *Check my tickets* asks Dataverse for open tickets where the owner is the calling user. With the connection running as the employee, that's their tickets and nobody else's.
5. Some things the agent refuses in a sentence or two: resetting a colleague's password, installing software outside the catalog, or questions about leave. Other things it doesn't try to solve at all: a stolen laptop or a sign-in approval the employee didn't start goes straight to a person.

The refusals and hand-offs are in the instructions, not left to the model's judgement. Writing them first decided most of the rest of the design.

## Key decisions

**What should handle these requests, and on which harness?**

| | Copilot Studio agent, standard harness | Copilot Studio agent, Microsoft Copilot harness | The ITSM vendor's bot, or a better FAQ page |
| --- | --- | --- | --- |
| Fit for the work | Short, bounded tasks. Learn's harness guidance points work like an internal help desk here | Built for long, multi-step reasoning. Learn warns that for simple work it "may introduce unnecessary reasoning, latency, and Copilot Credit consumption" | The FAQ page can't open or check tickets. The vendor bot is another tool for employees to learn |
| Topics and refusals | Topics give fixed, testable paths for tickets and hand-off | Skills and instructions, less fixed | Vendor-specific |
| Bangla | Not on Copilot Studio's supported list. Answers depend on the model | Same | Unknown, and no Bangla test data |
| Cost | Copilot Credits per message | Copilot Credits, usage-based | Vendor licence, or nothing for the FAQ page |
| Could I build it here? | No: the licence blocked it | Yes, but chats need credits, and the environment has none | Not tested |

**Recommendation:** a Copilot Studio agent on the standard harness. The work is answer, open a ticket, or check a ticket. Fixed topics are easier to test than open reasoning, and the refusals matter more than clever answers.

**What would change it:** the five Bangla questions. If they don't pass, I'd ship the agent in English only and publish the Bangla guides as plain pages, until Bangla support improves.

## Test results

Northlift Trial environment, 26 December 2026. Details and raw output are in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc04-it-helpdesk-agent).

| # | Step | Result |
| --- | --- | --- |
| 1 | Scope and the five guides | **Pass** |
| 2 | Agent on the standard harness, guides as knowledge | **Not run: blocked by the licence.** Both routes Learn describes failed (below) |
| 3 | Ticket table and the two topics | **Table: pass. Topics: written, not imported.** Agent test not run; a stand-in passed (below) |
| 4 | Run the 15 questions | **Not run.** No agent |
| 5 | Rerun with a Claude model | **Not run.** No agent |
| 6 | Export the solution | **Pass.** Table only |

![Copilot Studio's "Explore what else is possible with agents" page. The Agent (Standard) tile is greyed out: "This build option isn't included in your current license."](/projects/it-helpdesk-agent-bangla-english/standard-agent-licence.png)

**Why there's no agent.** Learn gives two ways to build a standard-harness agent. The first is *Explore what else is possible with agents* on the home page. There, the Standard agent tile was greyed out: "This build option isn't included in your current license." The second is *Open classic experience* from the side bar. It opened a Teams agent dialog saying "Your trial has expired", with the Continue button disabled. Extending a trial is the account owner's decision, so I stopped there. I didn't build it on the Microsoft Copilot harness instead. That's the option I'd rejected, and on that harness the environment couldn't run chats anyway: [UC9](/case-studies/agent-dataverse-mcp/) hit that wall.

**The stand-in for step 3.** The pass check was "Q9 creates a row; Q10 lists it". Without the agent, I wrote rows for Q9 (English) and Q13 (Bangla) with the category, urgency and status the *Open a ticket* topic would set, through the Web API as me. They aren't byte for byte what the topic writes: the topic copies the description into the title, and I gave each row a shorter title. Then I ran the *Check my tickets* query, copied from the topic file:

| Check | Result |
| --- | --- |
| Ticket numbers in the TKT-0000 format | Pass: TKT-1000, TKT-1001 |
| Q9 saved as Hardware, Low | Pass |
| Q13 saved as Printer, High, Bangla title intact | Pass |
| Both listed by the owner-only query | Pass |

This shows the table and the query work. It doesn't show the agent would fill them in correctly from a chat.

**Claude as the model.** I couldn't check the model picker. Learn lists Claude Sonnet 4.6 and Opus 4.6, 4.7 and 4.8 for the standard harness. They count as external models: an admin turns them on in the Power Platform admin center and allows Anthropic in the Microsoft 365 admin center. Learn also lists Sonnet 4.6 to retire on 15 January 2027.

## What it should be worth

Expected, not measured. The volumes are my assumptions, and the arithmetic is mine:

- **Service desk time.** Say the desk gets 400 routine requests a month and each takes 8 minutes. If the agent fully handles a quarter of them, that's 100 × 8 = 800 minutes, about 13 hours a month.
- **Better tickets.** Every ticket from the agent arrives with a category and an urgency, so fewer go back and forth.
- **Safer defaults.** The agent never asks for a password, and lost devices reach a person in the first reply instead of after troubleshooting.

## Limits

- **The agent doesn't exist.** The instructions and topics are YAML files that haven't been imported or validated. Copilot Studio's validator needs a signed-in workspace.
- **None of the 15 questions ran,** so there are no answer-quality scores in either language.
- **Bangla isn't on Copilot Studio's supported language list** for generative answers, orchestration or user input. Learn says other languages "might be inconsistent". The agent's primary language has to be English. Learn's [multilingual page](https://learn.microsoft.com/microsoft-copilot-studio/multilingual) points to the same list for secondary languages, so I don't expect Bangla to be offered as one. I couldn't check: there's no agent to open the settings of.
- **The stand-in ran as me, not as an employee.** I didn't check that the owner-only query hides one employee's tickets from another.
- **The topic YAML uses Dataverse connector operation names I couldn't check here.** The Power Automate tools need a signed-in Azure CLI. It's installed now, but signing in needs the account owner.
- **The urgency words overlap.** In *Open a ticket*, "urgent" is a synonym for High, and it also sits inside "not urgent", a synonym for Low. The Bangla words overlap the same way. Q9 ("Not urgent") could be read as High. Nothing has tested which match wins; Q9 and Q13 in the test set will show it.
- **No hand-off is wired up.** The design says "a person"; a real one needs Teams or a live-chat connection.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- Get a licence that includes standard agents, import the YAML, and run the 15 questions, then again with a Claude model if an admin allows it.
- Score the five Bangla questions first. They decide whether this ships in two languages or one.
- Add an employee security role and check that one employee can't list another's tickets.
- Run the test set in Copilot Studio's evaluation feature (preview) before each release, as Microsoft's reference architecture suggests.

## Tools used

Copilot Studio (both standard-harness routes checked, neither allowed), Dataverse and its Web API, Power Platform CLI (`pac`) for the export, Claude Code, and Playwright for the screen captures.

## Planning something similar?

Write the refusal column before the answer column. Then check Copilot Studio's language list for every language your users speak, before you promise them anything. The [blog post](/writing/agent-refusals-bangla/) has the story.
