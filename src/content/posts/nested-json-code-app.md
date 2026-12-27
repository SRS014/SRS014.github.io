---
title: "Code app, React web resource or custom page? A home for a screen that won't fit a form"
description: "I built one nested-JSON quote screen twice, as a React code app and in Power Fx. Same totals. One had nine tests; the other had a bug I found by eye."
pubDate: 2026-12-26
category: "Power Apps"
tags: ["Power Apps", "Code apps", "Power Fx", "TypeScript", "Architecture"]
coverImage: "/projects/code-app-vs-custom-page/architecture.svg"
coverAlt: "Diagram: one nested quote response and three possible hosts: a code app, a ParseJSON page and a React web resource."
featured: false
draft: false
---

Power Fx is great until the JSON is four levels deep.

I knew that as a sentence. Microsoft's [modernize legacy applications](https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-legacy-applications) reference architecture says it too: a team tried custom pages and found that "parsing deeply nested JSON in Power Fx becomes hard to maintain". I wanted to feel it, so I built the same screen twice.

## The screen

Liftgear Quotes is a made-up lift company. Its pricing API returns a quote with configurations, each configuration has components, and each component has pricing rules. Four levels. There are two kinds of configuration too: standard ones, and custom ones with engineering notes that can block a choice.

The rep needs two views, a component tree and a price summary, and a button to choose one configuration. That's it. Small screen, awkward data.

## Build one: a code app

Code apps let you write a React app and run it inside Power Apps, with Power Apps handling sign-in and connectors. The tooling has moved from `pac code` to a new npm Power Apps CLI, so I followed Learn's current steps: sign in, `pa app init`, add the Dataverse table as a data source, build, `pa app push`.

The interesting part wasn't the CLI. It was where the pricing went. The parsing and the price rules are plain TypeScript functions, so I could test them with nothing else running. Nine tests: the CFG-A total is 39,152, the CFG-B total is 60,100, a percentage rule applies to base times quantity, a fixed engineering charge is added once, and a bad value fails with its exact path in the JSON.

Then I published the app, chose CFG-A, and checked the row in Dataverse through the Web API. It was there.

## Build two: the same screen in Power Fx

The Power Fx version took less time to get on screen. One named formula parses the JSON with `ParseJSON`, walks every level with `ForAll` and `Table`, and converts every field by hand with `Text()` and `Value()`. A few galleries and a tab list show it. Same totals as the code app.

Three things bothered me.

First, nothing complains. `Value()` of a field that isn't there gives blank. Misspell a field name and the column is just empty.

Second, nothing tells you which configuration type has which fields. It worked because asking for engineering notes on a standard configuration happened to give an empty table.

Third, there's no unit test. So when I wrote `Text(x, "$#,##0;-$#,##0")` to format adjustments, the way you would in Excel, I only found out it was wrong by looking. The screen said "$0;-$2,400" where it should have said "+$2,400". I fixed it with an explicit sign. But I found it because I happened to be looking at that row.

## The decision

I'd put the screen in a **React web resource** inside the model-driven app, as Microsoft's team did. It keeps the TypeScript and the tests, it reuses the Dataverse session, and it ships in the solution with no extra hosting.

A **code app** is the right home when the screen is its own app for one team. It's a separate app, so putting it inside a model-driven app means an iframe, and an admin has to allow the host in the app's Content Security Policy. Learn also says code apps don't support Power Platform Git integration, and every user needs Power Apps Premium or another option Learn lists. That's no extra cost for people who already use the model-driven app, because Learn says model-driven apps are premium by default too.

A **custom page** is right when the JSON is flat and the team writes Power Fx. That condition is what would change my answer.

One honest gap: I built the code app and a Power Fx canvas screen, not the web resource I'm recommending, and the Power Fx version wasn't embedded as a real custom page. The [case study](/case-studies/code-app-vs-custom-page/) lists what ran and what didn't.

## The takeaway

Count the levels and the response types in the JSON before you choose. If you can't test the parsing, someone will find the bug by looking at a customer's quote.
