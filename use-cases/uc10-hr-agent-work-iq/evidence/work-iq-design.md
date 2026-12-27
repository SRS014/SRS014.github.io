# UC10 Work IQ design (paper only)

Written 26 Dec 2026. Nothing here was built or run: Work IQ is billed by usage and I don't spend money on these builds. Every product fact below was checked on Microsoft Learn that day.

## The question Work IQ would answer

Two of the ten test questions need something only Microsoft 365 holds:

- Q9: "What did my manager say about my training request last week?" (Outlook mail, Teams)
- Q10: "When is my next one-to-one with my manager and what did we agree last time?" (Calendar, Teams meetings)

The other eight don't. Policies are the same for everyone, and cases and balances are rows in Dataverse.

## What Work IQ is, from Learn

- **An intelligence layer** over Microsoft 365 signals (files, email, meetings, chats) and business apps. Learn describes three layers: Data, Memory and Inference. ([Work IQ in Copilot Studio](https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/add-work-iq))
- **In Copilot Studio it runs only on the Microsoft Copilot harness,** and Copilot Studio adds it by default to every new agent on that harness. The separate Mail, Teams, SharePoint and similar tools still in the catalog are a "legacy experience" on the standard harness, and Learn says not to pick them in place of Work IQ.
- **Workloads:** Teams, OneDrive, SharePoint, People, Calendar and Outlook mail are selected by default. Business Apps is not. You can only pick whole workloads, not single sites or mailboxes.
- **Write operations are on by default,** limited by the organization's permissions and policies. I didn't find a setting to make it read-only.
- **Every request runs as the signed-in user** (delegated Entra ID auth). App-only access isn't supported. ([Work IQ API overview](https://learn.microsoft.com/microsoft-365/copilot/extensibility/work-iq/api-overview))
- **No retrieval-only mode.** Learn says Work IQ MCP "doesn't currently provide a retrieval-only parameter that bypasses response generation", and to use the source API when you need deterministic retrieval. ([Business Applications in Work IQ](https://learn.microsoft.com/power-apps/maker/data-platform/business-applications-work-iq)) That's the reason leave balances stay on the Dataverse MCP server.

**Preview or GA? Learn disagrees with itself.** The Copilot Studio page title says "(preview)" and carries the prerelease banner, but its first line says "Work IQ is generally available in Microsoft Copilot Studio". It adds that individual workloads can be in preview. On the Business Applications page, only Dynamics 365 ERP and Copilot Cowork are marked preview. I describe Work IQ as generally available, with some workloads in preview, and flag the conflicting label.

## Admin steps it would need

1. Enable the tenant for Work IQ (Microsoft 365 admin center). Admins manage the Work IQ MCP server there.
2. For Dataverse data through Work IQ: a Power Platform admin turns on the Work IQ setting for the environment (it replaced "Dataverse intelligence (preview)").
3. A Copilot Credits plan or pay-as-you-go billing for the environment. The trial environment has 0 credits.

## Cost, from Learn

- **Billed in Copilot Credits by usage.** "A separate spending policy isn't required for Work IQ."
- **On the Microsoft Copilot harness, building costs credits too:** previewing, testing and creating evaluations all consume credits. On the standard harness, billing starts after publishing. ([Overview of usage-based billing](https://learn.microsoft.com/microsoft-copilot-studio/agents-experience/billing-credit-overview))
- **Microsoft 365 Copilot licences don't remove the charge for custom agents.** Learn: for licensed users, Work IQ is available in Microsoft 365 Copilot experiences and agents, but "subject to usage-based billing for custom and third-party agents". ([Work IQ overview](https://learn.microsoft.com/microsoft-365/copilot/extensibility/work-iq/))
- **No per-question rate.** For the Microsoft Copilot harness, Learn shows only light, medium and heavy ranges in a diagram, by task complexity.

## Estimator output (standard-harness agent only)

I ran Microsoft's [Copilot Credit Estimator](https://microsoft.github.io/copilot-studio-estimator/) on 26 Dec 2026 for the eight non-Work IQ questions. The inputs are my assumptions:

| Input | Value |
| --- | --- |
| Agent type | Custom employee-facing agent |
| Users with Microsoft 365 Copilot licences | No |
| Users | 400 |
| Interactions per user per month | 3 |
| Responses from knowledge | 40% |
| Of those, tenant graph grounding | 0% |
| MCP tools configured / invoked per interaction | 1 / 0.5 |

**Estimator output:** 2,760 Copilot Credits a month (960 from knowledge, 1,800 from agent tools). Screenshot: [estimator-output.jpg](estimator-output.jpg). The screenshot shows the total and the credit price, but the agent card is collapsed, so the inputs above aren't visible in it; they're as I entered them. The estimator shows "1 Copilot credit = $.01", so by my arithmetic that's about $27.60 a month. Microsoft says the estimator isn't a quote, and suggests a 10 to 20% buffer.

**Work IQ couldn't be estimated.** The estimator has no Microsoft Copilot harness option; its Microsoft 365 category says "Coming soon". So the cost of Q9 and Q10 is unknown until measured.

## The design for Q9 and Q10

Two ways to add "my context", depending on licences:

| | Employees have Microsoft 365 Copilot (Premium) | They don't |
| --- | --- | --- |
| Where Q9 and Q10 go | Microsoft Copilot itself. Work IQ is included in Microsoft 365 Copilot experiences, so no custom agent is needed | A second agent on the Microsoft Copilot harness, with Work IQ |
| Workloads | Whatever the tenant allows | Outlook mail, Calendar and Teams only. Clear SharePoint, OneDrive, People and Business Apps |
| What the HR agent does | Answers policy, case and balance questions. Tells people to ask Copilot for anything in their mail or meetings | Same, or hands those two question types to the second agent |
| Cost | Included for those users in Microsoft 365 Copilot experiences | Usage-based Copilot Credits from the first test |

In both cases the HR agent itself stays on the standard harness without Work IQ: predictable sources, testable answers, and balances read straight from Dataverse.

## What I saw on screen

The Work IQ tool appears in the **Add a tool** dialog of the UC9 agent, which is on the Microsoft Copilot harness ([screenshot](../../../public/projects/hr-agent-work-iq-dataverse/work-iq-tool.png)). It isn't one of that agent's tools: the agent has only the Dataverse MCP server, and I don't know whether Work IQ was there when it was created. I didn't add it: any test chat would consume credits, and the environment has none.
