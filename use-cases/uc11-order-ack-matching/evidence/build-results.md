# UC11 build results

Built 26 Dec 2026 (Asia/Dhaka) in the Northlift Trial environment.

| # | Step | Result |
| --- | --- | --- |
| 1 | Four tables; load the POs | **Pass.** [../build/provision.mjs](../build/provision.mjs) created the `SRSOrderAck` solution with `srs_purchaseorder`, `srs_poline`, `srs_acknowledgment` and `srs_matchoutcome`, and loaded 5 POs with 7 lines. Read back and compared with the JSON: no differences ([provision.json](provision.json)). |
| 2 | Extraction for each sample | **Pass, as prompt builder tests.** A custom prompt ([../build/extraction-prompt.txt](../build/extraction-prompt.txt)) on the default model, GPT-6 Luna (Basic tier), returned JSON for all 5 samples, and all 5 were fully correct against [../samples/expected-extractions.json](../samples/expected-extractions.json), including the messy email ([extraction-prompt-outputs.json](extraction-prompt-outputs.json), [screenshot](../../../public/projects/order-ack-matching/prompt-messy-ack.png)). Learn says prompt builder tests are free. The panel showed a projected 0.2 Copilot Credits per test. The prompt wasn't saved. **Baseline:** a rules-only parser ([../build/rules-parser.mjs](../build/rules-parser.mjs)) got 3 of 5 right; it missed the prose layout (ack-02) and the messy email (ack-05) ([extraction-rules-parser.json](extraction-rules-parser.json)). |
| 3 | Matching with the rules; write outcome; exceptions to Teams | **Rules and outcomes: pass. Flow and Teams: not run.** The rules ([../build/match.mjs](../build/match.mjs)) have 5 unit tests, all pass. [../build/run-matching.mjs](../build/run-matching.mjs) applied them to the prompt outputs and wrote 5 acknowledgment rows and 5 outcome rows: **3 matches, 2 exceptions**, as expected (price +4.5% on ack-03, delivery 9 days late on ack-04) ([matching-run.json](matching-run.json)). The cloud flow wasn't built (below); its design is in [flow-design.md](flow-design.md). |
| 4 | Rerun extraction with a Claude model | **Not run: not available.** The prompt builder's model picker shows an "Anthropic models" section with no models listed ([screenshot](../../../public/projects/order-ack-matching/prompt-model-picker.png)). Turning Anthropic models on is a tenant admin decision in the Power Platform and Microsoft 365 admin centers, so I didn't change it. |
| 5 | Foundry with Claude | **Not run: paid.** Design note: [foundry-design.md](foundry-design.md). |
| 6 | Export | **Pass.** `SRSOrderAck` (4 tables) exported and unpacked to [../solution/](../solution/). |

## Why the flow wasn't built

The Power Automate tools I use to create flows need the Azure CLI, which wasn't installed. I tried installing it once with winget. After more than 15 minutes it still hadn't finished, and the Windows installer looked to be waiting, most likely for an elevation prompt that can't be answered in this unattended run, so I skipped the flow. The install finished later (checked during the PR review), but the flow tools still failed with a token error: the CLI needs someone to sign in with `az login`. So this is "not run: needs sign-in". A flow would also need a signed-in Dataverse connection, and its "Run a prompt" step consumes AI Builder credits first, then Copilot Credits, when it runs. The environment has no Copilot Credits. I didn't check its AI Builder credits; Learn says AI Builder trials ended in November 2025 and new licences stop getting seeded AI Builder credits from 1 November 2026 ([Overview of licensing](https://learn.microsoft.com/ai-builder/administer-licensing)). So the same rules ran as a Node script that writes the same rows the flow would write.

## Comparison: what the rules do with each extractor

| Sample | Prompt extraction, then rules | Rules-only parser, then rules |
| --- | --- | --- |
| ack-01-clean | Match | Match |
| ack-02-clean | Match | Exception (parser found no lines) |
| ack-03-price | Exception: +4.5% | Exception: +4.5% |
| ack-04-date | Exception: 9 days late | Exception: 9 days late |
| ack-05-messy | Match | Exception (parser found no lines or date) |

The rules-only parser fails safe: when it can't read a document, the result is an exception for a person, never a wrong match.

## Notes

- **First provisioning run failed** after creating the tables and lookups, on a metadata query that used the wrong URL form for a relationship. Fixed (a `$filter` on `ManyToOneRelationships`) and ran again: [provision.log](provision.log), [provision-run2.log](provision-run2.log).
- **The prompt lists the catalog of item names,** so the model can map "push buttons for landings" to "Landing push button". The matching compares names exactly, so this mapping matters.
- **I wrote the rules-only parser after seeing the samples,** so 3 of 5 is its best case.
- The prompt builder tests and the matching run used only the five fictional samples in this folder.
