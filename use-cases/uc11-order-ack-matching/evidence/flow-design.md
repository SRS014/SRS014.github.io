# UC11 matching flow: design

The flow wasn't built (see build-results.md). This is the design it would follow. The same rules ran as a script, [../build/run-matching.mjs](../build/run-matching.mjs), and wrote the outcome rows.

## Trigger

Dataverse: **When a row is added** to `srs_acknowledgment` (Learn's reference architecture uses the same Dataverse trigger to start processing).

## Steps

1. **Run a prompt** (AI Builder) with the acknowledgment's raw text as the input and [../build/extraction-prompt.txt](../build/extraction-prompt.txt) as the instructions, output as JSON. Save the JSON to `srs_extraction`.
2. **Find the purchase order:** list `srs_purchaseorder` rows where the PO number equals the extracted `poNumber`. None found: outcome Exception, reason "No purchase order found".
3. **List the PO lines** for that order.
4. **Apply the rules** from [../rules.json](../rules.json), line by line:
   - Quantity must match exactly.
   - Unit price within ±2% of the PO price.
   - Confirmed delivery no more than 5 days after the requested date.
   - Every PO line must appear in the acknowledgment, and the line counts must match.
5. **Write `srs_matchoutcome`:** Match or Exception, with every reason, and the rules version.
6. **Exception only:** post an adaptive card to the procurement specialist in Teams, with the PO, the acknowledgment and the differences.

## Why the rules aren't in the prompt

The model reads the document. It never decides Match or Exception. The same extraction always gives the same outcome, and the reasons say exactly which rule failed. That's also what makes the rules testable: [../build/match.test.mjs](../build/match.test.mjs) checks the boundaries (2% allowed, 2.1% not; 5 days late allowed, 6 not).

## Idempotency

Learn recommends using the PO number and acknowledgment identifier to skip duplicates. The script does this by acknowledgment name. A flow would check for an existing outcome row before writing.

## Cost, by Learn's rules

- **Testing a prompt in the prompt builder is free** (Learn: "all tests in AI Models page or in Prompt Builder are free").
- **Running a prompt in a cloud flow consumes AI Builder credits first, then Copilot Credits.** The environment has no Copilot Credits, and I didn't check its AI Builder credits, so a flow run might be blocked. AI Builder trials ended in November 2025, and new licences stop getting seeded AI Builder credits from 1 November 2026 ([Overview of licensing](https://learn.microsoft.com/ai-builder/administer-licensing)), so new builds should plan on Copilot Credits.
- The prompt builder showed a projected 0.2 Copilot Credits per test run for these samples.
