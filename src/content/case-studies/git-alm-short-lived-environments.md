---
title: "Git as the source of truth when the environment expires in 30 days"
summary: "A personal reference build: GitHub Actions export a trial environment's solution and open a pull request. One changed column became a two-line diff. Testing the pack step found a bug in my template."
pubDate: 2026-12-26
kind: personal
company: "Corvane Facilities (fictional, sample data only)"
role: "Design, decisions and review. Build automated with Claude Code"
tools: ["GitHub Actions for Power Platform", "Power Platform CLI", "Dataverse", "Dataverse Web API", "GitHub", "Dependabot", "Claude Code", "Playwright"]
outcomes:
  - { value: "71 files", label: "of readable XML from one export, reviewed as a pull request instead of a zip file" }
  - { value: "2 lines", label: "the whole diff after changing one column in dev, in one file" }
  - { value: "1 bug", label: "found in my own template by testing the pack step before relying on it" }
video:
  src: "/projects/git-alm-short-lived-environments/git-alm-demo.mp4"
  poster: "/projects/git-alm-short-lived-environments/git-alm-demo-poster.jpg"
  captions: "/projects/git-alm-short-lived-environments/git-alm-demo.vtt"
  title: "Real captures of the public template repo: the workflow runs, an export, its pull request, the two-line column diff and the proposed fix. No sound. Sped up 1.5 times."
  note: "Captured signed out of GitHub, so the pages look the way a visitor sees them. No Power Platform screens: the point of this one is that the work lives in the repo."
coverImage: "/projects/git-alm-short-lived-environments/column-diff.png"
coverAlt: "A GitHub comparison between two exports: one changed file, Entity.xml, with MaxLength 200 changed to 250 and Length 400 changed to 500."
draft: false
---

## The problem

My Power Platform work for this series runs in a trial environment. A standard trial lasts 30 days. After that, Microsoft Learn says, "the environment is disabled and deleted". There's one self-service extension of 30 days, available in the last seven days. Trials can't be backed up, copied or restored.

So the environment can't be the source of truth. If it disappears, everything I built in it goes too, unless it already lives somewhere else.

Teams with permanent environments have a version of the same problem. Microsoft's [enterprise ALM reference architecture](https://learn.microsoft.com/power-platform/architecture/reference-architectures/enterprise-power-platform-alm) lists them: shared development environments, limited change traceability and inconsistent release documentation. A short-lived environment just makes it urgent.

The question: how do I keep one source of truth, and promote changes safely, when the environments are short-lived and not managed?

## Who it's for

Corvane Facilities is a fictional company. The solution is `SRSServiceOrders` from an earlier case in this series ([the data model](/case-studies/service-orders-data-model/) and [access control](/case-studies/dataverse-access-control/)): four tables, a model-driven app and four security roles.

| Who | What they need |
| --- | --- |
| Developer | Rebuild dev from the repo if the environment goes away |
| Reviewer | See exactly what changed before it ships, without opening the environment |
| Whoever releases | Ship the same reviewed files every time, as a managed solution |

## What was built

- **A public template repo,** [SRS014/power-platform-alm-template](https://github.com/SRS014/power-platform-alm-template), with three workflows:
  - **who-am-i:** checks the service principal can sign in.
  - **export-unpack:** run by hand. It exports the solution from dev, unpacks it into readable XML and opens a pull request.
  - **pack-deploy:** runs on merge to main. It packs the solution as managed and imports it into a target.
- **A service principal** made with `pac admin create-service-principal`: an app registration, a client secret and an application user in dev.
- **Repo secrets** for the app ID, tenant ID, client secret and environment URL. The URL is a secret, not a variable, so GitHub masks it in the public run logs.
- **Hardening:** every action pinned to a commit SHA, the least permissions each workflow needs, and Dependabot to keep the pins current.

There's no target environment, so pack-deploy has never imported anything. More on that below.

## Architecture

![Dev is a 30-day trial. export-unpack exports the solution twice, unpacks both into readable XML and opens a pull request. A person reads the diff and merges. pack-deploy packs as managed and imports into a target, which wasn't built.](/projects/git-alm-short-lived-environments/architecture.svg)

## How it works

**Export.** The workflow signs in with the service principal and exports `SRSServiceOrders` from dev. It then unpacks the zip into one XML file per table, form, view, relationship and role, and commits that to a new branch. The last step opens a pull request against main.

**Review.** The pull request is where a person decides. The first export was 71 files. After that, each export only shows what changed. When I raised one column's maximum length from 200 to 250 in dev and exported again, the diff was one file and two lines: `MaxLength` and `Length`. (In these files Length is always twice MaxLength, so it moved too.)

![The workflow runs in the public repo: the failed first sign-in check, the successful one, and three exports.](/projects/git-alm-short-lived-environments/workflow-runs.png)

**Release.** Merging to main triggers pack-deploy, which packs the folder as a managed solution and imports it into the target. Makers change things in dev. Everywhere else gets the managed copy built from the reviewed files.

**Rebuild.** When the trial expires, the plan is: create a new environment, pack the unmanaged solution from main, import it and carry on. I've tested the pack. I haven't rehearsed the whole rebuild. And today main doesn't hold the solution yet: no export pull request has been merged, so the exports sit on their own branches (a copy is also in this repo).

## Key decisions

**How should changes get from an expiring dev environment to everywhere else?**

| | GitHub Actions + pac CLI | Pipelines in Power Platform + Dataverse Git integration | Azure DevOps + Power Platform Build Tools |
| --- | --- | --- | --- |
| Works without managed environments | Yes | No. Learn: pipeline targets must be managed environments, and Git integration needs managed dev and target environments | Yes |
| Who runs it | Developers | Makers, from inside Power Apps | Developers |
| Readable diff before release | Yes, as a pull request | Yes, Git integration commits from the solution | Yes, as a pull request |
| Extra to set up | App registration, repo secrets | Managed environments; for GitHub, a GitHub App and an Azure Key Vault | App registration, a second platform to run |
| Status | Generally available | Pipelines generally available; Git integration's GitHub connection is **preview** | Generally available |
| Survives the environment being deleted | Yes, the repo is separate | The repo does; the pipeline host's history lives in an environment | Yes |

**Recommendation:** GitHub Actions with the pac CLI. It's the only option here that works with the environments I actually have, and my work already lives on GitHub. Everything that matters sits in the repo, which outlives any environment.

**What would change it:** a client with managed environments where makers, not developers, release changes. Then I'd use pipelines in Power Platform with Dataverse Git integration. Makers get a deploy button inside the product, and admins get approvals and run history without anyone writing YAML.

## Test results

Northlift Trial environment as dev, 26 December 2026. Full details and run links are in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc07-git-alm).

| # | Step | Result |
| --- | --- | --- |
| 1 | Service principal signs in (who-am-i) | **Pass** on the second run. The first failed because the value I saved as the client secret had picked up the next line of the command output. |
| 2 | Public repo, secrets, workflow permissions | **Pass** |
| 3 | Export, unpack, open a pull request | **Pass.** 71 XML files in the pull request. No environment URL, environment ID or email address in them. |
| 4 | Merge, pack as managed, import into target | **Not run: no target environment.** The pack half ran on my laptop: it **failed** first, then **passed** after a fix (below). The fix isn't merged yet. The import never ran. |
| 5 | Change one column in dev, export again, read the diff | **Pass.** One file, two lines. |

![The diff between two exports after changing one column: MaxLength 200 to 250, Length 400 to 500.](/projects/git-alm-short-lived-environments/column-diff.png)

**The bug step 4 found.** With no target, I packed the exported folder as managed on my laptop, using the same command the workflow runs. It failed: "Solution package type did not match requested type." My template exported unmanaged only, and Learn is clear that SolutionPackager "can't convert one type to another". The fix is to export twice, unmanaged and managed, and unpack both into one folder with `solution-type: Both`. After that, the managed pack worked (the zip's solution.xml says `<Managed>1</Managed>`), and so did an unmanaged pack from the same folder. The fix is in [pull request #8](https://github.com/SRS014/power-platform-alm-template/pull/8) in the template. It isn't merged yet, so the template's main branch still exports unmanaged only.

Without that test, the first real release would have failed at the pack step. The workflow had looked correct when I read it.

![The proposed fix: a second export step with managed set to true, and the unpack changed to Both.](/projects/git-alm-short-lived-environments/export-both-fix.png)

**Why there's no target.** The tenant allows one trial per user. `pac admin create --type Developer` failed with "New Developer environments must be Managed Environments". That matches Learn: [unmanaged developer environments are deprecated](https://learn.microsoft.com/power-platform/important-changes-coming#deprecation-of-unmanaged-developer-environments-and-the-power-apps-developer-plan), and the developer type now exists only as a managed developer environment. Managed environments need premium licences. I didn't pay for one.

## What it should be worth

Expected, not measured:

- **Losing the environment stops being a crisis.** The solution is in Git (on the export branches until one is merged). A new environment plus one import should bring it back. I haven't rehearsed that yet.
- **Reviews get real.** A reviewer reads two changed lines instead of trusting a zip file. Who changed what, and when, is in the Git history.
- **Releases repeat.** The same workflow packs the same reviewed files every time, with no hand-built zip files.

## Limits

- **The import into a target was never run.** The design ends in a managed import that I haven't tested.
- **The fix isn't merged.** Until [pull request #8](https://github.com/SRS014/power-platform-alm-template/pull/8) is merged, anyone who copies the template gets the unmanaged-only export and the same pack failure.
- **Main holds no solution yet.** No export pull request has been merged. The right order is #8, then #9 (the export with both types). Merging #6 or #7 would fail at the pack step, and any merge starts pack-deploy, which fails at the import while no target URL is set.
- **The rebuild from Git hasn't been rehearsed.** Packing works. Importing into a fresh environment hasn't been tried.
- **Data isn't in Git.** Solutions carry the tables, not the rows. Sample data would need its own export.
- **One developer.** I haven't tested two people exporting from two dev environments into the same repo, or merge conflicts in solution XML.
- **The client secret expires** in a year, and someone has to rotate it. Learn has a [tutorial for OIDC federated credentials](https://learn.microsoft.com/power-platform/alm/tutorials/github-actions-oidc-fic) with these actions, which removes the stored secret. I didn't set it up.
- **Every run shows a warning** that actions/checkout v4 targets Node.js 20, which is deprecated. Dependabot has open updates for the Power Platform actions. I didn't merge them in this build.
- **The template repo was created and pushed straight to main** for its first two commits. Later changes went through pull requests, but main has no branch protection, so nothing enforces that.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- Rehearse the rebuild: new environment, pack from main, import, check the app opens.
- Get a managed target and run the import, then add a check that the solution shows as managed there.
- Swap the client secret for federated credentials.
- Fail the export pull request if the unpacked files contain an environment URL or an email address, instead of checking by hand.

## Tools used

GitHub Actions for Power Platform (v1.9.3, pinned by SHA), Power Platform CLI (`pac` 2.13.1), the Dataverse Web API for the column change, GitHub and Dependabot, Claude Code, and Playwright for the screen captures.

## Planning something similar?

Ask yourself one question: if your environment disappeared tomorrow, could you rebuild it from Git? If not, start with the export workflow. It's the cheapest part and the one that saves you. Then test every step you plan to rely on, including the ones that look right. The [blog post](/writing/environments-expire-alm/) tells the story, and the [template](https://github.com/SRS014/power-platform-alm-template) is public.
