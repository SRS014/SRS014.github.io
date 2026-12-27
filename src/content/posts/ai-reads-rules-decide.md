---
title: "Let AI read the document, let rules decide: order acknowledgment matching"
description: "My multi-agent design got simpler when I took the decision away from the agent. AI extracts the fields; fixed rules decide match or exception."
pubDate: 2026-12-26
category: "Architecture"
tags: ["AI Builder", "Prompts", "Dataverse", "Procurement", "Architecture"]
coverImage: "/projects/order-ack-matching/architecture.svg"
coverAlt: "Diagram: an acknowledgment goes to AI extraction, then fixed rules decide match or exception."
featured: false
draft: false
---

My multi-agent design got simpler when I took the decision away from the agent.

The job sounds small. A supplier sends an order acknowledgment. Someone finds the purchase order and checks three things: is the quantity the same, is the price close enough, and will it arrive in time? Do that a few hundred times a month and it's a real job, done slightly differently by each person.

Microsoft's [reference architecture](https://learn.microsoft.com/power-platform/architecture/reference-architectures/order-acknowledgment-validation) for this uses Copilot Studio agents: one to extract the fields, one to match them against the purchase order and apply the tolerance rules. I started sketching the same thing. Then I asked what each agent was actually for.

## Two different jobs

Reading an acknowledgment is a language problem. One supplier sends a table. Another writes "We confirm 120 m at 9.40 per m". Another sends an email that says "COP x2, price as agreed 640/each, should be with you by the 26th". That's where AI helps.

Deciding whether it matches is not a language problem. Quantity exact. Price within 2%. No more than 5 days late. That's arithmetic, and I want the same answer every time, with the reason written down.

So I split them: AI reads, rules decide, a person handles exceptions.

## What happened

I built five invented acknowledgments and five purchase orders for a made-up lift parts buyer.

First I wrote a parser with regular expressions and no AI. It read the table and the tidy layouts. It missed the sentence and the chatty email: 3 of 5, and that's after I'd seen the samples. The good news is it failed safe. Run through the rules, those two became exceptions for a person, not wrong matches.

Then I wrote an extraction prompt and tested it in the Power Apps prompt builder, on the default model. Learn says those tests are free. It got all five right, including the email. It turned "push buttons for landings" into the catalog name "Landing push button", and picked the arrival date over the ship date.

The rules, in plain code with five unit tests, gave the answer I expected: three matches, and two exceptions, one for a price 4.5% over and one for a delivery 9 days late. The outcomes went into Dataverse with their reasons.

What I didn't build: the cloud flow and the Teams message. The flow tools I use needed the Azure CLI, signed in, and running a prompt in a flow needs credits the trial most likely doesn't have. The [case study](/case-studies/order-ack-matching/) lists what ran and what didn't.

## The decision

Keep AI on extraction, and keep matching in rules. A matching agent might follow the rules almost every time. Almost isn't what an auditor wants to hear about a price tolerance.

I'd only drop the AI if suppliers sent structured EDI. Then there's nothing to read, and the whole process is a plain flow.

## The takeaway

Before you design agents, split the work into "read" and "decide". Give AI the reading if your formats vary. Keep the deciding where you can test it.
