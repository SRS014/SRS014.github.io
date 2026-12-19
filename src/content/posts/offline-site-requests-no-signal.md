---
title: "No signal in the lift shaft: what happens to the request?"
description: "A Microsoft Forms request with the network cut: a short drop recovered, a longer one didn't, and the photo vanished without a word. Then the phone test raised a bigger question."
pubDate: 2026-12-19
category: "Power Apps"
tags: ["Power Apps", "Mobile offline", "Dataverse", "Microsoft Forms", "Canvas apps", "Model-driven apps"]
coverImage: "/projects/offline-site-requisition/cover.png"
coverAlt: "Site requests with no signal: the canvas app's new request screen, next to the title."
featured: false
draft: false
---

Imagine writing a letter where there's no post box. You keep it in your bag, and the moment you walk past a post box, it goes out without you thinking about it.

That's what an offline app does with a request. The phone keeps it and sends it when there's signal again. I wanted to know which Power Platform tools actually keep the letter in the bag, and which ones drop it on the floor.

## The installer in the lift shaft

This is a personal reference build for Northlift, a fictional elevator installer. Everything in it is sample data. The scenario comes from Microsoft's public reference architecture, [Modernize frontline applications with Power Platform](https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-frontline-applications), where installers report wrong, missing or damaged materials from site.

Here's the moment it's built for. An installer at Riverside Tower opens a delivery, and the guide rail brackets are the wrong size. The crew stops. The installer needs to send a replacement request right now, with a photo. They're in a concrete lift shaft, and the phone shows no bars.

The build compares five ways to do it: a canvas app and a model-driven app, both on Dataverse mobile offline, Microsoft Forms with a SharePoint list, a code app and a native mobile app (preview). Claude Code built the first three through the Power Apps tools and ran the browser tests. I designed the build and reviewed it.

## Start with the cheap option

Every conversation about a field app has someone asking: can't we just use Forms? Everyone already has it.

So Forms went first. The form has seven questions: issue type, material code, quantity, site, description, crew waiting and a photo. Claude Code ran it with Playwright in a desktop browser with a phone-sized window, and cut the network with the test tool. That acts like airplane mode for the page.

That's an important caveat. **This wasn't a phone.** A phone browser may behave differently. But the results were clear enough to share.

## What Forms did with no signal

**Opened with no signal:** a blank page. The form never loads. If the installer didn't open it before walking into the shaft, there's nothing to fill in.

**A 40-second drop, tab left open:** every answer filled in, a photo picked, the network cut, Submit pressed. No error. The button just spun. When the network came back, the answers went through by themselves.

That sounds good, until you look at the response. **The photo wasn't there.** Forms uploads a file the moment you pick it, and the photo was picked with no network, so the upload never happened. The response arrived without it, and the page never said a word.

**A three-minute drop:** the same again, without a photo. At 30 seconds the button was still spinning. By 90 seconds Forms showed "Some of your changes were not saved. Please check your network connection or try again later." When the network came back, it didn't try again. A minute later it still hadn't been sent.

The answers were still on the page, though. Pressing Submit again sent them within a few seconds. So the request survives, but only if the installer stays on that page and remembers to tap Submit when they walk out.

**Closing the tab with no signal:** this one surprised me. The tab was closed offline, then the link reopened once the network was back. The issue type, material code and description were all restored. It was a draft, not a sent response, but the browser had kept it.

Out of the four tests with the network cut, the answers went out by themselves once: the short drop with the tab left open. A photo was only tried offline once, and it was lost. For a request the approver needs to see, once is enough to rule it out.

## Why Dataverse is the line

Forms isn't trying to be an offline app, so none of this is a bug. It's just the wrong tool for this job.

Power Apps does have real offline support, with one catch that decides the whole design. Offline canvas apps [don't support non-Dataverse connectors such as SharePoint, and don't run Power Automate flows offline](https://learn.microsoft.com/power-apps/mobile/limitations-canvas-apps). And offline works only in the Power Apps mobile app. A canvas app in a web browser [can't run offline, even on a phone](https://learn.microsoft.com/power-apps/maker/canvas-apps/offline-apps).

So if the request must save with no signal and send itself later, the data has to live in Dataverse, and the installer has to use the mobile app. That's why the canvas and model-driven versions share one Dataverse model.

The rest of the design follows from how offline sync works:

- **The phone makes the ID.** The server sets the request number, so it doesn't exist until the request syncs. In a Dataverse check, a sample request got SR-001001 from the server the moment it was created. The phone creates its own ID, and an alternate key on that column is there to stop a retried upload creating a duplicate.
- **Sync isn't constant.** Power Apps [syncs every five minutes when online](https://learn.microsoft.com/power-apps/mobile/canvas-mobile-offline-working), and only regularly with the app in the foreground and the screen unlocked.
- **Approvers stay in the browser.** An [offline-first app reads from the phone's copy](https://learn.microsoft.com/power-apps/mobile/mobile-offline-overview) even when it's online, so an approver using it would see an old queue.

## Canvas or model-driven?

Microsoft's reference architecture chose a canvas app [because the business needed a highly customized interface](https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-frontline-applications). That's the honest test: does your installer need screens that a standard form can't give?

If not, model-driven is less to build and maintain, and a [Basic User can open an offline model-driven app](https://learn.microsoft.com/power-apps/mobile/setup-mobile-offline). An offline canvas app needs a [custom role](https://learn.microsoft.com/power-apps/mobile/canvas-mobile-offline-setup). Give it that role on day one.

## What happened on the phone

On my phone test, a request made offline did not appear in the environment. I did not confirm the cause.

The phone showed the request as synced, with a request number. A Dataverse check straight after found no requests in the environment and no sync errors, and the request wasn't in the other environments in the tenant either. Auditing was off, so there's no history to look at. My other phone results aren't verified either, so I'm not quoting them.

That's the most useful lesson in the build: a sync icon on the phone isn't proof. Check the server.

## Try it on your own app

Open your form or app on a phone. Turn on airplane mode, fill it in, add a photo and save. Turn airplane mode off, wait five minutes with the app open, then look for the record on the server, not just on the phone. Then try opening your form with airplane mode already on.

The architecture, the checks and the limits of this build are in the [case study](/case-studies/offline-site-requisition/).

**When your field app says it synced, how do you know it did?**
