---
title: "Work IQ or Dataverse? Where an HR agent should get its context"
description: "Most HR questions don't need your inbox. I sorted ten HR questions by where the answer lives, and only two needed Work IQ."
pubDate: 2026-12-26
category: "Copilot Studio and AI"
tags: ["Copilot Studio", "Work IQ", "Dataverse", "Agents", "Architecture"]
coverImage: "/projects/hr-agent-work-iq-dataverse/architecture.svg"
coverAlt: "Diagram: policy questions to SharePoint, case and balance questions to Dataverse, mail and meeting questions to Work IQ."
featured: false
draft: true
---

Most HR questions don't need your inbox. Some do. That's the whole design.

I started with a simpler idea. Microsoft's Work IQ is an intelligence layer over a person's mail, meetings, files and business data. Switch it on, and an HR agent can find almost anything. So why not use it for everything?

Then I wrote ten questions an employee at a made-up company might ask HR, and next to each one I wrote where the answer actually lives.

## Four kinds of question

- **Policy.** "How many days of paternity leave do we get?" The answer is in a policy document and it's the same for everyone.
- **My case.** "What's happening with my laptop allowance claim?" That's a row in a table, and only I should see it.
- **My balance.** "How much annual leave do I have left?" Also a row, and the number has to be exact. 7.5 days, not "about 8".
- **My context.** "What did my manager say about my training request last week?" That's in my mail or a Teams chat. Only Microsoft 365 has it.

Eight of my ten questions were the first three kinds. Two needed my mail or my calendar.

## What I checked

I put three invented policies in SharePoint, and built two Dataverse tables for cases and balances. I added a role that lets an employee read only their own rows. Then I asked the case and balance questions as the Web API calls the Dataverse MCP server would make, as a test employee. All 7 checks passed: their own claim, their own balance, and nothing for a colleague's case.

The agent itself I couldn't build. Copilot Studio said the standard option "isn't included in your current license", and the trial environment has no credits for chats anyway. So the answers came from a stand-in, not an agent. The [case study](/case-studies/hr-agent-work-iq-dataverse/) says exactly what ran.

## What Work IQ changes

Reading Learn closely changed my view more than the build did.

In Copilot Studio, Work IQ runs only on the Microsoft Copilot harness. It's billed by usage in Copilot Credits, and on that harness, even previewing and testing cost credits. You pick whole workloads, like Outlook mail or Teams, not single mailboxes. Write operations are on by default.

The line that settled it was about retrieval. Learn says Work IQ MCP has no retrieval-only mode, and to use the source API when you need deterministic retrieval. A leave balance is exactly that. I want the number from the column, not a generated sentence about it.

I ran Microsoft's credit estimator for the plain agent: 2,760 credits a month for 400 employees asking three times a month, on my assumptions. I couldn't estimate Work IQ. The estimator has no option for that harness yet.

## The decision

Start with SharePoint and Dataverse on the standard harness. That covers eight of ten questions with sources I can test. Add Work IQ only for mail and meeting questions, limited to those workloads.

One thing would flip it: if employees already have Microsoft 365 Copilot. Then the mail and meeting questions belong in Microsoft Copilot itself, which includes Work IQ for those users, and the HR agent doesn't need it at all.

## The takeaway

Before you choose a context layer, write your questions down and mark where each answer lives. The expensive, clever option might only be needed for a few of them.
