# UC3 · Service orders, SLAs and terminations: the data model

**Company:** Corvane Facilities (fictional). **Scenario:** [Microsoft Learn: service order process](https://learn.microsoft.com/power-platform/architecture/reference-architectures/service-order-process). A legacy Angular, Camunda and PostgreSQL system with high licence costs and a dedicated team for every change; SLAs are valid 18 months by default and must expire and terminate on time.

**Question:** what tables, relationships and status model does a multi-stage approval process need, and what stays data versus logic?

## Decision note (draft)

- **Recommendation:** Dataverse, with Service order, SLA, Termination request and Task tables, status as choice columns, and a business process flow for the stages. One order has many SLAs, each SLA can have one termination, and the process needs row and column security, auditing and a model-driven app.
- **Rejected:** SharePoint lists (no real relational integrity, weak row security, hard queries across lists). Azure SQL with a custom API (rebuilds what Dataverse gives for free, and needs the specialist team the client wants to drop).
- **What would change it:** a reporting or compliance rule that the data must live in an existing SQL estate. Then Azure SQL, surfaced through virtual tables or a connector.

## Design

```mermaid
erDiagram
  ACCOUNT ||--o{ SERVICE_ORDER : "customer"
  SERVICE_ORDER ||--o{ SLA : "has"
  SLA ||--o| TERMINATION_REQUEST : "may have"
  SERVICE_ORDER ||--o{ TASK : "approval tasks"
  TERMINATION_REQUEST ||--o{ TASK : "approval tasks"
  SERVICE_ORDER {
    string srs_ordernumber "autonumber SO-####"
    choice srs_status "Draft, Submitted, Approved, Rejected, Active, Closed"
    lookup srs_customer "Account"
    lookup ownerid "user or team"
    currency srs_contractvalue "column security in UC5"
  }
  SLA {
    string srs_slanumber "autonumber SLA-####"
    date srs_startdate
    date srs_enddate "default start + 18 months"
    choice srs_status "Active, Expired, Terminated"
  }
  TERMINATION_REQUEST {
    string srs_reason
    date srs_requestedend
    choice srs_status "Requested, Approved, Rejected, Done"
  }
  TASK {
    choice srs_tasktype "Commercial review, Primary approval"
    choice srs_outcome "Pending, Approved, Rejected"
    string srs_comment
  }
```

Machine-readable spec: [schema.json](schema.json). **Choice vs lookup vs table:** status is a choice (fixed list, drives the process); customer is a lookup (shared master data); approval steps are a table (each has an owner, a date and a comment, and there can be many).

**Data vs logic:** the 18-month default end date and "Expiring" (within 30 days) are logic. Default end date: a Power Fx formula column or business rule. Expiring: a calculated view filter, not a stored flag, so it can't go stale.

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | Create a new trial environment (Dataverse on) | 0.25 | Environment URL recorded |
| 2 | Create solution `SRSServiceOrders`, publisher prefix `srs` | 0.25 | Solution exists |
| 3 | Create the 4 tables, columns, choices and 1:N relationships from schema.json | 1.5 | Web API `$metadata` lists all columns |
| 4 | Load sample data from [sample-data.json](sample-data.json) (3 accounts, 5 orders, 8 SLAs, 2 terminations, 6 tasks) | 0.5 | Row counts match |
| 5 | Model-driven app with the 4 tables, a business process flow on Service order (Draft → Submitted → Approved → Active) | 1 | BPF stages move on a sample order |
| 6 | Hard query: "all SLAs ending this month for orders I own" as a view and a Web API query | 0.5 | Returns the expected 2 sample SLAs (dates set relative to the build date) |
| 7 | Same query against two SharePoint lists, written up (not built) | 0.25 | Note written |
| 8 | Export solution, unpack to `solution/` | 0.25 | Files committed |

Business process flows can't be created in a Developer Plan environment, so use a trial. Check whether auditing works in a trial and record the answer.

**Script run order:** `provision.mjs`, `seed.mjs`, `mda.mjs`, `query-and-views.mjs`, then `bpf.mjs` (only on a fresh draft from the designer). `query-and-views.mjs` must run after `mda.mjs`, because it adds its two views to the app. An app that lists views for a table shows users only those views.

**Review fixes (PR #20, 26 Dec 2026):** the SLA status choice no longer has a stored "Expiring" value (it is a view filter), both SLA views show active SLAs only, all five relationships restrict delete, the app lists every public view, the audit check polls and keeps every read, and seed dates fit the month on any build date. Live checks: `evidence/review-fixes-check.json`, `evidence/audit-check.json`, `evidence/bpf-live-check.json`. `solution/` was refreshed from a new export, keeping only UC3's changes: the solution now also holds UC5's roles and field security profiles, which belong to UC5. `evidence/SRSServiceOrders.zip` is still the original export from the build run.

**Evidence:** `erd.svg`, `bpf.png`, `query-result.json`, `app-order-form.png`.

## Content

- **Title:** Model the data before the screens: service orders, SLAs and terminations in Dataverse
- **Hook:** Four tables and one status column replaced a workflow engine.
- **Outline:** 1. The legacy system and why changes were slow. 2. The ERD, and the three modelling choices that mattered. 3. Where SharePoint lists would have broken.

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/service-order-process
- https://learn.microsoft.com/power-apps/guidance/planning/data-modeling
- https://learn.microsoft.com/power-apps/maker/data-platform/why-dataverse-overview
- https://learn.microsoft.com/power-platform/admin/trial-environments
