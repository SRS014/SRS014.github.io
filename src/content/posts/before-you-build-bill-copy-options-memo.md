---
title: "Before you build: the discovery call and options memo behind a bill copy automation"
description: "A web app with no API, 100 requests a day, and one question a client has to sign: automate the screens now, or wait for the bank? Here's the one-page guide and two-page memo I'd use."
pubDate: 2026-12-26
category: "Architecture"
tags: ["Architecture", "Discovery", "Requirements", "Power Automate", "RPA", "Solution architect"]
coverImage: "/projects/bill-copy-options-memo/cover.png"
coverAlt: "The first page of the options memo for bill copy requests."
featured: false
draft: false
---

The best automation decision in this scenario happens before anyone opens Power Automate.

## The scenario

Brightgrid Energy is a fictional utility. It gets more than 100 requests a day from customers who want a copy of an old bill. An account representative handles each one in a web application the bank provides: open the account, filter by date, find the invoices, send them. It takes 10 to 30 minutes a request.

The numbers come from Microsoft's public reference architecture, [Automate bill copy requests with Power Platform](https://learn.microsoft.com/power-platform/architecture/reference-architectures/automate-bill-copy-requests). In Microsoft's version, the client built it and each request dropped to about 30 seconds.

It's tempting to jump straight to the build. A desktop flow, a model-driven app, a Power BI report, done. But one fact changes the whole conversation: the bank's application has no API. The bot would have to click through its screens.

That's not a technical detail. It's a business decision, and the client has to make it.

## Five questions that shaped everything

I wrote a one-page discovery guide for a 45-minute call. It has one rule: don't suggest a tool during the call.

1. **What has to be different in three months, and which number proves it?**
2. **Walk me through one real request, start to finish.** This is where "10 to 30 minutes" and "about 100 a day" come from.
3. **Does each system have an API, an export, or only screens?** For Brightgrid the answer is "only screens", and that's the turning point.
4. **Where can passwords live?** The answer, "never in a flow, never on a laptop", means a central vault and a service account that can only read and send email.
5. **Is there a date that can't move?**

From those answers come ten requirements: five about what the solution does, five about how it has to behave (capacity, security, least privilege, audit, and fixing screen changes fast).

## Three options on one page

| | Robotic automation now | Ask the bank for an API | Self-service portal or more staff |
| --- | --- | --- | --- |
| Time to value | Weeks | Unknown | Months, or weeks to hire |
| Main risk | Screen changes break the bot | The API may never come | Slow adoption, or cost that grows |

The third option isn't Power Platform at all. It's in the memo on purpose. If every option uses the tool you happen to know, it's a pitch, not a choice.

## The recommendation, and the one thing that would change it

**Automate the screens now, as a bridge, while the client pushes the bank for an API.**

Two facts decide it. There's no API today. And about 100 requests a day is roughly half of what one bot can handle (Microsoft puts it at about 200). Keep the request log and the reporting in Dataverse, so when the API arrives, you swap one step and keep the rest.

**The condition that would change it:** if the bank commits to an API within a quarter, skip the bot.

Writing that condition down is the most useful habit I've picked up. It tells the client you're not attached to your own answer, and it tells them exactly what news should make them call you back.

## Get the templates

- [Discovery call guide (one page, PDF)](/projects/bill-copy-options-memo/discovery-guide.pdf)
- [Options memo (two pages, PDF)](/projects/bill-copy-options-memo/options-memo.pdf)

Copy them, swap in your client's numbers, and keep the third option honest.

One caveat: I haven't run the guide in a live call yet. That's next, with a community member playing the client. I'll update this post with what it missed.

The full write-up is in the [case study](/case-studies/bill-copy-discovery-options-memo/).
