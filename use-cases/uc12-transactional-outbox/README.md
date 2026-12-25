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
