---
title: "Model the data before the screens: service orders, SLAs and terminations in Dataverse"
description: "Four tables and one status column each: the model I'd put where a workflow engine used to be. The three choices that mattered, the query that proves it, and where SharePoint lists break."
pubDate: 2026-12-26
category: "Dataverse"
tags: ["Dataverse", "Data modeling", "Model-driven apps", "Architecture", "Solution architect"]
coverImage: "/projects/service-orders-data-model/erd.svg"
coverAlt: "ERD of the service order model: Account, Service order, SLA, Termination request and Approval task."
featured: false
draft: false
---

Four tables and one status column each. That's the model I'd put where a workflow engine used to be.

## The system nobody wanted to touch

Microsoft has a public reference architecture about a company that ran its service orders on Angular, the Camunda workflow engine and PostgreSQL. The licences cost a lot. Every change, even a small one, needed the one team that understood the code. So small changes took a long time.

Each service order goes through approvals. Each order has SLAs, valid for 18 months by default. Some SLAs end early through a termination request, which has its own approvals.

I built my own version for a fictional company, Corvane Facilities, with sample data. Before any screen, I wanted the data model right. If the model is wrong, every screen and flow built on it inherits the problem.

## The model, and three choices that mattered

Four tables: Service order, SLA, Termination request and Approval task. One order has many SLAs. An SLA can have a termination request. Orders and terminations both have approval tasks.

Most of the thinking went into three small choices.

1. **Status is a choice column, not a lookup or its own table.** It's a fixed list (Draft, Submitted, Approved and so on) and it drives the process. Making it a table adds a join and a screen for something that almost never changes.
2. **Approval steps are a table, not columns on the order.** Each step has an owner, a date, an outcome and a comment, and an order can have several. Columns like "Approver 1" and "Approver 2" break the day a third approver appears.
3. **"Expiring" is a view, not a stored flag.** The view shows active SLAs with an end date in the next 30 days. A stored flag needs a job to keep it true, and it goes stale the day the job fails. A filter can't go stale.

There's one rule I left out of the schema on purpose: "at most one active termination per SLA." A lookup can't say "at most one active". That belongs in a plug-in or a flow check, and the design says so.

## What happened when I built it

A script read the schema file and created the tables, columns, choices and relationships through the Dataverse Web API. The pass check compared the metadata with the file: 0 of 22 columns missing. Then it loaded the sample data: 3 accounts, 5 orders, 8 SLAs, 2 terminations and 6 tasks.

The real test was one question: **"Which SLAs end this month on orders I own?"** In Dataverse that's one condition on the SLA's end date and one on the linked order's owner. It returned exactly two rows, the two I expected. A third SLA also ends this month, but its order belongs to a team, and it stayed out. I got the same two rows from FetchXML, from OData and in the view designer.

Not everything worked:

- **The business process flow failed.** Its designer asked me to re-enter my password, which an unattended run can't do. I tried writing the stages straight into the draft through the API. Microsoft doesn't support that. The first attempt was rejected. The second saved four stages, but activation was rejected. So the stages exist in a draft, not in a working flow.
- **No fresh trial.** My tenant allows one trial environment, and an earlier case is using it. I built in that one, in a separate solution, and exported it to Git.
- **Auditing works in a trial.** I checked, because the plan asked. The audit rows showed up within 30 seconds, just not in the first read five seconds after the change.

## Where SharePoint lists would have broken

I wrote up the same query against two lists, Service orders and SLAs, without building it.

The end-date filter is easy. "Orders I own" isn't, because the owner sits on the other list. A list view can't filter on a column from a lookup's target, so you either copy the owner onto every SLA and keep it in step with a flow, or you run two queries. Then come the limits on Microsoft's SharePoint page: a list view threshold of 5,000 items and a limit of 12 lookup joins per query. And nothing stops someone deleting an order and leaving its SLAs pointing at nothing, unless you set that up for each lookup by hand.

For a five-person team with a few dozen orders, lists are fine. For an approval process with history, row security and audit, they're the wrong place to start.

## The takeaway

If you can't answer your hardest question with the model alone, a screen won't fix it. Write the schema down, load sample data, and run the hard query before anyone opens the app designer.

The full write-up, with the test results and what's still missing, is in the [case study](/case-studies/service-orders-data-model/).
