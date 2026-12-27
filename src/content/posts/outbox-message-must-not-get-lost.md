---
title: "The message must not get lost: a Transactional Outbox in Dataverse, built for free"
description: "Saving the record and sending the message are two steps. I built an outbox in Dataverse that makes the first part one step, and tested what happens when things fail."
pubDate: 2026-12-26
category: "Dataverse"
tags: ["Dataverse", "Plug-ins", "Integration", "Outbox pattern", "Architecture"]
coverImage: "/projects/transactional-outbox-dataverse/architecture.svg"
coverAlt: "Diagram: a contact update and an outbox row are written in one Dataverse transaction, then a publisher and an idempotent consumer deliver the message."
featured: false
draft: false
---

Saving the record and sending the message are two steps. Most integration bugs I've seen live in the gap between them.

Here's the usual setup. A contact changes in Dataverse. A flow fires and calls another system, say a dispatch board. On a normal day it's fine. Then the dispatch board goes down for an hour. The contact is saved. The flow retries, gives up, and the run goes red. The change now exists in one place only: a failed run in someone's flow history. If nobody opens it, the two systems disagree, and nobody knows.

## The decision

Microsoft has a reference architecture for this, the [Transactional Outbox](https://learn.microsoft.com/power-platform/architecture/reference-architectures/transactional-outbox-pattern). The idea is simple. Don't send the message while saving. Write it down, in the same transaction as the save. Send it later.

In Dataverse that means a synchronous plug-in. When a contact is updated, the plug-in writes a row to an outbox table: a message ID, what changed, and a status of Pending. Because it runs inside the same transaction, either both writes happen or neither does. A separate sender reads Pending rows, sends them, and marks them Sent.

There's a catch, and it's the part people skip. The sender can send a message and then crash before marking it Sent. Next time, it sends it again. So delivery is "at least once", and whatever receives the messages has to cope with duplicates. That's the idempotent consumer: it remembers which message IDs it has processed and ignores repeats.

I picked this over the direct flow for one reason: the backlog becomes a table. "What hasn't reached dispatch yet?" is a filter, not a search through run history.

## What happened

I built it for a made-up company, Corvane Facilities, in a trial environment. The plug-in is about 100 lines of C#. To test the rollback, I gave it a trapdoor: if the job title contains `FAIL-AFTER-OUTBOX`, it throws right after writing the outbox row.

The first two tests did what Learn says they should. One contact update gave exactly one Pending row. The trapdoor update failed, and afterwards there was no new outbox row and the job title still had its old value. I tried the same thing by typing into the Power Apps table editor. The grid said "Paste error. Some records could not be saved", which isn't a helpful message, but the data was right: nothing had changed.

Then the plan met my laptop. The free way to test with Service Bus is the emulator, which runs in Docker. Docker installed late, and then wouldn't start without WSL, which needs admin rights to install. My unattended build doesn't have them. So I made the queue a plain file and labelled it everywhere as a stand-in. It can't test Service Bus features. It can test the one thing I cared about: a message that was sent stays sent, and the same message can arrive twice.

With that, I staged three failures on purpose:

- **The queue is down.** Three Pending rows stayed Pending, each with one attempt and the error written on the row. Nothing was lost.
- **The sender crashes** after sending the first message and before marking it. The row stayed Pending.
- **The sender restarts** and sends everything still Pending. All three rows became Sent. The first message was now on the queue twice.

The consumer received four messages, applied three, and skipped and logged the duplicate. I replayed the whole queue again, as if the consumer had restarted. It applied nothing.

There's one honest gap. I wanted to compare against the direct flow with the target switched off. The tools I use to build flows needed the Azure CLI, signed in, and nobody was there to sign in. So that comparison is written from the design and Microsoft's documentation, and it says so.

## Takeaway

The outbox isn't free. It's a table, a plug-in, a sender, a queue and a consumer with its own memory, where a flow is one box. For a notification nobody will miss, the flow with retries is the right call.

But if a lost message means stock, billing or dispatch quietly drifting, ask who would notice, and when. If the answer is "nobody, for weeks", put the message in the same transaction as the change, and make the receiver safe to call twice.

The full build, with the test results and what didn't run, is in the [case study](/case-studies/transactional-outbox-dataverse/).
