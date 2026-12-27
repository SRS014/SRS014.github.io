# UC12 · Never lose an integration message: the Transactional Outbox with Dataverse

**Company:** Corvane Facilities (fictional). **Scenario:** [Microsoft Learn: Transactional Outbox pattern](https://learn.microsoft.com/power-platform/architecture/reference-architectures/transactional-outbox-pattern). When Dataverse data changes, another system must hear about it; if the send fails after the save, the target silently falls out of sync.

**Question:** how do I make sure a change reaches another system reliably (at least once, with idempotent consumers), and when is that worth the extra parts?

## Decision note (draft)

- **Recommendation:** an outbox table written by a synchronous plug-in in the same transaction, delivery to Azure Service Bus, and an idempotent consumer. The outbox row commits or rolls back with the business change, so nothing is lost between save and send.
- **Rejected:** a "When a row is added or modified" flow calling the target directly (no shared transaction; a failed call is a lost message). Logic Apps reading the outbox (works; another runtime to run).
- **What would change it:** low volume where losing an occasional message is fine → the direct flow with retries.

## Design

`srs_outbox`: `srs_messageid` (GUID, made in the plug-in), `srs_entity`, `srs_recordid`, `srs_payload` (JSON), `srs_status` (Pending, Sent, Failed), `srs_attempts`, `srs_createdon`.

```
Contact update ──▶ sync plug-in (same transaction) ──▶ srs_outbox row (Pending)
                                     │ if anything fails, both roll back
local publisher function ──reads Pending rows (Web API)──▶ Service Bus emulator queue
                                     └── marks row Sent
consumer function ──▶ checks messageId in its processed store ──▶ applies once
```

**The free-build change:** Learn's design uses an async plug-in to send to Service Bus. A cloud plug-in can't reach an emulator on my laptop, so a local function polls the outbox instead. Say so plainly in the post.

**Idempotency:** the consumer keeps processed message IDs (a local SQLite file is enough for the demo). Same ID twice → skipped and logged.

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | `srs_outbox` + sync plug-in on Contact update writing a row | 1 | Update a contact → 1 Pending row |
| 2 | Force a failure after the outbox write (throw in plug-in when a test flag is set) | — | Both changes rolled back |
| 3 | Service Bus emulator in Docker; publisher function reads Pending rows, sends, marks Sent | 1.5 | Message in queue; row Sent |
| 4 | Consumer function with idempotency; resend the same message | 1 | Applied once; duplicate logged |
| 5 | Comparison with the direct flow trigger when the target is down | 0.5 | `evidence/comparison.md` |

Docker Desktop is free for personal use (check its licence terms). The emulator page doesn't say GA or preview: record what it says. Plug-ins have a 2-minute limit.

## Content

- **Title:** The message must not get lost: a Transactional Outbox in Dataverse, built for free
- **Hook:** Saving the record and sending the message are two steps. The outbox makes them one.
- **Outline:** 1. The failure gap between save and send. 2. Outbox, Service Bus, idempotent consumer: the build. 3. When this is overkill.

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/transactional-outbox-pattern
- https://learn.microsoft.com/azure/service-bus-messaging/overview-emulator
- https://learn.microsoft.com/azure/service-bus-messaging/test-locally-with-service-bus-emulator
- https://learn.microsoft.com/power-apps/developer/data-platform/plug-ins

## Results (26 Dec 2026)

Full log: [evidence/build-results.md](evidence/build-results.md). Case study: [/case-studies/transactional-outbox-dataverse/](../../src/content/case-studies/transactional-outbox-dataverse.md).

| # | Result |
| --- | --- |
| 1 | **Pass.** Table, plug-in and synchronous PostOperation step on contact update; one update → one Pending row |
| 2 | **Pass.** Forced failure after the outbox write: the call fails, no outbox row, job title unchanged (Web API and maker grid) |
| 3 | **Emulator: not run, needs admin rights** (Docker Desktop installed late; its engine needs WSL, and installing WSL needs admin rights). **Publisher: pass against a local stand-in queue, not Service Bus.** Outage → rows stay Pending; crash between send and mark → resent after restart |
| 4 | **Pass (stand-in queue).** 4 messages received, 3 applied, 1 duplicate skipped and logged; full replay applied nothing |
| 5 | **Written:** [evidence/comparison.md](evidence/comparison.md). The direct flow wasn't built or run (flow tools need the Azure CLI signed in) |

**Build change from the design:** the company in the build is Corvane Facilities as planned. The `srs_createdon` column wasn't added because Dataverse's own `createdon` does the job, and a `srs_lasterror` column was added so a failed send keeps its reason.

## Review fixes (PR #29)

- Emulator: Docker Desktop is now installed, but its engine won't start without WSL ("WSL update required"), and one `winget install Microsoft.WSL` failed: administrator privileges required. Step 3's emulator is now "not run: needs admin rights". The compose file and queue config from Learn are in [build/relay/emulator/](build/relay/emulator/), ready for a machine with WSL. The SQL password and `ACCEPT_EULA` live in an env file outside the repo.
- Flow comparison: the Azure CLI finished installing but needs `az login` (see UC11).
- Explained the fourth, Pending outbox row in the screenshot: a later update that set only the contact's email (read back from Dataverse).
- Two new limits: order isn't protected when a send fails and a later one succeeds, and the outbox row is written as the calling user, so editors need create rights on `srs_outbox` (tested only as an admin). Improvements: filtering attributes on the step, a service identity for the write.
- Checked: outbox rows 3, 2 and 2 attempts match `relay-demo.json`; Logic Apps default retry wording matches Learn; captions don't overlap; the capture log has no local paths.
