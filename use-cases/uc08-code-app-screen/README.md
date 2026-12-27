# UC8 · When the screen won't fit a form: code app, React web resource or custom page?

**Company:** Liftgear Quotes (fictional). **Scenario:** [Microsoft Learn: modernize legacy applications](https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-legacy-applications). An external API returns JSON three or four levels deep; each response type needs different processing; the team that tried custom pages found Power Fx parsing hard to manage and test.

**Question:** for a complex, code-heavy screen, which host is right: a code app, a React web resource in a model-driven app, or a low-code custom page?

## Decision note (draft)

- **Recommendation:** inside an existing model-driven app, a React web resource (Learn's choice): it reuses the session, ships in the solution and needs no hosting. For a standalone app used by one team, a code app.
- **Rejected:** an SPA hosted elsewhere and embedded by iframe (extra hosting, CORS and sign-in work). A custom page with `ParseJSON` (fine for flat JSON; painful and untestable at four levels).
- **What would change it:** no TypeScript skills in the team, or flat JSON. Then a custom page is enough.

## Design

[sample-quote-response.json](sample-quote-response.json): a fictional lift-quote API response, 4 levels deep (quote → configurations → components → pricing rules), with two response types (`standard` and `custom`) that render differently.

The code app (Vite React template, npm Power Apps CLI) shows two views: a component tree and a price summary. The user picks one configuration and it's written to a Dataverse table `srs_quoteselection` (quote id, configuration code, total).

The custom page version parses the same file with `ParseJSON` and nested `ForAll`/`Table` to show the same two views. Record where it gets painful: typing every level, no unit tests, merge conflicts on one formula.

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | Enable code apps in the trial env (I'm admin); save the sample JSON | 0.5 | Setting on |
| 2 | Code app: two views, write selection to `srs_quoteselection` | 2.5 | Row created; screenshots |
| 3 | Custom page with ParseJSON, same views | 1 | Screenshot; note pain points |
| 4 | Comparison: testing, ALM (code apps don't support Power Platform Git integration), hosting, skills | 0.5 | `evidence/comparison.md` |

End users need Power Apps Premium; my trial covers me. The code apps CLI moved from `pac code` to the npm Power Apps CLI, so check Learn for current commands before starting. Don't repeat my 20 April code apps post: link to it instead.

## Content

- **Title:** Code app, React web resource or custom page? A home for a screen that won't fit a form
- **Hook:** Power Fx is great until the JSON is four levels deep.
- **Outline:** 1. The nested-JSON problem in plain words. 2. The same screen built twice, compared. 3. A rule for when pro-code earns its place.

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-legacy-applications
- https://learn.microsoft.com/power-apps/developer/code-apps/overview
- https://learn.microsoft.com/power-apps/developer/code-apps/how-to/add-dataverse-action-function
- https://learn.microsoft.com/power-apps/developer/code-apps/how-to/alm

## Results (26 Dec 2026)

Full log: [evidence/build-results.md](evidence/build-results.md). Comparison: [evidence/comparison.md](evidence/comparison.md).

| # | Result |
| --- | --- |
| 1 | **Pass.** Code apps turned on in PPAC, still on after reload |
| 2 | **Pass.** Code app published with the npm Power Apps CLI; 9 of 9 unit tests; choosing CFG-A wrote a `srs_quoteselection` row (checked through the Web API) |
| 3 | **Pass as a canvas screen in Studio Preview**, not embedded as a custom page in a model-driven app. Same totals; a format bug found by eye and fixed |
| 4 | **Pass.** `evidence/comparison.md` |

## Review fixes (PR #26)

- Licensing: model-driven apps are premium by default (Learn), so a code app adds no licence for people who already use the model-driven app. Fixed in the case study, post and comparison.
- Hosting: embedding a code app needs an admin to add the host to its `frame-ancestors` CSP (Learn). "Record context passed in the URL" is marked as my assumption.
- `selection-check.json`'s solution list predates adding the app to `SRSQuoteScreen`. Noted.
- Video captions: cues 3 and 4 no longer overlap the cue before.
- Improvement list: the web resource would call the pricing API through a Dataverse custom API, as the reference architecture does.
- `capture-log.json` no longer holds a local path.
