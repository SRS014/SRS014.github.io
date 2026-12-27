---
title: "My environments expire in 30 days. Here's the ALM that makes that a non-issue"
description: "If your environment disappeared tomorrow, could you rebuild it from Git? A small GitHub Actions setup for trial environments, and the bug that testing it found."
pubDate: 2026-12-26
category: "Architecture"
tags: ["ALM", "GitHub Actions", "Dataverse", "Power Platform CLI", "Solutions", "Architecture"]
coverImage: "/projects/git-alm-short-lived-environments/architecture.svg"
coverAlt: "Diagram: a 30-day trial environment exports to a GitHub repo, a pull request is reviewed, and a workflow packs a managed solution for a target."
featured: false
draft: false
---

If your environment disappeared tomorrow, could you rebuild it from Git?

## The countdown

Everything I've built for this series lives in one trial environment. On the environment's details page there's a counter: days remaining. A standard trial lasts 30 days. Microsoft Learn says that after that, "the environment is disabled and deleted". You get one extension, another 30 days, and only in the last week. You can't back a trial up, copy it or restore it.

That counter changed how I think about environments. Most of us treat dev as the place where the work is. If dev can vanish, the work has to be somewhere else, and the environment becomes a scratch pad you could replace in an afternoon.

That's true for permanent environments too. Someone deletes a table in shared dev. Someone imports the wrong version. Nobody can say who changed what last week. The trial just makes the problem impossible to ignore.

## The decision

I had three realistic options.

**Pipelines in Power Platform with Dataverse Git integration.** This is Microsoft's built-in route, and it's the nicest one for makers: a deploy button inside Power Apps, approvals, run history. But Learn is clear that pipeline targets must be managed environments, and Git integration needs managed dev and target environments too. Managed environments need premium licences. I don't have them, and the GitHub connection for Git integration is still in preview anyway.

**Azure DevOps with the Power Platform Build Tools.** Solid and generally available. But all my work is on GitHub, and a second platform for one workflow felt like overhead.

**GitHub Actions for Power Platform with the pac CLI.** Works with plain trial environments. The repo is separate from any environment, so it survives when the trial doesn't.

I picked the third. If a client had managed environments and makers doing the releases, I'd pick the first without thinking twice.

## What happened

The setup is small. One workflow exports the solution from dev, unpacks it into readable XML and opens a pull request. A second one, on merge to main, packs it as managed and imports it into a target.

The first export produced 71 files: tables, forms, views, relationships, roles. That's the baseline. Then I changed one column in dev, raising its maximum length from 200 to 250, and exported again. The pull request showed one file and two lines. A reviewer could read that in five seconds without opening the environment.

That's the part that convinced me. A solution zip tells you nothing. A diff tells you exactly what's about to ship.

Then came the part I didn't expect.

I don't have a second environment to deploy into. The tenant allows one trial per user, and the pac CLI refused to make a Developer environment because new ones must be managed. So the import step can't run. Instead of skipping the whole step, I ran the half I could: I packed the exported folder as managed on my laptop, with the same command the workflow uses.

It failed. "Solution package type did not match requested type."

My template only exported the unmanaged solution. Learn says it plainly: the packaging tool "can't convert one type to another". To pack a managed solution from source control, you have to export both types and unpack them together. I'd read my own workflow several times, and it looked right. It would have failed on the first real release.

The fix was one extra export step and one changed word (`Unmanaged` to `Both`). After that, the managed pack worked, and so did the unmanaged one from the same folder. The fix sits in an open pull request in the template. I haven't merged it yet, so the template's main branch still has the bug.

I also got the very first sign-in check wrong. The value I saved as the client secret had picked up the next line of the command's output. The first run failed, I fixed it, and the second passed. Both runs are still in the public history. I'd rather show that than pretend it went smoothly.

## What I still haven't done

The import into a target has never run. Neither has a full rebuild: new environment, pack from main, import, open the app. Main doesn't even hold the solution yet, because I haven't merged an export. Until I do that and rehearse the rebuild, "I could rebuild from Git" is a belief, not a fact. It's first on my list for when the trial runs out.

## Takeaway

Put the work in the repo, not in the environment. Then test every step you plan to rely on, especially the ones that look obviously correct. Reading my workflow told me it was fine. Running it told me it wasn't.

The [case study](/case-studies/git-alm-short-lived-environments/) has the full test results and the comparison table, and the [template](https://github.com/SRS014/power-platform-alm-template) is public if you want to start from it.
