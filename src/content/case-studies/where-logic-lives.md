---
title: "Same logic, three homes: canvas app, Dataverse function or Azure Function?"
summary: "A personal reference build: one allocation rule run three ways against the same 170 tasks. All three assigned the same 142 tasks. The canvas app waited about four times longer when the logic lived in the app."
pubDate: 2026-12-26
kind: personal
company: "Tasklane Field Services (fictional, sample data only)"
role: "Design, decisions and review. Build automated with Claude Code"
tools: ["Power Apps canvas apps", "Dataverse", "Dataverse functions (preview)", "Azure Functions Core Tools", "Dataverse Web API", "Power Platform CLI", "Claude Code", "Playwright"]
outcomes:
  - { value: "51 s → 12.6 s", label: "median wait in the real canvas app, nested ForAll against calling the Dataverse function. Trial timings, 3 runs each" }
  - { value: "142 → 10", label: "requests the app sent to Dataverse for the same 142 assignments" }
  - { value: "15 of 15", label: "timed runs across five variants that produced exactly the expected 142 assignments" }
video:
  src: "/projects/where-logic-lives/where-logic-lives-demo.mp4"
  poster: "/projects/where-logic-lives/where-logic-lives-demo-poster.jpg"
  captions: "/projects/where-logic-lives/where-logic-lives-demo.vtt"
  title: "Real captures: the solution with the function, then the published canvas app running the nested ForAll and the Dataverse function. No sound. Sample data. Sped up three times."
  note: "The Azure Function isn't in the video. It ran on my laptop and was called from a script, so there's no app screen for it."
coverImage: "/projects/where-logic-lives/architecture.svg"
coverAlt: "Same logic, three homes: the canvas app runs the nested ForAll itself, calls a Dataverse function, or uses an Azure Function."
featured: true
draft: false
---

## The problem

A field services company has a canvas app that allocates work. For every location it loops over the tasks, finds a resource with the right skill and writes an assignment. The formula is a `ForAll` inside a `ForAll`, with a `Filter` and a `Patch` for each task. It works. The screen just sits there while it runs.

Microsoft describes this pattern in a public reference architecture, [Optimize performance of canvas apps](https://learn.microsoft.com/power-platform/architecture/reference-architectures/optimize-performance-canvas-apps): a resource allocation app with nested loops sending many separate requests to Dataverse. The question is where that logic should live: in the app, inside Dataverse, or in Azure behind a connector.

## Who it's for

Tasklane Field Services, a fictional company. Every resource, location and task is sample data.

| Who | What they need |
| --- | --- |
| Dispatcher | Press one button and get the day's assignments without waiting |
| Maker who owns the app | Logic they can read and change without a developer |
| Platform owner | Logic that runs the same way for every app and flow, not copied into each one |

## What was built

All in a Dataverse trial, in its own solution, `SRSAllocation`:

- **Four tables:** Resource (skill), Location, Work task (location, required skill, hours) and Assignment (resource, task, hours, run). Seeded with 20 resources, 10 locations and 170 tasks. Every sixth task needs a skill no resource has, so 142 tasks get assigned and 28 don't. Every run should produce exactly that.
- **A canvas app, Tasklane Allocation,** with two buttons and one label. One button runs the nested `ForAll`. The other calls the Dataverse function once per location. The label shows how long the run took.
- **A Dataverse Power Fx function, `AllocateLocation` (preview).** Saving it in the maker portal also created a custom API, `srs_AllocateLocation`, with two inputs and one output. That's how apps, flows and code call it.
- **An Azure Function, `allocate`,** in JavaScript, run on my laptop with Azure Functions Core Tools. It takes resources and tasks and returns the assignments. A script read the data, called it and wrote the result back in one batch.
- **A timing script** that clears the assignments, runs one variant, and checks the result.

The custom API with a C# plug-in wasn't built. It's described from Learn below.

![The new function panel in the maker portal: two text inputs, one integer output, four tables and the formula.](/projects/where-logic-lives/function-designer.png)

## Architecture

![Same logic, three homes. The canvas app either runs the nested ForAll itself (142 requests, 51.1 s), calls the Dataverse function (10 calls, 12.6 s), or an Azure Function computes the assignments and a script writes them back (4 requests, 5.4 s).](/projects/where-logic-lives/architecture.svg)

## How it works

The rule is the same in all three places: for each task, take the first resource whose skill matches, and create an assignment.

**In the app**, the formula reads the tasks for each location, looks up a resource per task, and patches one row at a time. Every lookup and every write is a call from the browser to Dataverse.

**In the Dataverse function**, the same loop is written in Power Fx and saved in Dataverse. The app sends one request per location and Dataverse does the loop on the server. Learn says "Functions run in the transaction context". I read that as one transaction per call, so a failure part-way through one location doesn't leave half its rows. I didn't test a failure.

One small thing I noticed: Dataverse stores the formula with logical names (`srs_worktask`, `srs_requiredskill`), even though I typed display names.

**In the Azure Function**, the loop is plain JavaScript and has no idea Dataverse exists. Something has to read the data first and write the result back afterwards. Here that was my script, which wrote all 142 rows in one `$batch` changeset.

## Key decisions

**Where should the allocation logic live?**

| | In the canvas app | Dataverse function (preview) | Azure Function behind a custom connector |
| --- | --- | --- | --- |
| Measured here (median of 3) | 51.1 s, 142 requests | 12.6 s from the app, 10 requests | 5.4 s from a script, 4 requests |
| Language | Power Fx | Power Fx | JavaScript (or C#) |
| Who can maintain it | Makers | Makers | Developers |
| Transaction | One per `Patch` | One per call (Learn) | Outside Dataverse; the write-back is its own transaction |
| Reuse from flows and other apps | Copy the formula | Call the same function | Call the same connector |
| Extra to run | Nothing | Nothing | Azure hosting, an app registration, secrets, monitoring |
| Status | Generally available | **Preview** | Generally available |

A fourth option, a custom API backed by a C# plug-in, sits between the last two. It runs inside Dataverse like the function and it's generally available. It needs .NET skills, and Learn says a Dataverse operation and its plug-ins must finish within 2 minutes or the whole operation is rolled back.

**Recommendation:** move the logic out of the app and into a Dataverse function. It's the same language the makers already write. It cut the app's wait by about four times in my runs and its requests from 142 to 10. And it adds nothing new to host. The Azure version was faster from my script, but the function itself took 0 to 2 ms, so most of that 5.4 s was reading and writing, and it ran on my laptop with no network hop to Azure and no authentication. A hosted version adds both, plus code the makers can't maintain.

**What would change it:** if this has to run in production before Dataverse functions are generally available. Microsoft says preview features aren't meant for production use. Then I'd put the same loop in a custom API with a C# plug-in and accept that a developer owns it. If the logic needed external calls or work longer than the 2-minute limit, I'd use the Azure Function instead.

## Test results

Northlift Trial environment, client in Dhaka, 26 December 2026. Assignments deleted before every run. Each run checked: 142 rows, every resource's skill matches its task, no task twice. The runs started from code also saved which resource got each task, and all 11 of them matched (`picks-comparison.json`). The canvas runs didn't save that, so for them only the tasks and skills were checked. Raw results are in the repo.

| # | Step | Result |
| --- | --- | --- |
| 1 | Tables and 200 seed rows | Pass: 20 resources, 10 locations, 170 tasks |
| 2 | Canvas app with the nested `ForAll`, 3 timed runs | Pass: 51,073 / 49,635 / 55,887 ms. 159 / 142 / 142 requests. 142 assignments each time |
| 3 | Dataverse function called from the canvas app, 3 timed runs | Pass: 14,740 / 12,643 / 11,721 ms. 11 / 10 / 10 requests. The same 142 tasks assigned |
| 3b | Same function called through the Web API, 3 runs | Pass: 12,268 / 12,745 / 12,790 ms. 10 requests each |
| 4 | Azure Function locally with Core Tools, 3 runs | Pass: 6,050 / 5,438 / 4,799 ms. 4 requests each. The function's own time was 0 to 2 ms |
| 4b | The app's request pattern replayed from code, no caching | Pass: 110,745 / 109,543 / 92,102 ms. 323 requests each |
| 5 | Comparison table | Done |
| 6 | Same resource per task across runs | 11 of 11 runs that saved picks gave identical picks, including one extra replay with an explicit order. The 6 canvas runs didn't save picks |
| | Solution export and unpack | Pass |

![The canvas app after a nested ForAll run: 'Nested ForAll: 55,887 ms'.](/projects/where-logic-lives/canvas-nested-result.png)

How the numbers were taken: the app records `Now()` before and after the work and shows the difference. Playwright counted every request the browser sent to Dataverse while the button ran. I didn't use Monitor.

Two things I didn't expect. The real app sent far fewer requests than my replay (142 against 323). The player cached the repeated resource lookups and sent its writes as POST `$batch` calls, so the replay is a worst case, not what the app does. And the first run of each button sent a few extra requests, loading data later runs reused.

The ratio is my arithmetic: 51.1 s divided by 12.6 s is about 4.

## What it should be worth

Expected, not measured:

- **Dispatchers wait less.** In this trial the wait dropped from about 51 seconds to about 13. A production environment, a different region or more data would change both numbers.
- **One copy of the rule.** A flow or another app can call the same function instead of copying the formula.
- **Fewer half-finished runs.** With the loop in the app, a dropped connection part-way leaves some assignments written and some not. Inside one function call that shouldn't happen. I didn't test it.

## Limits

- **Dataverse functions are preview.** Microsoft says preview features aren't meant for production use and may have restricted functionality.
- **Trial timings from one machine.** Dhaka to a US trial environment, on one evening. Treat the numbers as a comparison between the three, not as what production will show.
- **The function is called 10 times, once per location.** A version that does all 170 tasks in one call wasn't built or timed.
- **The Azure Function ran locally and was called from a script.** There was no custom connector, no hosting, no cold start and no authentication from Azure to Dataverse.
- **The custom API with a C# plug-in wasn't built.** It's described from Learn.
- **Rollback wasn't tested** for any of the three.
- **The rule ignores capacity and has no set order.** "First resource with the skill" put all 142 tasks on 5 of the 20 resources, 28 or 29 each. The scripts take the first resource by created date. The function and the app take Dataverse's default order. They matched here because the resources were created in order, but nothing promises that.
- **Running an allocation twice doubles it.** Neither the function nor the app's buttons check whether a task already has an assignment. The timing runs cleared the table first.
- **The function's `Assigned` output is a running total.** It counts every assignment with the run tag, across locations, not the ones made for the location it was called with.
- **The canvas app isn't in the solution.** I created it from the canvas start page, outside the solution. Its screen is saved as YAML in the repo.
- **Building the function through the browser was fiddly.** The table picker only took keyboard selection, and the formula box re-indented pasted multi-line text, so I pasted it as one line.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- Add a version of the function that does every location in one call, and time it.
- Put the Azure Function behind a custom connector and call it from the app, so all three are timed from the same place.
- Force a failure half-way and check what each version leaves behind.
- Create the app inside the solution so it moves with the rest.

## Tools used

Power Apps canvas apps, Dataverse, Dataverse functions (preview), Azure Functions Core Tools 4.17.0 with the Node.js v4 model, the Dataverse Web API, Power Platform CLI (`pac`), Claude Code, and Playwright for driving the browser, counting requests and the screen captures.

## Planning something similar?

Time it before you move it. Put a label on the screen with `Now()` before and after, run it three times, and count the requests. The [blog post](/writing/same-logic-three-homes/) walks through how I'd decide where logic belongs. The scripts, the function formula, the app's screen and the unpacked solution are in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc06-where-logic-lives).
