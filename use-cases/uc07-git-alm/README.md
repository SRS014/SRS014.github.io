# UC7 · Short-lived environments: Git as the source of truth

**Scenario:** [Microsoft Learn: enterprise Power Platform ALM](https://learn.microsoft.com/power-platform/architecture/reference-architectures/enterprise-power-platform-alm). Shared dev environments, no trace of who changed what, hand-written release notes. My own twist: trial environments that disappear after about 30 days.

**Question:** how do I keep one source of truth and promote changes safely when environments are short-lived or not managed?

## Decision note (draft)

- **Recommendation:** GitHub Actions for Power Platform with the pac CLI. It works without managed environments, and the repo survives when the trial environment is deleted.
- **Rejected:** Dataverse Git integration plus pipelines in Power Platform (needs managed environments, a paid feature). Azure DevOps with the Build Tools (fine, but a second platform when my work already lives on GitHub).
- **What would change it:** a client with managed environments where low-code makers, not developers, release changes. Then pipelines plus Dataverse Git integration.

## Design

```
dev (trial env A) ──export + unpack──▶ GitHub (pull request, readable diff)
                                         │
                                     merge to main
                                         │
                         pack as managed ▼
                             target env (trial env B) ◀── import
```

Two workflows, written and ready in [workflows/](workflows/):

- **export-unpack.yml** (manual run): exports `SRSServiceOrders` unmanaged from dev, unpacks it into `use-cases/uc07-git-alm/solution/`, and opens a pull request with the diff.
- **pack-deploy.yml** (on merge to main touching the solution folder, or manual): packs it as managed and imports into the target.

They use service principal auth. **Secrets to create** (never in the repo): `PP_APP_ID`, `PP_CLIENT_SECRET`, `PP_TENANT_ID`, and variables `PP_DEV_URL`, `PP_TARGET_URL`. The app registration needs an application user in both environments with System Customizer (or System Administrator on a trial).

Copy them to `.github/workflows/` in a **separate public repo** for the template, so this portfolio repo doesn't run them.

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | App registration + client secret; application user in dev and target | 0.5 | `whoAmI` action succeeds |
| 2 | New public repo `power-platform-alm-template`; copy workflows; add secrets | 0.5 | Repo exists |
| 3 | Run export-unpack; review the pull request | 1 | PR shows unpacked XML |
| 4 | Merge; pack-deploy imports managed into target | 1 | Solution shows as managed in target |
| 5 | Change one column in dev; export again; read the diff | 0.5 | Diff shows only that column |

**The open question:** the target. One trial per user, so either a managed developer environment on a trial premium licence (not verified) or trial env B after A expires. Record what worked.

## Content

- **Title:** My environments expire in 30 days. Here's the ALM that makes that a non-issue
- **Hook:** If your environment disappeared tomorrow, could you rebuild it from Git?
- **Outline:** 1. Why source control, not the environment, is the source of truth. 2. The two workflows (template included). 3. When I'd switch to pipelines and Dataverse Git integration.

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/enterprise-power-platform-alm
- https://learn.microsoft.com/power-platform/alm/devops-github-actions
- https://learn.microsoft.com/power-platform/alm/devops-github-available-actions
- https://learn.microsoft.com/power-platform/alm/git-integration/faqs
- https://learn.microsoft.com/power-platform/admin/trial-environments
