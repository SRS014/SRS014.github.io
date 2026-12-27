---
title: "Order acknowledgment matching: AI reads the document, rules decide"
summary: "Supplier acknowledgments matched against purchase orders. A prompt extracted all 5 samples correctly in free tests; fixed rules gave 3 matches and 2 exceptions. The flow and Teams step weren't built."
pubDate: 2026-12-26
kind: personal
company: "Corvane Procurement (fictional, sample data only)"
role: "Designer and reviewer (built and run with Claude Code)"
tools: ["AI Builder prompts", "Dataverse", "Dataverse Web API", "Node.js", "Power Platform CLI", "Claude Code", "Playwright"]
outcomes:
  - { value: "5 of 5", label: "acknowledgments extracted correctly by a prompt on the default model, in free prompt builder tests" }
  - { value: "3 of 5", label: "extracted correctly by a rules-only parser, which missed the prose and messy email layouts" }
  - { value: "3 + 2", label: "matches and exceptions from the fixed rules, as expected, written to Dataverse with reasons" }
video:
  src: "/projects/order-ack-matching/order-ack-demo.mp4"
  poster: "/projects/order-ack-matching/order-ack-demo-poster.jpg"
  captions: "/projects/order-ack-matching/order-ack-demo.vtt"
  title: "Real captures: the purchase orders in Dataverse, the prompts page, the stored acknowledgments, and the five match outcomes. No sound. Sped up three times."
  note: "The prompt builder test itself is in a screenshot below."
coverImage: "/projects/order-ack-matching/architecture.svg"
coverAlt: "Diagram: an acknowledgment goes to an AI extraction step, then to fixed matching rules, which log 3 matches and 2 exceptions. Exceptions would go to a person in Teams."
draft: false
---

## The problem

Corvane Procurement, a made-up buyer of lift parts, gets order acknowledgments from suppliers. Someone opens each one, finds the purchase order, and compares quantities, prices and dates by hand. Some suppliers send neat tables. Others send a sentence, or a chatty email. Tolerances get applied differently depending on who's checking.

Microsoft's [order acknowledgment matching](https://learn.microsoft.com/power-platform/architecture/reference-architectures/order-acknowledgment-validation) reference architecture solves this with a multi-agent design in Copilot Studio: an extraction agent and a matching agent that applies the tolerance rules. My question was narrower. Which steps actually need AI?

## Who it's for

| Who | What they need |
| --- | --- |
| Procurement specialist | Only the acknowledgments that need a decision, with the exact difference spelled out |
| Procurement lead | The same tolerance applied every time, by everyone |
| Finance and audit | A record of every outcome and the rule behind it |

## What was built

- **Four Dataverse tables** in their own solution: purchase orders, PO lines, acknowledgments (raw text and extracted JSON) and match outcomes (Match or Exception, with reasons).
- **Five purchase orders** with seven lines, and **five supplier acknowledgments** as text: two clean, one with a price change, one late, and one messy email. All invented.
- **An extraction prompt** that turns an acknowledgment into JSON: PO number, supplier, lines, confirmed delivery date and a confidence score.
- **A rules-only parser** written with regular expressions, as a baseline with no AI.
- **The matching rules** as plain code with 5 unit tests: quantity exact, unit price within ±2%, delivery no more than 5 days late, every PO line present.
- **A script that runs the rules** and writes the acknowledgment and outcome rows. It stands in for the cloud flow, which wasn't built.

![The prompt builder with the messy email as input. The model response is JSON with PO-50105, two lines (Landing push button, 36 at 22.50; Car operating panel, 2 at 640) and a delivery date of 2027-02-26.](/projects/order-ack-matching/prompt-messy-ack.png)

## Architecture

![An acknowledgment goes to an AI extraction step, then to fixed rules that compare it with the purchase order in Dataverse. The rules log 3 matches and 2 exceptions. Exceptions would go to a person in Teams. Foundry with Claude is a dashed alternative for extraction.](/projects/order-ack-matching/architecture.svg)

## How it works

1. An acknowledgment arrives and is saved to Dataverse with its raw text.
2. **AI reads it.** A prompt extracts the fields into a fixed JSON shape. The prompt includes the catalog of item names, so "push buttons for landings" becomes "Landing push button". It's told not to calculate or correct anything.
3. **Rules decide.** The code finds the purchase order and compares line by line. Any breach is an exception, with every reason listed: "T89 guide rail 5m: unit price 190.19, PO 182 (+4.5%, limit ±2%)".
4. The outcome is written to Dataverse: Match or Exception, the reasons, and the rules version.
5. In the full design, exceptions go to a procurement specialist in Teams. That step wasn't built.

The model never decides Match or Exception. The same extraction always gives the same outcome.

## Key decisions

**Who should do the matching?**

| | Deterministic flow (AI only for extraction) | Copilot Studio multi-agent, as in Microsoft's reference architecture | Code-first agent in Foundry with Claude |
| --- | --- | --- | --- |
| Who decides Match | Fixed rules | A matching agent applying the rules | The agent, or rules in code |
| Repeatable | Yes. Same input, same outcome | Depends on the model following the rules every time | Yes if the rules are code; no if the model decides |
| Testable | Unit tests on the boundaries (2% yes, 2.1% no) | Evaluation sets, run by run | Unit tests, if rules are code |
| Handles messy layouts | Yes, through the AI extraction step | Yes | Yes |
| Cost | Copilot Credits for each extraction (AI Builder credits first, while a tenant still has them) | Copilot Credits for each agent step | Paid Azure subscription, billed through Azure Marketplace |
| Built here? | Extraction tested; rules ran as a script | No | No: paid |

**Recommendation:** the hybrid. AI extracts, fixed rules match, a person handles exceptions. Matching against tolerances has to be exact, repeatable and auditable. AI earns its place only where formats vary.

**What would change it:** suppliers sending uniform EDI. Then there's nothing to extract, and the whole thing is a plain flow with no AI at all.

## Test results

Northlift Trial environment, 26 December 2026. Details and raw output are in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc11-order-ack-matching).

| # | Step | Result |
| --- | --- | --- |
| 1 | Tables; load the purchase orders | **Pass.** 5 orders and 7 lines, read back with no differences |
| 2 | Extraction for each sample | **Pass,** as prompt builder tests on the default model (GPT-6 Luna): 5 of 5 fully correct. The rules-only parser: 3 of 5 |
| 3 | Matching flow; outcomes; exceptions to Teams | **Rules: pass,** 5 of 5 unit tests, and 3 matches and 2 exceptions written to Dataverse. **Flow and Teams: not run** |
| 4 | Rerun extraction with a Claude model | **Not run.** No Anthropic models listed in the prompt builder |
| 5 | Foundry with Claude | **Not run: paid** |
| 6 | Export the solution | **Pass** |

![The Match outcome table in Power Apps with five rows: ack-01 Match, ack-02 Match, ack-03 Exception, ack-04 Exception, ack-05 Match.](/projects/order-ack-matching/match-outcomes.png)

**Why the extraction test cost nothing.** [Learn says](https://learn.microsoft.com/ai-builder/credit-management#free-actions) tests in the prompt builder are free. The panel showed a projected 0.2 Copilot Credits per test, which is what each run would cost in a flow paid in Copilot Credits. The prompt wasn't saved.

**The baseline told the real story.** My rules-only parser read the table, the "x 80 @ 6.75" line and the key-value layout. It missed the sentence ("120 m at 9.40 per m") and the chatty email, even though I wrote it after seeing the samples. Run through the same rules, those two became exceptions, not wrong matches. A parser that fails safe is still useful, but it would send good acknowledgments to a person.

**Why there's no flow.** The tools I use to create flows need the Azure CLI, which wasn't installed. I tried installing it once with winget, as my build rules allow; it hadn't finished after more than 15 minutes, so I moved on. It finished later, but the tools also need someone to sign in to it, which this unattended build can't do: not run, needs sign-in. A flow would also need a signed-in Dataverse connection, and running its prompt step uses AI Builder credits first, then Copilot Credits. The environment has no Copilot Credits. I didn't check its AI Builder credits; [Learn says](https://learn.microsoft.com/ai-builder/administer-licensing) AI Builder trials ended in November 2025 and new licences stop getting them from 1 November 2026, so I'd expect none. So the same rules ran as a script that writes the same rows.

**Claude.** The prompt builder's model picker shows an "Anthropic models" section with nothing in it. Turning those models on is a tenant admin decision, so I left it.

## What it should be worth

Expected, not measured. The volumes are my assumptions:

- **Time back for procurement.** Say the team gets 600 acknowledgments a month and checks each one in 4 minutes. If 3 in 5 match, as in this sample, that's 360 × 4 = 1,440 minutes, about 24 hours a month, no longer checked by hand.
- **The same tolerance every time,** with the reason written next to each exception.
- **Extraction cost.** At the projected 0.2 Copilot Credits per run, 600 acknowledgments would be 120 credits a month, by my arithmetic. A projection, not a measured bill.

## Limits

- **No cloud flow and no Teams step.** The rules ran as a Node script. The flow design is written down but not built.
- **Extraction ran as prompt builder tests,** one sample at a time, not in a flow. Five samples is a small test.
- **Item names are matched exactly,** apart from case and punctuation. The prompt maps supplier wording to the catalog. A supplier with a new name for a part would show up as an exception.
- **No write-back to an ERP.** Microsoft's architecture confirms the order in SAP. Here the outcome is only logged.
- **Duplicates are caught by sample name only.** The script skips an acknowledgment it has already written, and it doesn't refresh an old outcome if the rules change. Microsoft's architecture uses the PO number and the acknowledgment ID to skip duplicates; a real flow should do that.
- **No Claude comparison.** Anthropic models weren't available in the prompt builder, and Foundry needs a paid subscription.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- Build the cloud flow with the Dataverse trigger and the "Run a prompt" action, and the Teams adaptive card for exceptions.
- Test extraction on 50 or more real-looking acknowledgments, including scanned PDFs, and track where confidence drops.
- Add a "possible match" queue for line names that are close but not exact.
- Compare a Claude model on the hardest layouts once an admin enables it.

## Tools used

AI Builder prompts in Power Apps (prompt builder tests), Dataverse and its Web API, Node.js for the rules and their tests, Power Platform CLI (`pac`) for the export, Claude Code, and Playwright for the screen captures.

## Planning something similar?

Split the job into "read" and "decide" before you choose a tool. Give the reading to AI if your formats vary, and keep the deciding in rules you can test. The [blog post](/writing/ai-reads-rules-decide/) has the story.
