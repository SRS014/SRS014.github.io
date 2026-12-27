# UC8 comparison: the same screen as a code app and as a ParseJSON page

Both versions were built on 26 Dec 2026 in the Northlift Trial environment from the same [sample response](../sample-quote-response.json). Both show the same two views and the same totals (CFG-A 39,152, CFG-B 60,100). The code app was published and wrote to Dataverse. The ParseJSON version was built in Power Apps Studio as a canvas screen and run in Preview, not saved or embedded in a model-driven app (see "What I built for the custom page").

| | Code app (React + TypeScript) | Custom page with `ParseJSON` |
| --- | --- | --- |
| **Parsing four levels** | Type guards in `pricing.ts`. A bad value fails with its exact path, for example `configurations[1].components[1].pricing.rules[0].fixed: expected a number` (unit test) | `Table()`, `Text()`, `Value()`, `Boolean()` at every level, inside nested `ForAll ... As` blocks. One formula, 15 lines |
| **Unknown or missing values** | Rejected with a clear error (unit tests for an unknown rule kind and an unknown configuration type) | `Value()` of a missing field gives blank, and `Switch` falls through to 0 or "?". A wrong field name shows nothing rather than failing |
| **Different processing per response type** | A discriminated union: TypeScript won't compile code that reads `engineeringNotes` on a standard configuration | Works because `Table()` of a missing `engineeringNotes` gave an empty table here. Nothing in the language enforces which type has which fields |
| **Testing** | 9 unit tests with Vitest, run in under a second, no Power Apps needed | No unit tests for formulas. Checked by eye in Preview |
| **What testing caught** | The tests pinned the totals before the app was published | A real display bug: `Text(x, "$#,##0;-$#,##0")` showed "$0;-$2,400" for a +2,400 charge. Found by looking at the screen, not by a test. Fixed with an explicit sign |
| **Merge and review** | Ordinary TypeScript diffs, file by file | The whole data shape lives in one named formula. Two people changing it means a conflict in one long line of YAML |
| **The JSON itself** | Imported as a file | Pasted as a string literal with every `"` doubled. In real use it would come from a connector or flow |
| **Writing the choice to Dataverse** | Generated service from `pa app add data-source`. Ran: row created | Would use `Patch`. Not built in this test |
| **ALM** | In the solution (component type 300 after I added it; `pa app push` put it in the default publisher's solution first). Learn: code apps don't support Power Platform Git integration | Each custom page is its own solution component. Learn documents Git integration for canvas apps; I didn't find custom pages named either way |
| **Hosting and sign-in** | Hosted by Power Apps; Entra sign-in and connectors handled by the platform. It runs as its own app: inside a model-driven app it has to be embedded through an iframe, and an admin has to add the host to the app's `frame-ancestors` Content Security Policy ([Learn](https://learn.microsoft.com/power-apps/developer/code-apps/how-to/embed-iframe)). Record context would have to be passed in, for example in the URL (my assumption, not checked) | Inside the model-driven app, no extra hosting |
| **Licence for users** | Power Apps Premium (or pay-as-you-go, App Pass, auto-claim) per Learn | Premium use rights: Learn's [licensing FAQ](https://learn.microsoft.com/power-platform/admin/powerapps-licensing-faq) says model-driven apps are premium by default. So for people who already use the model-driven app, a code app adds no licence |
| **Skills** | TypeScript, React, npm, a CLI | Power Fx |
| **Time to first screen** | Longer: template, CLI, sign-in, data source, build, push | Shorter: one formula and a few controls |

## What I built for the custom page

A canvas screen in Power Apps Studio, created through the Canvas Authoring coauthoring tools, then run in Preview. Custom pages are authored in the same Studio with the same Power Fx, but they're created from the model-driven app designer. I didn't create a model-driven app or embed the page, and the screen wasn't saved to the environment. The formulas and controls are in [../custom-page/](../custom-page/).

## Not compared here

- The **React web resource** option, Learn's choice inside an existing model-driven app. Not built: it needs a model-driven app and a bundling setup, and the code app already shows the TypeScript side.
- Performance. Both render a handful of rows; there's nothing to measure at this size.
