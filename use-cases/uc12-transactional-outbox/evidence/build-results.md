# UC12 build results

Built 26 Dec 2026 (Asia/Dhaka) in the Northlift Trial environment. Company and contact are fictional (Corvane Facilities, Mira Castell).

| # | Step | Result |
| --- | --- | --- |
| 1 | `srs_outbox` + sync plug-in on Contact update writing a row | **Pass.** [../build/provision.mjs](../build/provision.mjs) created the `SRSOutbox` solution and the `srs_outbox` table, 7 of 7 columns read back ([provision.log](provision.log)). The plug-in ([../plugin/OutboxPlugin/OutboxWriter.cs](../plugin/OutboxPlugin/OutboxWriter.cs)) built with `dotnet build` and [../build/register.mjs](../build/register.mjs) registered it: sandbox, one step on Update of contact, PostOperation (stage 40), synchronous, read back as enabled ([register.log](register.log)). Updating the contact's job title added exactly one row: Pending, attempts 0, and the payload held the new title ([outbox-tests.json](outbox-tests.json), step 1). |
| 2 | Force a failure after the outbox write | **Pass.** With `FAIL-AFTER-OUTBOX` in the job title, the plug-in writes the outbox row and then throws `InvalidPluginExecutionException`. The Web API call failed with the plug-in's message, the outbox row count stayed the same, and the job title kept its old value ([outbox-tests.json](outbox-tests.json), step 2). The same thing happened from the maker table editor: the grid said "Some records could not be saved", and afterwards the job title and row count were unchanged ([ui-rollback-check.json](ui-rollback-check.json), [screenshot](../../../public/projects/transactional-outbox-dataverse/forced-failure-grid.png)). |
| 3 | Service Bus emulator in Docker; publisher reads Pending rows, sends, marks Sent | **Emulator: not run, Docker install didn't finish. Publisher: pass against a local stand-in queue.** I tried installing Docker Desktop once with winget. It printed nothing and hadn't finished when the rest of the build was done; Docker isn't installed. So the publisher ([../build/relay/publisher.mjs](../build/relay/publisher.mjs)) sent to a local stand-in ([../build/relay/local-queue.mjs](../build/relay/local-queue.mjs)): an append-only file, **not Service Bus**. Against it, with real Dataverse rows: an outage left all 3 rows Pending with attempts 1 and the error kept; a simulated crash between send and mark left message m1 on the queue and its row Pending; the restart sent all 3 and marked them Sent, so m1 was on the queue twice ([relay-demo.json](relay-demo.json)). |
| 4 | Consumer with idempotency; resend the same message | **Pass (same stand-in queue).** The consumer ([../build/relay/consumer.mjs](../build/relay/consumer.mjs)) keeps processed message IDs in SQLite (`node:sqlite`). It received 4 messages, applied 3 and skipped the duplicate m1, logging it. Replaying the whole queue applied nothing and logged 4 duplicates. The read model showed the last job title with 3 updates ([relay-demo.json](relay-demo.json)). |
| 5 | Comparison with the direct flow trigger when the target is down | **Written: [comparison.md](comparison.md). The flow side was not built or run.** The flow tools on this machine need the Azure CLI, which didn't finish installing (see UC11). The flow column is documented behaviour from Learn, labelled as such. |
| 6 | Export | **Pass.** `SRSOutbox` (table, plug-in assembly, step) exported and unpacked to [../solution/](../solution/). |

## The changes from Learn's design, and why

- **Polling publisher instead of an async plug-in.** Learn's reference architecture sends to Service Bus from an async plug-in. A cloud plug-in can't reach a queue on my laptop, so a local publisher reads Pending rows through the Web API. The outbox write, the part that makes it transactional, is the same.
- **Local stand-in queue instead of the emulator.** Docker didn't install, so there's no emulator. The stand-in keeps the property the test needs: a sent message stays sent, and the same message can arrive twice. It has no locks, sessions, dead-lettering or delivery counts. None of those were tested.

## Learn facts used

- Transactional Outbox pattern: the sync plug-in writes the outbox row in the same transaction, and a failure rolls back both. Delivery is at least once, so consumers must be idempotent. Service Bus sessions for ordering. Logic Apps and Azure Functions are named as alternatives ([Learn](https://learn.microsoft.com/power-platform/architecture/reference-architectures/transactional-outbox-pattern)).
- Plug-ins: an exception in a synchronous stage inside the transaction rolls back the whole operation, PreOperation and PostOperation are always in the transaction, and a message operation must finish within 2 minutes ([Learn](https://learn.microsoft.com/power-apps/developer/data-platform/plug-ins)).
- Service Bus emulator: runs in Docker (Linux containers, WSL on Windows), for local development and testing only, no SLA or official support, and data doesn't survive a container restart. The page doesn't say GA or preview ([Learn](https://learn.microsoft.com/azure/service-bus-messaging/overview-emulator)).

## Not in the repo

- The plug-in's signing key (`OutboxPlugin.snk`) is git-ignored. It isn't a credential, but there's no reason to publish it. To rebuild, make your own key (`sn -k OutboxPlugin.snk`, or run `pac plugin init` in an empty folder and copy the key it creates) and pass its public key token to `register.mjs` as `PUBLIC_KEY_TOKEN`.
- Build output (`bin/`, `obj/`) and the relay's local state (`build/relay/.state/`) are ignored.
