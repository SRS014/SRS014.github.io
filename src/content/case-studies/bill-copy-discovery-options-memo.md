---
title: "Before you build: a discovery guide and options memo for bill copy requests"
summary: "A personal reference piece: turning a client problem into ten requirements, three options and one recommendation a client can sign, before anyone opens Power Automate."
pubDate: 2026-12-26
kind: personal
company: "Brightgrid Energy (fictional, sample scenario)"
role: "Discovery, requirements and recommendation. Drafted with Claude, reviewed by me"
tools: ["Discovery workshop", "Requirements", "Options memo", "Power Automate desktop flows", "Dataverse", "Power BI"]
outcomes:
  - { value: "10", label: "requirements, split into five functional and five non-functional" }
  - { value: "3", label: "options compared on one page, one of them not Power Platform at all" }
  - { value: "2", label: "free templates to download: a one-page discovery guide and a two-page options memo" }
coverImage: "/projects/bill-copy-options-memo/cover.png"
coverAlt: "The first page of the options memo for bill copy requests: the ask, what we heard and the first requirements."
draft: false
---

## The problem

Brightgrid Energy, a fictional utility, gets more than 100 requests a day from customers who want a copy of an old bill. Each one takes an account representative 10 to 30 minutes in a web application the bank provides. They open the account, filter by date, find each invoice and send it.

Customers wait. Representatives spend their day on it. Leadership has no idea how many requests come in or how many go wrong.

The scenario and its numbers come from Microsoft's public reference architecture, [Automate bill copy requests with Power Platform](https://learn.microsoft.com/power-platform/architecture/reference-architectures/automate-bill-copy-requests). The company and its people are invented.

## Why this one has no app

Most of my builds start with a screen. This one starts with a conversation, on purpose.

The hard part of this scenario isn't the automation. It's deciding whether to automate a web application that has no API, when the honest alternative is "ask the bank for an API and wait". That's a decision a client has to sign, so the work here is the paperwork that gets them to sign it: a discovery guide, a list of requirements and a two-page options memo.

## What was made

| Piece | What it is |
| --- | --- |
| [Discovery call guide (PDF)](/projects/bill-copy-options-memo/discovery-guide.pdf) | One page, five sections, 45 minutes. Free to copy |
| Requirements | Five functional, five non-functional, in the memo |
| [Options memo (PDF)](/projects/bill-copy-options-memo/options-memo.pdf) | Two pages: the ask, what we heard, requirements, three options, a recommendation, the value, open questions, sign-off |

## The discovery guide

The guide has one rule: don't suggest a tool during the call. Ask, listen, write down numbers.

1. **Goal (5 minutes).** What has to be different in three months, and which number proves it?
2. **Today's process (15 minutes).** Walk through one real request, start to finish. How many a day, and when are the peaks?
3. **Systems and data (10 minutes).** Does each system have an API, an export, or only screens? Who can say yes to changing it?
4. **Constraints (10 minutes).** Where can passwords live? What licences does the company already own? Is there a date that can't move?
5. **Close (5 minutes).** Read back the three things that matter most, and book the options review.

For Brightgrid, section 3 is where the call turns. The answer "only screens" is what puts robotic automation on the table at all.

## Requirements

| Functional | Non-functional |
| --- | --- |
| Log a request in one place | Handle at least 100 a day, with room to double |
| Process it without a person clicking through the bank application | Keep credentials in a central vault, never visible to developers |
| Tell the representative if it worked | The automation account can only read and send email |
| Pick up failed or half-finished requests again | Log every request, attempt and error |
| Show leadership volumes and success rates | A screen change in the bank application is found fast and fixed in one place |

## Three options

| | A. Robotic automation now | B. Ask the bank for an API first | C. Self-service portal or more staff |
| --- | --- | --- | --- |
| How | Model-driven app and Dataverse log requests; a scheduled cloud flow starts a desktop flow that works the bank's screens | Wait for an API or bulk export, then a cloud flow does the work | Customers download their own bills, or the team hires |
| Time to value | Weeks | Unknown | Months, or weeks for hiring |
| Main risk | Screen changes break the bot | The API may never come | Slow adoption, or cost that grows with volume |
| Fits all ten requirements? | Yes | Yes, once the API exists | No: leadership doesn't get its numbers |

Option C is there on purpose. A memo with only Power Platform options isn't an options memo, it's a sales pitch.

## The recommendation

**Robotic automation as a bridge, while we push the bank for an API.**

The bank application has no API today, and about 100 requests a day is roughly half of what one bot handles (about 200 a day, per Microsoft's reference). Keep the request log and the reporting in Dataverse, so when an API does arrive, only the bot step changes.

**What would change it:** if the bank commits to an API within a quarter, skip the bot and build option B straight away.

## What it should be worth

At 100 requests and 10 to 30 minutes each, that's roughly 17 to 50 staff hours a day. That's my arithmetic from Microsoft's figures, not theirs. Microsoft reports about 30 seconds per request after automation. A real client's own numbers would replace all of this.

## Limits

- **No discovery call was held.** The plan was a 45-minute mock call with a community member playing the client. It hasn't happened yet, so the guide is untested in a real conversation.
- The requirements and memo come from a public scenario, not a client interview.
- Licence names come from Microsoft's page. No prices are quoted, because Microsoft doesn't list them there.
- Drafted with Claude from my plan, then reviewed and edited by me.

## What I'd do next

- Run the mock call, record it with consent, and fix whatever the guide missed.
- Use the memo template on the next real requirement at work, with every client detail removed before it goes anywhere public.

## Use it yourself

Download the [discovery guide](/projects/bill-copy-options-memo/discovery-guide.pdf) and the [options memo](/projects/bill-copy-options-memo/options-memo.pdf), and swap in your client's numbers. The [blog post](/writing/before-you-build-bill-copy-options-memo/) explains why the best automation decision happened before anyone opened Power Automate.
