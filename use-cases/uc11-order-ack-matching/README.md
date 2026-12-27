# UC11 · Order acknowledgment matching: flow, multi-agent or Foundry with Claude?

**Company:** Corvane Procurement (fictional; reuse my public procurement PoC data if it fits). **Scenario:** [Microsoft Learn: order acknowledgment validation](https://learn.microsoft.com/power-platform/architecture/reference-architectures/order-acknowledgment-validation). Staff open each supplier acknowledgment, find the purchase order and compare quantities, prices and dates by hand; tolerance rules are applied unevenly.

**Question:** which steps need AI, and who should do the matching: a deterministic flow, a Copilot Studio multi-agent design, or a code-first agent in Foundry using Claude?

## Decision note (draft)

- **Recommendation:** hybrid. AI extracts fields from the acknowledgment, fixed rules do the matching, and a person handles exceptions. Matching against tolerances must be exact, repeatable and auditable; AI helps where formats vary.
- **Rejected:** an all-agent design (matching isn't repeatable when a model decides). Foundry with Claude for this client (needs a paid Azure subscription and code skills).
- **What would change it:** suppliers sending uniform EDI → no AI at all. A code-first team already on Azure → extraction in Foundry.

## Design

**Tolerance rules** ([rules.json](rules.json)): quantity must match exactly; unit price within ±2%; confirmed delivery date no more than 5 days after the requested date. Any breach → exception.

**Extraction output** (JSON schema in rules.json): PO number, supplier, lines (item, quantity, unit price), confirmed delivery date, confidence.

**Samples** ([samples/](samples/)): 5 acknowledgments as plain text, made up.

| File | Expected result |
| --- | --- |
| ack-01-clean.txt | Match |
| ack-02-clean.txt | Match |
| ack-03-price.txt | Exception: unit price +4.5% |
| ack-04-date.txt | Exception: delivery 9 days late |
| ack-05-messy.txt | Match, if extraction copes with the layout; this is the AI test |

Purchase orders to load: [samples/purchase-orders.json](samples/purchase-orders.json). Expected extractions for checking step 2: [samples/expected-extractions.json](samples/expected-extractions.json) (the expected results above were checked against them with the rules).

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | `srs_purchaseorder`, `srs_poline`, `srs_acknowledgment`, `srs_matchoutcome`; load the POs | 0.5 | Rows match the JSON |
| 2 | Extraction: a prompt (or agent) returning the JSON schema for each sample | 1.5 | 5 JSON outputs saved |
| 3 | Matching flow with the rules; writes outcome; sends exceptions to me in Teams | 1.5 | 3 matches, 2 exceptions, as expected |
| 4 | Rerun extraction with a Claude model in Copilot Studio, if the setting allows; compare on ack-05 | 0.5 | Both outputs saved, or "not available on trial" |
| 5 | Foundry + Claude: design note only (paid Azure subscription needed) | — | "not run: paid" |

## Content

- **Title:** Let AI read the document, let rules decide: order acknowledgment matching
- **Hook:** My multi-agent design got simpler when I took the decision away from the agent.
- **Outline:** 1. The manual check and why it doesn't scale. 2. AI extracts, rules match, a person handles exceptions. 3. Copilot Studio vs Foundry with Claude: when each fits.

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/order-acknowledgment-validation
- https://learn.microsoft.com/azure/foundry/agents/overview
- https://learn.microsoft.com/azure/foundry/foundry-models/how-to/use-foundry-models-claude
- https://learn.microsoft.com/microsoft-copilot-studio/authoring-select-agent-model

## Results (26 Dec 2026)

Full log: [evidence/build-results.md](evidence/build-results.md).

| # | Result |
| --- | --- |
| 1 | **Pass.** 4 tables; 5 POs and 7 lines match the JSON |
| 2 | **Pass, as free prompt builder tests.** GPT-6 Luna (Basic) extracted all 5 samples correctly, including ack-05. A rules-only parser got 3 of 5 |
| 3 | **Rules and outcomes: pass** (5 unit tests; 3 matches, 2 exceptions written to Dataverse by a script). **Flow and Teams: not run: needs sign-in** (flow tools need the Azure CLI signed in; prompt runs in a flow need credits, none seen). Design: [evidence/flow-design.md](evidence/flow-design.md) |
| 4 | **Not run: not available.** No Anthropic models listed in the prompt builder; enabling them is a tenant admin decision |
| 5 | **Not run: paid.** [evidence/foundry-design.md](evidence/foundry-design.md) |

## Review fixes (PR #28)

- Flow: the Azure CLI install finished after the build, but the flow tools need someone to run `az login`, so the flow is now "not run: needs sign-in".
- Credits: a prompt in a flow uses AI Builder credits first, then Copilot Credits. AI Builder credits weren't checked; added Learn's note that AI Builder trials ended and seeded credits stop for new licences from 1 Nov 2026.
- Added the Learn link for free prompt builder tests, and two limits: item names ignore case and punctuation, and duplicates are caught by sample name only.
- Checked: unit tests 5 of 5, prompt outputs score 5 of 5, rules-only parser 3 of 5, the +4.5% and 9-day figures, the Foundry billing row and the reference architecture summary against Learn.

**Learn check:** Microsoft's reference architecture uses a matching *agent* that applies the tolerance rules. This design keeps the agent for extraction and moves the decision into fixed rules.
