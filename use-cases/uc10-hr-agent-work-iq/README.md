# UC10 · Business context for an HR agent: Work IQ, Dataverse or both?

**Company:** Meridian Manufacturing (fictional). **Scenario:** [Microsoft Learn: modernize HR support](https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-hr-support). HR services span an HCM system, an IT portal and a learning platform; employees don't know where to ask, and HR answers the same questions again and again.

**Question:** where should an agent get business context: Work IQ, Dataverse directly, or both, and what does each cost?

## Decision note (draft)

- **Recommendation:** start with Dataverse for HR cases and leave balances, and SharePoint for policies, on the standard harness. It's predictable and testable. Add Work IQ only when answers need the person's own emails, meetings or files.
- **Rejected:** Work IQ by default (billed by usage, and in Copilot Studio it runs only on the Microsoft Copilot harness). The HCM vendor's own assistant (covers one system of three).
- **Correction after the Learn check (26 Dec 2026):** I'd written that the Business Apps workload is preview. Learn doesn't say that now: Business Apps is simply not selected by default. Learn's Work IQ page is titled "(preview)" but says Work IQ is generally available, with some workloads in preview.
- **What would change it:** existing Microsoft 365 Copilot licences and a wish to have the assistant inside Copilot. Then Work IQ is the natural layer.

## Design: one source per question type

| Question type | Example | Source | Why |
| --- | --- | --- | --- |
| Policy | How many days of paternity leave do we get? | SharePoint policy files (knowledge) | Same answer for everyone |
| My case | What's happening with my laptop allowance claim? | Dataverse `srs_hrcase` (MCP from UC9) | Personal, structured, row security |
| My balance | How much annual leave do I have left? | Dataverse `srs_leavebalance` | Personal number; must be exact |
| My context | What did my manager say about my training request last week? | Work IQ (email, Teams) | Only Microsoft 365 holds it |

The free build covers the first three. The fourth is designed on paper with a credit estimate from the Copilot Studio agent usage estimator.

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | 3 fictional policy files in a SharePoint site; `srs_hrcase` and `srs_leavebalance` with 5 rows each | 0.75 | Files and rows exist |
| 2 | Standard-harness agent: policies as knowledge, Dataverse MCP tools for cases and balances | 1.5 | Answers 1 question of each type |
| 3 | 10 test questions (3 policy, 3 case, 2 balance, 2 "my context"); mark which needed Work IQ | 0.5 | `evidence/results.csv` |
| 4 | Work IQ design on paper: workloads, permissions, what it adds, estimator output | 1 | `evidence/work-iq-design.md` |

Work IQ can't be tested at zero cost: don't build it. (Learn: Work IQ in Copilot Studio uses the Microsoft Copilot harness, where previewing and testing also consume credits.) The tenant needs SharePoint, and an admin must enable Work IQ. Check the trial dates before starting.

## Content

- **Title:** Work IQ or Dataverse? Where an HR agent should get its context
- **Hook:** Most HR questions don't need your inbox. Some do. That's the whole design.
- **Outline:** 1. Four HR question types and their best source. 2. What Work IQ adds, and what it costs. 3. My decision rule for business context.

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-hr-support
- https://learn.microsoft.com/microsoft-365/copilot/extensibility/work-iq/
- https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/add-work-iq
- https://learn.microsoft.com/power-apps/maker/data-platform/business-applications-work-iq
- https://learn.microsoft.com/microsoft-copilot-studio/guidance/choose-harness

## Results (26 Dec 2026)

Full log: [evidence/build-results.md](evidence/build-results.md). Work IQ design: [evidence/work-iq-design.md](evidence/work-iq-design.md).

| # | Result |
| --- | --- |
| 1 | **Pass.** Three policies in a SharePoint site; both tables with 5 rows each, plus an employee role that reads only its own rows |
| 2 | **Not run: the standard harness isn't in the licence.** (The environment also has 0 Copilot Credits, but Learn says standard harness billing starts after publishing, so that may not have blocked testing.) Stand-in: the 5 case and balance questions as Web API calls as the test employee, 7 of 7 checks pass |
| 3 | **Written, not run** by an agent. Q9 and Q10 need Work IQ |
| 4 | **Pass.** Estimator: 2,760 credits a month for the standard agent (my traffic assumptions). Work IQ couldn't be estimated: no option for the Microsoft Copilot harness |

## Review fixes (PR #27)

- Step 2 no longer gives the missing credits as a reason: the agent couldn't be created, and Learn says standard harness billing starts after publishing. Fixed in the case study, post and README.
- The estimator screenshot shows the total and price but not the inputs (card collapsed). Noted in the Work IQ design.
