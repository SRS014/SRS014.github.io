# UC9 · How an agent should reach business data: Dataverse MCP, knowledge or a connector?

**Company:** Corvane Facilities (fictional, UC3 data and UC5 roles). **Scenario:** reuses [Learn's service order process](https://learn.microsoft.com/power-platform/architecture/reference-architectures/service-order-process). The chat requirement is my extension, not Learn's: coordinators want to ask "which SLAs expire this month for my orders?" and "create a termination request for SO-0001" in chat.

**Question:** should the agent reach Dataverse through the Dataverse MCP server, Dataverse as a knowledge source, or a specific connector action, and what does each mean for security and cost?

## Decision note (draft)

- **Recommendation:** the Dataverse MCP server as a tool in a Copilot Studio agent. The agent must act (create a termination request) under the user's own Dataverse permissions, and Copilot Studio's MCP client is allowed by default.
- **Rejected:** Dataverse as knowledge only (read-only; can't create the request). A Claude client outside Copilot Studio over the same MCP server (an admin must allow the client first, and its use is billed in Copilot Credits).
- **What would change it:** read-only needs over a few tables. Then knowledge is simpler, with fewer tools to misuse.

## Design

| Ask | Type | Tool needed |
| --- | --- | --- |
| Which SLAs expire this month for my orders? | Read | List/query rows on `srs_sla` |
| What's the status of SO-0003? | Read | Read row |
| Create a termination request for SO-0001's first SLA, reason "replaced" | Act | Create row on `srs_terminationrequest` |

**Tools to keep:** read and query rows, create row. **Tools to turn off:** delete, update table schema, anything not on the list. The tool list is a security decision.

**Security test:** ask the same three questions as the UC5 test user in the Requesters group. Pass = they see only their own orders' SLAs, and the create succeeds only for an SLA they can see.

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | Agent (standard harness) with the Dataverse MCP server tool on the UC3 env; trim tools | 1.5 | Tool list screenshot |
| 2 | Run the 3 asks as me | 0.5 | Answers match sample data; row created |
| 3 | Same 3 asks with Dataverse knowledge only | 1 | Reads answered; create impossible (record exact reply) |
| 4 | Security test as the UC5 test user | 1 | Row security holds |
| 5 | Optional: Claude Code over the MCP server, only if billing is already set up | — | Otherwise "not run: paid" |

Record whether test-pane MCP calls use credits on a trial, if the UI shows it. Dataverse MCP preview tools live at `/api/mcp_preview`: say preview if any are used.

## Content

- **Title:** MCP, knowledge or a connector? How my agent should reach Dataverse
- **Hook:** The day my agent could create records, its tool list became a security decision.
- **Outline:** 1. Reading vs acting: the question that picks the pattern. 2. MCP vs knowledge on the same three questions. 3. Security and billing outside Copilot Studio.

## Sources

- https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-mcp
- https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-mcp-copilot-studio
- https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-mcp-faq
- https://learn.microsoft.com/microsoft-copilot-studio/agent-extend-action-mcp

## Results (26 Dec 2026)

| # | Result |
| --- | --- |
| 1 | **Pass on the second try**, but on the **Microsoft Copilot harness**, not the standard harness planned above (the new experience's default). Agent "Corvane Service Desk" with the Dataverse MCP server, end user authentication, 4 of 17 tools on. The first trim didn't survive a reload; the second did, and the export shows `allowedTools`. |
| 2 | **Not run.** "This agent can't respond because its environment is out of Copilot Credits." Tenant has 0 credits and no billing plan, and the Copilot harness needs credits even to preview. Learn says standard harness billing starts after publishing, but UC4 found the licence doesn't include standard harness agents in this tenant. |
| 3 | **Not run.** Same block; Dataverse knowledge also needs Dataverse search, which adds capacity cost. |
| 4 | **Agent test not run.** Stand-in **passed**: the same three asks as Web API calls impersonating the UC5 test user. Row security held. |
| 5 | **Not run: paid.** |

The asks used real order numbers (SO-1005, SO-1006): the sample data starts at SO-1004. Details in [evidence/build-results.md](evidence/build-results.md). The unpacked agent solution is in [solution/](solution/).

## Review fixes (PR #24)

- The test chat block is put down to the harness, not only to the missing credits. Learn's "can't ... preview and test agents" rule is for Copilot harness agents, and standard harness billing starts after publishing. Steps 2 and 3 are now "Not run", not "Not run: paid". A standard harness rebuild isn't possible here: UC4 found the licence doesn't include standard harness agents (corrected during the PR #25 review).
- The external client is billed in Copilot Credits, not "per tool call" (corrected above).
- The security stand-in tested only the refusal half of the pass rule. Noted in the case study and build results.
- The tool panel's 17 tools are listed as far as the screenshots show, and the difference from Learn's list is noted.
- The first export, without `allowedTools`, wasn't kept. Noted.
- `capture-log.json` no longer holds a local file path.
