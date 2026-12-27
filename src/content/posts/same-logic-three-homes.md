---
title: "Same logic, three homes: Power Fx function, custom API or Azure Function?"
description: "I moved one nested ForAll out of a canvas app, and the screen stopped waiting. One allocation rule timed in the app, in a Dataverse function and in an Azure Function."
pubDate: 2026-12-26
category: "Power Apps"
tags: ["Power Apps", "Dataverse", "Power Fx", "Azure Functions", "Performance", "Architecture"]
coverImage: "/projects/where-logic-lives/architecture.svg"
coverAlt: "Diagram: a canvas app runs the same allocation three ways, in the app, through a Dataverse function, or through an Azure Function."
featured: false
draft: false
---

I moved one `ForAll` out of a canvas app, and the screen stopped waiting.

## The button that made people wait

Picture a dispatcher's app. One button allocates the day's work. For every location, it goes through the tasks, finds someone with the right skill, and writes an assignment.

The formula looks innocent:

```powerfx
ForAll(Locations As L,
  ForAll(Filter('Work tasks', Location.Location = L.Location) As T,
    With({r: First(Filter(Resources, Skill = T.'Required skill'))},
      Patch(Assignments, Defaults(Assignments), {Resource: r, 'Work task': T, Hours: T.Hours}))))
```

Each `Filter` and each `Patch` inside that loop is a trip from the browser to Dataverse and back. Microsoft uses this exact kind of app as the example in its reference architecture on [optimizing canvas app performance](https://learn.microsoft.com/power-platform/architecture/reference-architectures/optimize-performance-canvas-apps).

I built a small version for a fictional company: 20 resources, 10 locations, 170 tasks. Then I ran the same rule in three places and timed each one three times.

## Three places the logic can live

**1. In the app.** Leave the nested `ForAll` where it is. Makers can read it, and nothing else needs to exist.

**2. Inside Dataverse, as a Power Fx function.** Dataverse functions (still in **preview**) let you write the loop in Power Fx and save it on the server. The app calls it like an action. When I saved mine, Dataverse also created a custom API behind it, so flows and code can call it too.

**3. In Azure, as an Azure Function.** Write the loop in JavaScript or C#, host it, and put a custom connector in front of it. It's fast and flexible, but the makers can't maintain it, and it runs outside Dataverse.

There's a fourth option worth knowing about: a **custom API with a C# plug-in**. It runs inside Dataverse like the function and it's generally available, but someone has to write and own .NET code. Learn says a Dataverse operation and its plug-ins must finish within two minutes or the whole thing is rolled back.

## What happened when I timed them

Every run assigned the same 142 tasks, and a script checked each one. For the runs started from code, the script also saved who got each task, and those picks were identical.

| Where the logic ran | Median of 3 runs | Requests |
| --- | --- | --- |
| Nested `ForAll` in the real canvas app | 51.1 s | 142 |
| Canvas app calling the Dataverse function, once per location | 12.6 s | 10 |
| Azure Function on my laptop, called from a script | 5.4 s | 4 |

These are trial timings from one machine in Dhaka talking to a US trial environment. The useful part is the comparison, not the exact seconds.

Three things surprised me.

**The app was smarter than I expected.** I also replayed the loop from code, one request per lookup and per write: 323 requests and about 110 seconds. The real app sent only 142 requests, because the player cached the repeated lookups and batched its writes. Canvas apps do some optimizing for you. The loop still hurts.

**The Azure Function's own work took 0 to 2 milliseconds.** Almost all of its 5.4 seconds was reading two tables and writing 142 rows. And it ran on my laptop, with no network hop to Azure, no cold start and no authentication to Dataverse. A hosted version would pay for all three.

**The function only needed 10 calls because I wrote it per location.** A version that does every location in one call would probably be quicker still. I haven't built that yet.

## A decision table for where logic belongs

This is how I'd decide now:

| If the logic... | Put it in |
| --- | --- |
| Touches a few rows and the user is waiting for the result | The canvas app is fine |
| Loops over many rows, fits Power Fx, and makers will maintain it | A Dataverse function (preview) |
| Must be generally available today, or needs .NET libraries, telemetry or calls to other systems | A custom API with a C# plug-in |
| Runs longer than two minutes, needs to scale on its own, or lives outside Dataverse entirely | An Azure Function behind a connector |

For this app, I'd move the loop into a Dataverse function. It's the same Power Fx the makers already write, it cut the wait by about four times (my arithmetic: 51.1 ÷ 12.6), and there's nothing new to host.

The catch is the word "preview". Microsoft says preview features aren't meant for production use. If this app had to go live before functions are generally available, I'd use a custom API with a C# plug-in and accept that a developer owns it.

## The takeaway

Don't argue about where logic belongs in the abstract. Put a label on the screen, record `Now()` before and after, run it three times, and count the requests. In my case, the numbers made the decision easy. The hard part was choosing between a preview feature the makers can own and a GA one they can't.

The full build, with every run and its limits, is in the [case study](/case-studies/where-logic-lives/).
