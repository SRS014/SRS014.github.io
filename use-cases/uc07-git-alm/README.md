# UC7 · Short-lived environments: Git as the source of truth

**Scenario:** [Microsoft Learn: enterprise Power Platform ALM](https://learn.microsoft.com/power-platform/architecture/reference-architectures/enterprise-power-platform-alm). Shared development environments, limited change traceability, inconsistent release documentation. My own twist: trial environments that disappear after about 30 days.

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

The workflows live in the public repo [SRS014/power-platform-alm-template](https://github.com/SRS014/power-platform-alm-template), so this portfolio repo never runs them. Copies are in [workflows/](workflows/) (taken from the template's `fix/export-both` branch):

- **who-am-i.yml** (manual): checks the service principal can sign in to dev.
- **export-unpack.yml** (manual): exports `SRSServiceOrders` from dev twice (unmanaged and managed), unpacks both into `solution/SRSServiceOrders/` with `solution-type: Both`, and opens a pull request.
- **pack-deploy.yml** (on merge to main touching `solution/`, or manual): packs as managed and imports into the target.
- **dependabot.yml**: keeps the pinned action SHAs current.

Actions are pinned to commit SHAs. Service principal auth. **Repo secrets** (never in the repo): `PP_APP_ID`, `PP_CLIENT_SECRET`, `PP_TENANT_ID`, `PP_DEV_URL`, `PP_TARGET_URL`. The URLs are secrets, not variables, so GitHub masks them in the public run logs. The app registration needs an application user in each environment (System Administrator on a trial).

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | App registration + client secret; application user in dev and target | 0.5 | `whoAmI` action succeeds |
| 2 | New public repo `power-platform-alm-template`; copy workflows; add secrets | 0.5 | Repo exists |
| 3 | Run export-unpack; review the pull request | 1 | PR shows unpacked XML |
| 4 | Merge; pack-deploy imports managed into target | 1 | Solution shows as managed in target |
| 5 | Change one column in dev; export again; read the diff | 0.5 | Diff shows only that column |

**The open question:** the target. One trial per user, so either a managed developer environment on a trial premium licence (not verified) or trial env B after A expires. What happened: `pac admin create --type Developer` failed with "New Developer environments must be Managed Environments", and pac has no option to make it managed. No second trial was available. So step 4 stops after the pack.

## Results (26 Dec 2026)

| # | Result | Evidence |
| --- | --- | --- |
| 1 | **Pass** on the second run. Run 1 failed: I had stored the wrong text as the client secret. | [who-am-i run 2](https://github.com/SRS014/power-platform-alm-template/actions/runs/51855943579) |
| 2 | **Pass.** Public repo, four secrets (the target URL waits for a target), workflow write permission for pull requests. | [the repo](https://github.com/SRS014/power-platform-alm-template) |
| 3 | **Pass.** 71 unpacked XML files in [PR #6](https://github.com/SRS014/power-platform-alm-template/pull/6). No environment URL or email address in the files. | [export run 1](https://github.com/SRS014/power-platform-alm-template/actions/runs/51856193803) |
| 4 | **Not run: no target environment.** The pack half ran locally. First try **failed**: an unmanaged-only export can't pack as managed. Fixed in [PR #8](https://github.com/SRS014/power-platform-alm-template/pull/8) (export both, unpack Both), not merged yet; after that the managed pack passed. Import never ran. | [evidence/pack-managed.log](evidence/pack-managed.log) |
| 5 | **Pass.** `srs_title` MaxLength 200 to 250 through the Web API. The diff between exports 1 and 2 is one file, two lines (MaxLength and Length). | [evidence/export1-vs-export2.diff](evidence/export1-vs-export2.diff), [compare](https://github.com/SRS014/power-platform-alm-template/compare/export/SRSServiceOrders-1..export/SRSServiceOrders-2) |

The unpacked solution in [solution/](solution/) is from export run 3 (both types). Details in [evidence/build-results.md](evidence/build-results.md).

## Content

- **Title:** My environments expire in 30 days. Here's the ALM that makes that a non-issue
- **Hook:** If your environment disappeared tomorrow, could you rebuild it from Git?
- **Outline:** 1. Why source control, not the environment, is the source of truth. 2. The two workflows (template included). 3. When I'd switch to pipelines and Dataverse Git integration.

## Review fixes (PR #23)

A review checked every claim against the template repo. The counts, the two-line diff and the run results held. The write-up was corrected where it went further than the repo:

- The fix (template PR #8) is **not merged**, so the template's main branch still exports unmanaged only.
- Template main holds **no solution** yet: no export pull request has been merged. Merge order when ready: #8, then #9. Merging #6 or #7 would fail at the pack step, and any merge starts pack-deploy, which fails at the import while `PP_TARGET_URL` is unset.
- Template main has no branch protection, so the video caption no longer says nothing reaches main without review.
- "Length is the size in bytes" was not on Learn; the text now says only that Length is twice MaxLength in these files.

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/enterprise-power-platform-alm
- https://learn.microsoft.com/power-platform/alm/devops-github-actions
- https://learn.microsoft.com/power-platform/alm/devops-github-available-actions
- https://learn.microsoft.com/power-platform/alm/git-integration/faqs
- https://learn.microsoft.com/power-platform/admin/trial-environments
