---
title: "One nested-JSON screen, built as a code app and as a Power Fx page"
summary: "A lift-quote screen with JSON four levels deep, built twice: a React code app with 9 unit tests that writes to Dataverse, and a ParseJSON canvas screen. Same totals; only one could be tested."
pubDate: 2026-12-26
kind: personal
company: "Liftgear Quotes (fictional, sample data only)"
role: "Design, decisions and review. Build automated with Claude Code"
tools: ["Power Apps code apps", "Power Apps CLI (npm)", "React", "TypeScript", "Vitest", "Power Fx", "Dataverse", "Power Platform CLI", "Claude Code", "Playwright"]
outcomes:
  - { value: "9 of 9", label: "unit tests passed on the code app's parsing and pricing, run without Power Apps" }
  - { value: "1 row", label: "written to Dataverse by the published code app and read back through the Web API" }
  - { value: "1 bug", label: "in the Power Fx version, a number format, found by looking at the screen because there's no way to unit test it" }
video:
  src: "/projects/code-app-vs-custom-page/code-app-demo.mp4"
  poster: "/projects/code-app-vs-custom-page/code-app-demo-poster.jpg"
  captions: "/projects/code-app-vs-custom-page/code-app-demo.vtt"
  title: "Real captures of the published code app: the component tree, the price summary, a custom configuration that can't be chosen, and the saved choice. No sound. Sped up 2.5 times."
  note: "The Power Fx version appears as screenshots below, not in the video."
coverImage: "/projects/code-app-vs-custom-page/architecture.svg"
coverAlt: "Diagram: one nested quote response and three possible hosts. A code app, built and tested, writes to Dataverse. A ParseJSON page, built in Preview. A React web resource, designed only."
draft: false
---

## The problem

Liftgear Quotes, a made-up lift company, gets quotes from a pricing API. One response holds a quote, its configurations, each configuration's components, and each component's pricing rules. That's four levels. There are also two kinds of configuration. A standard one has a fixed price. A custom one carries engineering notes, and some notes block it from being chosen until an engineer signs off.

A sales rep needs to compare the configurations, see where each total comes from, and pick one. The model-driven form can't show this. So the question is where the screen should live.

Microsoft's [modernize legacy applications](https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-legacy-applications) reference architecture describes a team in the same spot. They tried custom pages first and wrote that "parsing deeply nested JSON in Power Fx becomes hard to maintain". They moved to a React web resource. I wanted to see that problem for myself, so I built the same screen twice.

## Who it's for

| Who | What they need |
| --- | --- |
| Sales rep | Compare configurations, see each price line, choose one in a click |
| Engineer | Custom configurations with an open blocking note can't be chosen by mistake |
| The app team | Pricing logic they can test and review before it reaches a customer |

## What was built

- **A sample API response,** fictional and four levels deep, with one standard configuration (CFG-A) and one custom configuration (CFG-B).
- **A code app** in React and TypeScript, from Microsoft's Vite template, published to the environment with the npm Power Apps CLI. It has two views: a component tree and a price summary. **Choose** writes the quote id, configuration code and total to a Dataverse table, `srs_quoteselection`.
- **The parsing and pricing as plain TypeScript functions,** with 9 unit tests. A bad value fails with its exact path, for example `configurations[1].components[1].pricing.rules[0].fixed: expected a number`.
- **The same screen in Power Fx,** using `ParseJSON` and nested `ForAll` and `Table` in one named formula. I built it in Power Apps Studio as a canvas screen and ran it in Preview.
- **A comparison** of the two builds, row by row, in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc08-code-app-screen/evidence/comparison.md).

![The published code app showing quote Q-24017. CFG-A is selected, and its price summary lists three parts with subtotals, adjustments and a total of $39,152. Below it, a saved choice from Dataverse.](/projects/code-app-vs-custom-page/code-app-summary.png)

## Architecture

![One nested quote response and three possible hosts. The code app parses and prices in tested functions and writes the choice to Dataverse. The ParseJSON page does the same parsing in Power Fx. The React web resource, Microsoft's choice, is designed only.](/projects/code-app-vs-custom-page/architecture.svg)

## How it works

1. The app reads the quote response. Here it's a file bundled with the app; in real use it would come from the pricing API through a connector.
2. `parseQuote` checks every level against TypeScript types. A standard and a custom configuration are different types, so code that reads engineering notes from a standard configuration won't compile.
3. `priceConfiguration` works out each line. A percentage rule applies to the base price times the quantity. A fixed engineering charge is added once per line. CFG-A comes to $39,152 and CFG-B to $60,100.
4. If a custom configuration has a blocking note, the Choose button is disabled and the note says why.
5. Choosing a configuration calls the service that `pa app add data-source` generated for the table. The row is written as the signed-in user, and the app lists the saved choices below.

The Power Fx version does steps 1 to 4 with `ParseJSON`, `Table()`, `Text()` and `Value()` at every level. It doesn't save anything.

![The Power Fx version in Studio Preview with CFG-B selected. The glass car line shows "adjustments $0;-$2,400" where it should show "+$2,400".](/projects/code-app-vs-custom-page/custom-page-format-bug.png)

## Key decisions

**Where should a screen with four levels of JSON live?**

| | React web resource in the model-driven app | Code app | Custom page with ParseJSON |
| --- | --- | --- | --- |
| Parsing and types | TypeScript, with types at every level | Same | `Table()`, `Text()`, `Value()` by hand. A wrong field name gives blank, not an error |
| Testing | Unit tests in any JavaScript test runner | Same. 9 ran here in under a second | None for formulas. Checked by eye |
| Hosting | Inside the app; reuses the Dataverse session; ships in the solution | Hosted by Power Apps as its own app. Inside a model-driven app it needs an iframe, and an admin has to add the host to the app's Content Security Policy ([Learn](https://learn.microsoft.com/power-apps/developer/code-apps/how-to/embed-iframe)) | Inside the model-driven app |
| ALM | Solution component | Solution component. Learn says code apps don't support Power Platform Git integration | Solution component |
| Users' licence | Premium use rights, as for any model-driven app ([Learn](https://learn.microsoft.com/power-platform/admin/powerapps-licensing-faq)) | Power Apps Premium or another option Learn lists | Premium use rights, as for any model-driven app |
| Skills | TypeScript, React, a bundler | TypeScript, React, the npm Power Apps CLI | Power Fx |
| Built here? | No | Yes, published and tested | Yes, as a canvas screen in Preview |

**Recommendation:** inside an existing model-driven app, a React web resource, as Microsoft's team chose. It keeps the TypeScript and the tests, with no extra hosting and no iframe. For a standalone app used by one team, a code app.

**What would change it:** the JSON. If the response were flat, one level with no response types, a custom page would be enough, and the team wouldn't need TypeScript at all.

## Test results

Northlift Trial environment, 26 December 2026. Details and raw output are in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc08-code-app-screen).

| # | Step | Result |
| --- | --- | --- |
| 1 | Turn on code apps; save the sample response | **Pass.** Switched on in the Power Platform admin center, still on after a reload |
| 2 | Code app with two views, writing the choice to Dataverse | **Pass.** 9 of 9 unit tests. Published with `pa app push`. Choosing CFG-A showed "Saved CFG-A for Q-24017: $39,152", and a separate Web API read found the row |
| 3 | Power Fx version with ParseJSON, same views | **Pass, as a canvas screen in Studio Preview.** Same totals. Not saved, and not embedded in a model-driven app |
| 4 | Comparison | **Pass** |
| 5 | Export the solution | **Pass.** Table and code app |

![The code apps setting in the Power Platform admin center, switched on for the environment.](/projects/code-app-vs-custom-page/code-apps-setting.png)

**The bug the Power Fx version had.** I used `Text(x, "$#,##0;-$#,##0")` to show positive and negative adjustments. Excel-style section formats work in Excel. Here the screen showed "$0;-$2,400" for a +$2,400 charge. I only found it because I was looking at that line. I fixed it with an explicit sign: `If(x < 0, "-", "+") & Text(Abs(x), "$#,##0")`. In the code app, the same totals were pinned by unit tests before anything was published.

**Two things that went wrong in the build.** `pa app push` put the app in the environment's default solution, not mine, so I added it to the right solution with a Web API call. And I ran the push twice by mistake; the second run just published a new version.

## What it should be worth

Expected, not measured:

- **Fewer pricing mistakes reaching customers.** The pricing rules are the part most likely to change. In TypeScript, every change runs against the tests in under a second.
- **Reviewable changes.** A pricing change is a small diff in one function. In the Power Fx version, the whole data shape is one named formula, so two people changing it collide on the same lines.
- **Licences are a wash for the same users.** Every code app user needs Power Apps Premium or another option Learn lists. But Learn's [licensing FAQ](https://learn.microsoft.com/power-platform/admin/powerapps-licensing-faq) says model-driven apps are premium by default, so the people already using the model-driven app need premium use rights anyway. The licence only becomes a new cost if the code app goes to people who don't use the model-driven app.

## Limits

- **The Power Fx version wasn't a real custom page.** Custom pages use the same Studio and the same Power Fx, but they're created from a model-driven app. I built a canvas screen and ran it in Preview. It wasn't saved, embedded or tested with users.
- **The React web resource wasn't built.** It's the option I recommend inside a model-driven app, and it's designed only.
- **The JSON is a bundled sample,** not a live API call through a connector.
- **There are two CFG-A rows** in the table, because the video run chose CFG-A again.
- **Only I used the app.** End users would need Power Apps Premium or another licence option.
- **No performance comparison.** Both versions show a handful of rows, so there was nothing to measure.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- Build the React web resource in a model-driven app and run the same 9 tests against it, to check the recommendation and not only the code app.
- Load the response from a real source, with an error state for a slow or bad API: a connector for the code app, or a Dataverse custom API for the web resource. Microsoft's reference architecture calls the pricing API from a custom API plug-in, never from the browser.
- Try Test Studio on the Power Fx version, to see how far low-code testing can go. Learn documents it for canvas apps.
- Write the selection through the Power Fx version too, with `Patch`, so both builds do the full job.

## Tools used

Power Apps code apps and the npm Power Apps CLI, React, TypeScript and Vitest, Power Apps Studio with Power Fx, Dataverse and its Web API, Power Platform CLI (`pac`) for the export, Claude Code, and Playwright for the screen captures.

## Planning something similar?

Look at the JSON before you pick the tool. Count the levels and the response types. If it's flat, start with Power Fx. If it's nested and the rules change often, put the parsing where you can test it. The [blog post](/writing/nested-json-code-app/) has the story.
