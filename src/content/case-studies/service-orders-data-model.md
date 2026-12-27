---
title: "Service orders, SLAs and terminations: the data model first"
summary: "Four Dataverse tables, one status column each, for a multi-stage approval process, built in a trial with sample data. The hard query returned exactly the right rows; the process flow is next."
pubDate: 2026-12-26
kind: personal
company: "Corvane Facilities (fictional, sample data only)"
role: "Design, decisions and review. Build automated with Claude Code"
tools: ["Dataverse", "Power Apps model-driven apps", "Dataverse Web API", "Power Platform CLI", "Claude Code", "Playwright"]
outcomes:
  - { value: "2 of 2", label: "SLAs the hard query returned, both the expected ones, in FetchXML, OData and the view designer" }
  - { value: "6 of 8", label: "build steps that passed their check. The business process flow failed and the fresh trial was blocked" }
  - { value: "4 + 5", label: "tables and relationships, all created by scripts from one schema file, so the model can be rebuilt" }
video:
  src: "/projects/service-orders-data-model/service-orders-demo.mp4"
  poster: "/projects/service-orders-data-model/service-orders-demo-poster.jpg"
  captions: "/projects/service-orders-data-model/service-orders-demo.vtt"
  title: "Real captures from the maker portal: the solution, the SLA table, the two custom views with live rows and the order form. No sound. Sample data throughout. Sped up four times."
  note: "No running-app screens are shown. The model-driven app asked for a password I couldn't enter, so every capture is from the maker portal."
coverImage: "/projects/service-orders-data-model/hard-query-view.png"
coverAlt: "The view designer showing the SLAs ending this month for my orders view, with two rows: SLA-1000 and SLA-1002."
draft: false
---

## The problem

A facilities company runs its service orders on an old custom system: an Angular front end, the Camunda workflow engine and PostgreSQL. The licences are expensive. Every change, even a small one, needs the one team that knows the code.

Each order goes through stages and approvals. Each order can have several SLAs. An SLA is valid for 18 months by default and has to expire on time. Some SLAs get ended early through a termination request, which needs its own approvals.

Before anyone draws a screen, someone has to answer one question: what tables, relationships and status model does this need, and what is data versus logic?

## Who it's for

Corvane Facilities, a fictional company. Every customer, order and date here is sample data. The scenario follows Microsoft's public reference architecture, [Automate service order lifecycle and SLA governance with Power Platform](https://learn.microsoft.com/power-platform/architecture/reference-architectures/service-order-process). The legacy stack, the 18-month default and the move to a model-driven app all come from that page.

| Who | What they need |
| --- | --- |
| Requester | Raise an order, see its SLAs, ask to end one early |
| Commercial reviewer and primary approver | See what's waiting, approve or reject with a comment |
| Coordinator | "Which SLAs end this month on my orders?" in one place |
| Admin | One place for access, history and changes |

## What was built

In a Dataverse trial environment, inside one solution called `SRSServiceOrders` (publisher prefix `srs`):

| Piece | What it is |
| --- | --- |
| 4 tables | Service order, SLA, Termination request, Approval task |
| 5 relationships | Account to order, order to SLA, SLA to termination, order and termination to task. All five restrict delete, so a parent with children can't be deleted |
| Choice columns | One status per table, plus task type and outcome |
| 2 views | "SLAs ending this month for my orders" and "Expiring SLAs (next 30 days)" |
| Model-driven app | "Corvane Service Orders": forms with SLA and task subgrids, a site map, default views |
| Sample data | 3 accounts, 5 orders, 8 SLAs, 2 terminations, 6 approval tasks |
| Scripts | Node scripts that create all of it from `schema.json` and `sample-data.json`, so it can be rebuilt |

![The ERD: Account, Service order, SLA, Termination request and Approval task](/projects/service-orders-data-model/erd.svg)

## Architecture

![Architecture: requesters and approvers use the model-driven app on Dataverse; the process flow is dashed because it wasn't finished](/projects/service-orders-data-model/architecture.svg)

The app is thin on purpose. The rules live in the data model: which table owns what, what can't be deleted, and which status values exist. The screens come after.

## How it works

1. **The schema is a file.** `schema.json` lists every table, column, choice and lookup. A script reads it and calls the Dataverse Web API. Re-running it changes nothing that already exists.
2. **Status is a choice, not a lookup or a table.** It's a fixed list and it drives the process. Customer is a lookup because accounts are shared master data. Approval steps are a table, because each one has an owner, a date and a comment, and there can be many.
3. **"Expiring" is a view, not a stored flag.** The view shows active SLAs with an end date in the next 30 days. A stored flag would need a job to keep it true, and it would go stale the day the job fails. So the SLA status choice has only Active, Expired and Terminated, and both views show active SLAs only. A terminated SLA never shows as expiring.
4. **The hard query is one query.** "SLAs ending this month for orders I own" is an end-date condition (`this-month`) plus a condition on the linked order's owner (`eq-userid`). The same question also runs as OData through the Web API, and the view shows the same two rows in the maker portal.

![The SLAs ending this month for my orders view in the designer, with SLA-1000 and SLA-1002](/projects/service-orders-data-model/hard-query-view.png)

![The Expiring SLAs view: three rows, including one on an order I don't own](/projects/service-orders-data-model/expiring-view.png)

![The SRSServiceOrders solution: four tables, the app, its site map and one security role](/projects/service-orders-data-model/solution.png)

## Key decisions

| | A. Dataverse | B. SharePoint lists | C. Azure SQL with a custom API |
| --- | --- | --- | --- |
| Relationships | Real lookups, restrict delete | Lookup columns, no integrity by default | Full integrity |
| Row and column security | Built in (UC5) | Item permissions only | You build it |
| The hard query | One query | Two queries, or a copied owner column | One SQL query, plus an API around it |
| Audit | Built in, worked in the trial | Version history per item | You build it |
| Who maintains it | Makers | Makers | The specialist team the client wants to drop |

**Recommendation: Dataverse**, with the four tables, status as choice columns, and a business process flow for the stages.

SharePoint lists would work for a small team, but the hard query already needs a workaround. The [write-up of the same query on lists](https://github.com/SRS014/SRS014.github.io/blob/main/use-cases/uc03-service-order-data-model/evidence/sharepoint-note.md) covers the list view threshold (5,000 items) and the 12-join lookup limit, both from Microsoft's SharePoint limits page. Azure SQL rebuilds what Dataverse already gives, and brings back the specialist team.

**The one condition that would change it:** a reporting or compliance rule that the data must live in an existing SQL estate. Then Azure SQL, surfaced in Power Apps through virtual tables or a connector.

## Test results

Everything below ran on 26 December 2026 in a Dataverse trial environment. The evidence files are in the repo under `use-cases/uc03-service-order-data-model/evidence/`.

| # | Step | Result | Evidence |
| --- | --- | --- | --- |
| 1 | New trial environment | **Changed.** The tenant allows one trial and UC1's trial holds it. Built in that trial instead, in its own solution | pac output in the build notes |
| 2 | Solution `SRSServiceOrders`, prefix `srs` | Pass | `provision.log` |
| 3 | 4 tables, columns, choices, relationships | Pass: 0 of 22 schema columns missing from the metadata | `metadata-check.json` |
| 4 | Sample data | Pass: 3, 5, 8, 2 and 6 rows, as expected | `row-counts.json` |
| 5a | Model-driven app | Built and published through the Web API. The running app was **not checked**: it asked for a password | `mda.log` |
| 5b | Business process flow, stages move | **Fail.** The first attempt was rejected. The second saved four stages, then activation was rejected. Pass check not run | `bpf-result.md`, `bpf-live-check.json` |
| 6 | Hard query, view and Web API | Pass: 2 rows, the 2 expected, in FetchXML and OData. The order owned by the team was left out | `query-result.json` |
| 7 | Same query on SharePoint lists | Written up, not built (as planned) | `sharepoint-note.md` |
| 8 | Export and unpack | Pass, after taking the draft process flow out of the solution | `solution/` |
| Extra | Does auditing work in a trial? | Yes. After two edits the script read the audit log every few seconds: 0 rows at 5 seconds, 1 at 15, both at 30 | `audit-check.json` |
| Extra | Delete rules and app views (rechecked after review fixes) | Pass. Deleting an SLA that has a termination request was refused, and so was deleting a termination request that has an approval task. All 10 public views of the four tables are listed in the app | `review-fixes-check.json` |

Two things I changed and wrote down:

- **Dates.** The build ran on 26 December, which leaves five days in the month. The sample data put one SLA at 10 days out, which lands in January. I moved it to 4 days, as the README allows. The seed script now does this on any date: rows that must end this month move to the last day of the month when needed, and each move is recorded.
- **Order numbers start at SO-1004.** The first seed run failed after creating four orders, which used up numbers 1000 to 1003. I deleted those rows and ran it again.

## What it should be worth

Expected, not measured:

- **Changes without the specialist team.** A new status value or column is a change in the maker portal, not a code release. Microsoft's reference says its client wanted the new solution delivered within one month. That's Microsoft's figure for their client, not something I measured.
- **Fewer hand-made reports.** "What ends this month on my orders" is a view anyone can open, not a query someone writes on request.
- **Audit history by default.** I checked that it works in a trial. I didn't measure anything about it.

## Limits

- **The business process flow isn't finished.** The designer opens on the environment's own web address, which asked me to type the password again. I tried writing the stages straight into the draft definition through the Web API, which Microsoft doesn't support. The first attempt was rejected. The second saved four named stages, but activation was rejected because the stages have no fields. The draft is still in the environment with those four stages and no fields.
- **The running app wasn't opened.** Same password prompt. The app was built and published through the Web API, and the form is shown in the maker portal's form designer, not in the running app.
- **The 18-month default end date isn't built.** Learn says formula columns can only be defined in the Power Apps editor, not in code, and I didn't get to it through the browser. The sample data sets end dates directly.
- **"At most one active termination per SLA" isn't enforced.** The design says a plug-in or flow does it. Neither was built.
- **No fresh trial.** UC3 runs in UC1's trial, which expires around 6 January 2027. The solution is in Git, so it can be imported into a new environment.
- **Row and column security are UC5.** Here every query ran as an admin.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- Finish the process flow in the designer, then run the stage check.
- Add the formula column for the default end date and a check for the one-active-termination rule.
- Add a custom page as the landing screen, as Microsoft's reference does.

## Tools used

Dataverse, Power Apps model-driven apps, the Dataverse Web API, Power Platform CLI (`pac`), Claude Code and Playwright for the screen captures.

## Planning something similar?

Start with a schema file, not a screen. The [blog post](/writing/model-the-data-before-the-screens/) walks through the three modelling choices that mattered and where SharePoint lists would have broken. The scripts and the unpacked solution are in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc03-service-order-data-model).
