---
title: "Where an HR agent should get its context: Work IQ, Dataverse or both"
summary: "An HR agent design with one source per question type: SharePoint for policies, Dataverse for cases and balances, Work IQ only for mail and meetings. Data and row security checked; the agent wasn't allowed."
pubDate: 2026-12-26
kind: personal
company: "Meridian Manufacturing (fictional, sample data only)"
role: "Designer and reviewer (built and run with Claude Code)"
tools: ["Copilot Studio", "Work IQ (design only)", "Dataverse", "Dataverse Web API", "SharePoint", "Copilot Credit Estimator", "Power Platform CLI", "Claude Code", "Playwright"]
outcomes:
  - { value: "7 of 7", label: "checks passed on the case and balance questions, run as Web API calls as a test employee in place of the agent" }
  - { value: "2 of 10", label: "test questions that need Work IQ; the other 8 are answered from SharePoint or Dataverse" }
  - { value: "2,760", label: "Copilot Credits a month for the standard agent, from Microsoft's estimator on my traffic assumptions" }
video:
  src: "/projects/hr-agent-work-iq-dataverse/hr-context-demo.mp4"
  poster: "/projects/hr-agent-work-iq-dataverse/hr-context-demo-poster.jpg"
  captions: "/projects/hr-agent-work-iq-dataverse/hr-context-demo.vtt"
  title: "Real captures: the policy library in SharePoint, the HR case and leave balance tables in Dataverse, and Copilot Studio's standard agent option blocked by the licence. No sound. Sped up three times."
  note: "There's no agent chat in the video because the agent couldn't be created."
coverImage: "/projects/hr-agent-work-iq-dataverse/architecture.svg"
coverAlt: "Diagram: an HR agent sends policy questions to SharePoint, case and balance questions to Dataverse, and mail and meeting questions to Work IQ, which is designed only."
draft: true
---

## The problem

Meridian Manufacturing, a made-up company, runs HR across an HR system, an IT portal and a learning platform. Employees don't know where to ask, so HR answers the same questions again and again. Microsoft describes this in its [modernize HR support](https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-hr-support) reference architecture.

An agent can help. The harder question is where it should get its context. Microsoft now offers Work IQ, an intelligence layer over a person's mail, meetings, files and business data. It's tempting to switch it on and let the agent find everything. I wanted to know which questions actually need it, and what it costs.

## Who it's for

| Who | What they need |
| --- | --- |
| Employee | One place to ask about policies, their own cases and their own leave |
| HR team | Fewer repeat questions, and answers that match the policy word for word |
| IT and finance | A predictable bill, and an agent that can't see one employee's data on behalf of another |

## What was built

- **Three HR policies,** invented for this build (parental leave, annual and sick leave, allowances), in a SharePoint site called "Meridian HR Policies (fictional)".
- **Two Dataverse tables** in their own solution: `srs_hrcase` (case number, category, status, latest update) and `srs_leavebalance` (leave type, year, days entitled, taken and remaining), with 5 rows each.
- **An "HR Employee" security role** that can read only the rows the employee owns. A test employee owns 2 cases and 2 balances; the other rows stand in for colleagues.
- **The agent's instructions,** written for the standard harness with the policies as knowledge and the Dataverse MCP server for cases and balances. Not created; see Test results.
- **A 10-question test set:** 3 policy, 3 case, 2 balance and 2 "my context" questions, each marked with its source and whether it needs Work IQ.
- **A Work IQ design on paper,** with Microsoft's estimator output for the standard agent.

![The SharePoint Documents library of "Meridian HR Policies (fictional)" with three policy files.](/projects/hr-agent-work-iq-dataverse/sharepoint-policies.png)

## Architecture

![An employee asks the HR agent. Policy questions go to SharePoint. Case and balance questions go to Dataverse through the MCP server, running as the employee. Mail and meeting questions would go to Work IQ on the Microsoft Copilot harness. The agent and the Work IQ path are dashed: designed, not built.](/projects/hr-agent-work-iq-dataverse/architecture.svg)

## How it works

The design gives each question type one source:

| Question type | Example | Source | Why |
| --- | --- | --- | --- |
| Policy | How many days of paternity leave do we get? | SharePoint policy files | Same answer for everyone. Cite the policy |
| My case | What's happening with my laptop allowance claim? | Dataverse `srs_hrcase` | Personal and structured. Row security decides who sees what |
| My balance | How much annual leave do I have left? | Dataverse `srs_leavebalance` | A number that has to be exact. The agent reads it and never works it out |
| My context | What did my manager say about my training request last week? | Work IQ (mail, Teams, Calendar) | Only Microsoft 365 holds it |

1. The employee asks in Teams. The agent picks one source from the question type.
2. Policy answers come from the SharePoint files, with the policy named.
3. Case and balance questions go through the Dataverse MCP server, which runs as the employee. The HR Employee role means they only ever get their own rows. Asking about a colleague's case returns nothing.
4. Questions about mail and meetings are the only ones that need Work IQ. In this design, the HR agent says it can't read mail and points to Microsoft Copilot or a second agent (see Key decisions).
5. Grievances, health and dismissal go to a person, never to a source.

## Key decisions

**Where should the HR agent get its context?**

| | Dataverse and SharePoint, standard harness | Work IQ for everything, Microsoft Copilot harness | Both: Dataverse and SharePoint, plus Work IQ for mail and meetings only |
| --- | --- | --- | --- |
| Covers | 8 of the 10 test questions | All 10 | All 10 |
| Exact numbers | Read from a column | Learn: Work IQ MCP has no retrieval-only mode, and says to use the source API for deterministic retrieval | Balances stay on Dataverse |
| Testing | Fixed sources, repeatable answers | Learn says previewing and testing consume credits on this harness | The Work IQ part costs to test |
| Cost | Copilot Credits after publishing. Estimator: 2,760 a month on my assumptions | Usage-based from the first test. No per-question estimate available | The standard part, plus Work IQ usage for 2 question types |
| Scope control | Per table, per role | Whole workloads only, and write operations are on by default | Work IQ limited to mail, Teams and Calendar |
| Could I build it here? | No: licence | No: no credits | No |

**Recommendation:** start with Dataverse and SharePoint on the standard harness. It covers 8 of the 10 questions with sources I can test, and the balance comes straight from a column. Add Work IQ only for the mail and meeting questions.

**What would change it:** existing Microsoft 365 Copilot licences. Then "my context" questions belong in Microsoft Copilot, which already includes Work IQ for those users, and the HR agent doesn't need Work IQ at all.

## Test results

Northlift Trial environment and its Microsoft 365 tenant, 26 December 2026. Details and raw output are in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc10-hr-agent-work-iq).

| # | Step | Result |
| --- | --- | --- |
| 1 | Policies in SharePoint; two tables with 5 rows each | **Pass** |
| 2 | Agent on the standard harness, answering one question of each type | **Not run: the standard harness isn't in the licence,** and chats need Copilot Credits the environment doesn't have. A stand-in passed (below) |
| 3 | 10 test questions, marked for Work IQ | **Written; not run by an agent** |
| 4 | Work IQ design with estimator output | **Pass,** for the standard agent. Work IQ itself couldn't be estimated |
| 5 | Export the solution | **Pass.** Tables and role |

**The stand-in for step 2.** I asked the five case and balance questions as the Web API calls the Dataverse MCP tools would make, impersonating the test employee:

| Check | Result |
| --- | --- |
| "My laptop allowance claim" finds HR-1001, Waiting on HR | Pass |
| "My open cases" lists only that one case | Pass |
| A colleague's paternity leave case returns nothing | Pass |
| Annual leave remaining is 7.5 days | Pass |
| Sick days taken is 2 | Pass |
| The employee sees 2 of 5 cases and 2 of 5 balances | Pass |
| Every stored balance adds up | Pass |

This shows the data and the row security give the right answers. It doesn't show the agent would choose the right source or word the answer well.

![Copilot Studio's "Add a tool" dialog searched for Work IQ, showing the Work IQ tool: "Grounds the agent in the user's Microsoft 365 work context."](/projects/hr-agent-work-iq-dataverse/work-iq-tool.png)

**What I saw of Work IQ.** It appears in the Add a tool dialog of an agent on the Microsoft Copilot harness. I didn't add it. Any test chat would use credits, and the environment has none.

**A label to watch.** Learn's Work IQ page for Copilot Studio is titled "(preview)", but its first line says Work IQ "is generally available", with some workloads in preview. My own notes had called the Business Apps workload preview. Learn no longer says that, so I corrected them.

## What it should be worth

Expected, not measured. The volumes are my assumptions:

- **Fewer repeat questions to HR.** In the test set, 8 of 10 questions have a fixed source the agent can answer from.
- **A bill you can predict.** Microsoft's estimator gave 2,760 Copilot Credits a month for 400 employees asking 3 times a month each. The estimator shows 1 credit as $0.01, so by my arithmetic that's about $27.60 a month. Microsoft says the estimator isn't a quote and suggests a 10 to 20% buffer.
- **The Work IQ cost stays unknown** until a pilot measures it. The estimator has no option for the Microsoft Copilot harness yet.

## Limits

- **The agent doesn't exist.** The instructions are written, but Copilot Studio wouldn't create a standard-harness agent on this licence, so none of the 10 questions ran through an agent.
- **No policy answers were tested.** The files are in SharePoint, but nothing read them.
- **Work IQ is paper only:** no tenant setting changed, no tool added, no chat.
- **Ownership stands in for "the employee".** Rows I own play other employees. A real build would link cases to employees from the HR system.
- **The stand-in ran through the Web API,** not the MCP server. It checks the data and security the server relies on, not the server.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- Get a licence with standard agents, create the agent, and run the 10 questions in Copilot Studio's evaluation feature.
- Pilot Work IQ with one team, Outlook mail and Calendar only, with a monthly credit limit, and measure what Q9 and Q10 actually cost.
- Link cases and balances to employees through a lookup filled from the HR system, not ownership.
- Add an "I can't see that" answer test for every question type, not just cases.

## Tools used

Copilot Studio (standard option checked, not allowed), Work IQ documentation, SharePoint, Dataverse and its Web API, Microsoft's Copilot Credit Estimator, Power Platform CLI (`pac`) for the export, Claude Code, and Playwright for the screen captures.

## Planning something similar?

Sort your questions by where the answer lives before you pick a context layer. If most answers are policies and table rows, you don't need the inbox. The [blog post](/writing/hr-agent-context-work-iq/) has the story.
