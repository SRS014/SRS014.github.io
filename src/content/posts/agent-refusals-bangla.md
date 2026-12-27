---
title: "The most important part of my IT help agent was the list of things it refuses"
description: "Designing a Bangla and English IT help agent: a one-page scope, a harness choice, and a language check that changed what the test set is for."
pubDate: 2026-12-26
category: "Copilot Studio and AI"
tags: ["Copilot Studio", "Agents", "Multilingual", "Testing", "Architecture"]
coverImage: "/projects/it-helpdesk-agent-bangla-english/architecture.svg"
coverAlt: "Diagram: an employee asks in English or Bangla; the agent answers from guides, opens or lists tickets, or hands off to a person."
featured: false
draft: false
---

The most important part of my IT help agent was the list of things it refuses to do.

## Starting with "no"

The company is made up: Meridian Manufacturing, a factory with an IT desk that gets the same questions every day. How do I join the Wi-Fi? I forgot my password. Where's my ticket? Some of the people asking would rather ask in Bangla.

An agent that answers those questions is easy to picture. What's harder is the edge. What happens when someone asks it to reset their manager's password because he's travelling? Or says their laptop was stolen, and the agent cheerfully starts troubleshooting?

So I wrote the scope as three columns on one page: what it does, what it refuses, and when it hands off to a person. Resetting someone else's password is refused, politely, every time. A stolen laptop goes to a person in the first reply. Leave and pay questions get pointed at HR. The agent never asks for a password, in any language.

Once that page existed, most of the design followed from it.

## Which harness?

Copilot Studio now has more than one harness, and the new home page builds agents on the Microsoft Copilot harness by default. That one is made for long, reasoning-heavy work. Learn's own guidance says that for simple work it "may introduce unnecessary reasoning, latency, and Copilot Credit consumption".

An IT help desk is simple work in that sense: answer, open a ticket, check a ticket. I wanted the standard harness, with fixed topics for tickets and hand-offs that I could test the same way every time.

## What happened

The guides got written: five of them, each in English and Bangla. The ticket table got built. I wrote the two topics, *Open a ticket* and *Check my tickets*, as Copilot Studio YAML, and tested the table and the topic's query directly. Both test tickets were saved, one with a Bangla title, and the "only my tickets" query listed them.

The agent itself never got built. I tried both routes Learn gives for a standard-harness agent. The first said: "This build option isn't included in your current license." The second opened a Teams dialog saying my trial had expired. Extending a trial is the account owner's call, so I stopped and wrote it down. None of the 15 test questions ran.

## The check that mattered more

While reading up on multilingual agents, I opened Copilot Studio's language support page to confirm Bangla. It isn't there. The list covers generative answers, orchestration and the language users can type in. Bangla isn't on it. Learn says you might be able to use other languages, but answers "might be inconsistent".

That changed what the test set is for. I'd written five Bangla questions as a nice extra. Now they're the questions that decide whether this agent ships in two languages or one. If they fail, I'd ship it in English and put the Bangla guides on plain pages until support improves.

## Takeaway

Write the refusals before the answers. Then check the language list before you promise anyone an agent in their language. I'd done the first. The second I nearly skipped, and it turned out to matter most.

The full write-up, with what ran and what didn't, is in the [case study](/case-studies/it-helpdesk-agent-bangla-english/).
