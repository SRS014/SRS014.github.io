# UC11 Foundry with Claude: design note only

**Not run: paid.** Checked on Microsoft Learn on 26 Dec 2026.

## What it would take

- **A paid Azure subscription.** Learn: "To use Claude models in Microsoft Foundry, you must have a paid Azure subscription with a billing account in a country or region where Anthropic offers the models for purchase." Free trial, student, credit-only and CSP subscriptions aren't supported. ([Deploy and use Claude models in Microsoft Foundry](https://learn.microsoft.com/azure/foundry/foundry-models/how-to/use-foundry-models-claude))
- **An Azure Marketplace subscription** to the Claude offer. Usage is billed in Claude Consumption Units (CCU). ([Claude models in Microsoft Foundry](https://learn.microsoft.com/azure/foundry/foundry-models/concepts/claude-models))
- **Two hosting versions:** hosted on Anthropic's infrastructure, or hosted on Azure. Learn says the Azure-hosted versions are all generally available, and that lifecycle stage can differ between the two for the same model.
- **A Foundry project** in a region where the chosen Claude model can be deployed, and Contributor or Owner on the resource group.

## Where it would sit in this design

Only the extraction step. The matching stays in fixed rules whatever model reads the document.

```
Acknowledgment arrives -> Dataverse row -> extraction (Foundry agent, Claude) -> JSON -> matching rules -> outcome -> Teams for exceptions
```

The Foundry option makes sense when a code-first team already runs on Azure and wants to version, test and deploy the extraction prompt as code, or needs a model the Power Platform prompt builder doesn't offer.

## Why not here

- The prompt builder's default model (GPT-6 Luna, the Basic tier) extracted all 5 samples correctly in a free test. There's no accuracy gap for Claude to close on this data.
- It adds a paid Azure subscription, Marketplace billing and code skills for one step.
- In the prompt builder, "Anthropic models" appear as a section with no models listed. Learn lists Claude models for Copilot Studio as external models that an admin turns on in the Power Platform admin center and allows in the Microsoft 365 admin center. I didn't change those tenant settings.

## What would change it

A supplier format the Basic or Standard prompt models get wrong, on a larger test set. Then I'd compare Claude, first in Copilot Studio (if an admin enables it), and only then in Foundry.
