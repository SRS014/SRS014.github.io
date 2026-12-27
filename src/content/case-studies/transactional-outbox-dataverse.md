---
title: "Transactional Outbox in Dataverse: the message must not get lost"
summary: "A sync plug-in writes an outbox row in the same transaction as a contact update; a forced failure rolled back both. Publisher and idempotent consumer passed on a local stand-in queue, not Service Bus."
pubDate: 2026-12-26
kind: personal
company: "Corvane Facilities (fictional, sample data only)"
role: "Design, decisions and review. Build automated with Claude Code"
tools: ["Dataverse", "Dataverse plug-ins (C#)", "Dataverse Web API", "Power Platform CLI", "Node.js", "SQLite", "Claude Code", "Playwright"]
outcomes:
  - { value: "1 → 1", label: "one contact update, one Pending outbox row, written in the same transaction" }
  - { value: "0 rows", label: "left behind by a forced failure after the outbox write, and the contact kept its old value" }
  - { value: "3 of 4", label: "messages applied by the consumer; the fourth was a duplicate, skipped and logged" }
video:
  src: "/projects/transactional-outbox-dataverse/outbox-demo.mp4"
  poster: "/projects/transactional-outbox-dataverse/outbox-demo-poster.jpg"
  captions: "/projects/transactional-outbox-dataverse/outbox-demo.vtt"
  title: "Real captures: the solution with the table, plug-in and step, the outbox rows after the relay run, and the contact after a refused save. No sound. Sped up three times."
  note: "The refused save itself is in a screenshot below."
coverImage: "/projects/transactional-outbox-dataverse/architecture.svg"
coverAlt: "Diagram: a contact update and an outbox row are written in one Dataverse transaction. A publisher sends Pending rows to a queue, and a consumer skips duplicate message IDs."
featured: true
draft: false
---

## The problem

Corvane Facilities, a made-up facilities company, keeps its contacts in Dataverse. A dispatch system needs to hear about every change. The easy way is a flow: when a contact changes, call the dispatch system.

That works until the dispatch system is down. The contact is already saved. The flow retries for a while, then the run fails. The change now lives only in a failed run that someone has to find. If nobody does, the two systems quietly disagree.

Saving the record and sending the message are two steps. Microsoft's [Transactional Outbox](https://learn.microsoft.com/power-platform/architecture/reference-architectures/transactional-outbox-pattern) reference architecture makes the first part one step: save the change and record the message together, then deliver it separately.

## Who it's for

| Who | What they need |
| --- | --- |
| Integration owner | Every change reaches the other system, even after an outage |
| Support team | A list of what hasn't been sent yet, and why, without digging through run history |
| Downstream system | Each change applied once, even if it arrives twice |

## What was built

- **An outbox table**, `srs_outbox`, in its own solution: message ID, entity, record ID, JSON payload, status (Pending, Sent, Failed), attempts and last error.
- **A synchronous plug-in in C#**, registered on contact Update in the PostOperation stage. It writes one outbox row with a new message ID and a JSON payload of what changed.
- **A test hook.** If the job title contains `FAIL-AFTER-OUTBOX`, the plug-in throws after writing the outbox row. That's how I tested the rollback. It's for the demo only.
- **A publisher** in Node.js that reads Pending rows oldest first, sends each one, and marks it Sent. If the send fails, the row stays Pending with the attempt count and the error.
- **A local stand-in queue**: an append-only file. **It is not Azure Service Bus.** The plan was the Service Bus emulator in Docker. Docker Desktop installed late, but it needs WSL, and installing WSL needs admin rights.
- **An idempotent consumer** that keeps processed message IDs in SQLite and skips any ID it has seen.
- **A comparison** with the direct flow, written from the design and Learn. The flow wasn't built.

![The Outbox messages table in Power Apps: three rows Sent with 3, 2 and 2 attempts, and one row Pending with 0 attempts. All four are for the contact entity.](/projects/transactional-outbox-dataverse/outbox-rows.png)

The Pending row came from a later update that set only the contact's email, a minute after the publisher's last run. The step has no filtering attributes, so a change to any column makes a row.

## Architecture

![A contact update and the outbox row are written in one Dataverse transaction; any failure rolls back both. A publisher sends Pending rows to a queue and marks them Sent. In this build the queue is a local stand-in, not Service Bus. A consumer keeps processed IDs in SQLite: 4 received, 3 applied, 1 duplicate skipped.](/projects/transactional-outbox-dataverse/architecture.svg)

## How it works

1. Someone changes a contact, from an app, a grid or the API.
2. **Inside the same transaction,** the plug-in writes an outbox row: Pending, with a new message ID.
3. If anything in that transaction fails, Dataverse rolls back the contact change and the outbox row together. Learn says an exception in a synchronous stage inside the transaction rolls back the whole operation, and PostOperation is always inside it.
4. **Later, and separately,** the publisher reads Pending rows and sends them. A row becomes Sent only after the send worked.
5. If the publisher dies after sending but before marking the row, the next run sends that message again. That's at-least-once delivery.
6. **The consumer makes the duplicate harmless.** It records each message ID in the same SQLite transaction as the change it applies. A second copy of the same ID is skipped and logged.

**One change from Microsoft's design.** Learn's version sends from an async plug-in to Azure Service Bus. A plug-in running in the cloud can't reach a queue on my laptop, so a local publisher polls the outbox through the Web API. The part that makes it transactional, the outbox write, is the same.

## Key decisions

**How should a Dataverse change reach another system?**

| | Direct flow ("When a row is added, modified or deleted" → call the target) | Outbox: sync plug-in, Service Bus, idempotent consumer | Outbox read by Logic Apps or an Azure Function |
| --- | --- | --- | --- |
| Shares the save's transaction | No. The flow runs after the save | Yes. The outbox row commits or rolls back with the change | Yes, the same outbox write |
| Target down for an hour | Retries run out; the change sits in a failed run | Rows stay Pending; sent when the target is back | Same as the outbox |
| Duplicates | Possible after a resubmit; the target must cope | Expected; the consumer skips them | Expected; the consumer skips them |
| Backlog visible | Only in run history | A table you can filter on Pending or Failed | A table |
| Moving parts | One flow | Table, plug-in, sender, queue, consumer | Table, plug-in, another runtime to run |
| Built here? | No (comparison on paper) | Yes, with a local stand-in queue | No |

**Recommendation:** the outbox with a synchronous plug-in, delivery through Service Bus, and an idempotent consumer, when the other system must not drift. The change and its message can't be separated, and the backlog is a table, not a hunt through run history.

**What would change it:** low volume where losing or delaying an occasional message is fine. Then the direct flow with retries wins on simplicity.

## Test results

Northlift Trial environment, 26 December 2026. Details and raw output are in the [repo](https://github.com/SRS014/SRS014.github.io/tree/main/use-cases/uc12-transactional-outbox).

| # | Step | Result |
| --- | --- | --- |
| 1 | Outbox table and sync plug-in; update a contact | **Pass.** One update, one new row: Pending, attempts 0, payload with the new job title |
| 2 | Force a failure after the outbox write | **Pass.** The update failed with the plug-in's message. No new outbox row, and the job title kept its old value. Same result from the maker table editor |
| 3 | Service Bus emulator; publisher sends and marks Sent | **Emulator: not run, needs admin rights.** Docker needs WSL, and WSL needs admin rights to install. **Publisher: pass against the local stand-in queue.** Outage: 3 rows stayed Pending with the error kept. Simulated crash between send and mark: the message was sent again after the restart. Then all 3 Sent |
| 4 | Idempotent consumer; resend the same message | **Pass, on the stand-in queue.** 4 received, 3 applied, 1 duplicate skipped and logged. Replaying the whole queue applied nothing |
| 5 | Compare with the direct flow when the target is down | **Written.** The flow wasn't built or run, so that column is documented behaviour, not a measurement |
| 6 | Export the solution | **Pass.** Table, plug-in assembly and step |

![The Contacts table editor in Power Apps. The job title cell for Mira Castell (fictional) holds "Dispatch lead FAIL-AFTER-OUTBOX", and a red banner says "Paste error. Some records could not be saved."](/projects/transactional-outbox-dataverse/forced-failure-grid.png)

**The grid's message is generic.** It says "Paste error" because typing into the grid counts as a paste. It doesn't show the plug-in's text. I checked through the Web API afterwards: the job title was still "Operations manager" and the contact still had 4 outbox rows.

**Why there's no Service Bus.** The emulator runs in Docker (Linux containers, with WSL on Windows). I tried installing Docker Desktop once with winget. It printed nothing and hadn't finished by the time the rest of the build was done. It finished later, but its engine wouldn't start: Docker's log said "WSL update required". One try at installing WSL with winget failed because it needs administrator rights, which this unattended build doesn't have. So the queue is a file. The emulator's compose file and queue config are in the repo, ready for a machine with WSL. It keeps the one property the test needed: a sent message stays sent, and the same message can arrive twice. It has no locks, sessions or dead-lettering, and none of those were tested.

**Why there's no flow to compare.** The tools I use to create flows need the Azure CLI. It finished installing late, but it needs someone to sign in, which this unattended build can't do. On retries, Power Automate lets you set a fixed or exponential policy. The Azure Logic Apps page says the default, for most operations, is up to 4 exponential retries with intervals capped at 45 seconds. I didn't find a Power Automate page that confirms the same default.

## What it should be worth

Expected, not measured. The numbers are my assumptions:

- **No silent gaps.** Say the dispatch system is down for an hour on a day when 50 contacts change per hour. With a direct flow, those 50 changes end up in failed runs that someone has to find and resubmit. With the outbox, they wait as Pending rows and go out on the next publisher run.
- **A backlog you can count.** "How many changes haven't reached dispatch?" is a filter on one table.
- **Cost.** Service Bus is a paid Azure service. I didn't price it, and nothing here ran on Azure.

## Limits

- **No Service Bus and no emulator.** The queue is a local file that stands in for one. Locks, sessions, ordering under load and dead-lettering weren't tested.
- **The publisher is a local script,** not the async plug-in, Function or Logic App a real setup would use.
- **The direct flow wasn't built,** so the comparison is on paper.
- **One table and one fictional contact.** No load test. Plug-ins have a 2-minute limit per message operation, and an outbox write is small, but I didn't measure the added time.
- **The test hook is in the plug-in.** It must come out before real use.
- **Order isn't protected.** The publisher carries on past a failed send. If one change for a contact fails and a later one goes through, the older change arrives last and the consumer keeps it. Learn's design uses Service Bus sessions for ordering. A simpler guard is to stop at the first failure for a record, or to put a version in the payload and ignore older ones.
- **The outbox row is written as the calling user.** The step runs in the calling user's context, so anyone who edits contacts needs create rights on the outbox table, or their save fails. I only tested as an admin.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- Run it against the Service Bus emulator once WSL is installed (the compose file is in the repo), then against a real namespace, with sessions for ordering.
- Move sending into an async plug-in or an Azure Function with managed identity, as Learn's design does.
- Build the direct flow and switch the target off for real, so both columns of the comparison are measured.
- Add a cleanup job for old Sent rows, and an alert when anything reaches Failed.
- Set filtering attributes on the step to the columns dispatch cares about, and write the outbox row as a service identity so editors don't need rights on it.

## Tools used

Dataverse and its Web API, a C# plug-in for .NET Framework 4.6.2 scaffolded with Power Platform CLI (`pac plugin init`) and built with `dotnet`, `pac` for the export, Node.js with its built-in SQLite module for the publisher and consumer, Claude Code, and Playwright for the screen captures.

## Planning something similar?

Ask one question first: if a message gets lost, who notices, and when? If the answer is "nobody, for weeks", you want the outbox. If it's "the person who sees the failed run, today", a flow with retries is probably enough. The [blog post](/writing/outbox-message-must-not-get-lost/) has the story.
