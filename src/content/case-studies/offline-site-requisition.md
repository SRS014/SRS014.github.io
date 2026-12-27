---
title: "Site requests with no signal: canvas, model-driven and Forms"
summary: "A personal reference build: an installer needs to raise a material request where the phone has no signal. Five Power Platform approaches compared, three built, and an open finding from the phone test."
pubDate: 2026-12-19
kind: personal
company: "Northlift (fictional, sample data only)"
role: "Design, decisions and review. Build automated with Claude Code"
tools: ["Power Apps", "Dataverse", "Power Apps mobile offline", "Microsoft Forms", "SharePoint", "Claude Code", "Playwright"]
outcomes:
  - { value: "1 of 4", label: "Forms tests with the network cut where the answers went through by themselves. Desktop browser, not a phone" }
  - { value: "0 of 1", label: "photos picked with no signal that reached Forms. No warning was shown. Same desktop test" }
  - { value: "3 of 5", label: "approaches built and compared side by side: canvas app, model-driven app, and Forms with a SharePoint list" }
video:
  src: "/projects/offline-site-requisition/offline-requests-demo.mp4"
  poster: "/projects/offline-site-requisition/offline-requests-demo-poster.jpg"
  captions: "/projects/offline-site-requisition/offline-requests-demo.vtt"
  title: "Real captures from the build: the canvas screens, the model-driven offline setting and the Forms tests with the network cut. No sound. Sample data throughout."
  note: "The Forms tests ran in a desktop browser, not on a phone. No phone screens are shown, because the phone results aren't verified."
coverImage: "/projects/offline-site-requisition/cover.png"
coverAlt: "Site requests with no signal: the canvas app's new request screen, next to the title."
draft: false
---

## The problem

An installer is fitting a lift at a site called Riverside Tower. The guide rail brackets in the delivery are the wrong size, and the crew can't carry on without the right ones. The installer needs to send a replacement request now, with a photo. They're in a concrete lift shaft, and the phone has no signal.

If the request waits until they get back to the site office, the crew loses half a day.

## Who it's for

Northlift, a fictional elevator installer. Every site, person, material code and request here is sample data. The scenario follows Microsoft's public reference architecture, [Modernize frontline applications with Power Platform](https://learn.microsoft.com/power-platform/architecture/reference-architectures/modernize-frontline-applications), where installers report wrong, missing or damaged materials from site, even when offline.

| Need | Why |
| --- | --- |
| Save the request with no signal | Lift shafts and basements often have no coverage |
| Send it on its own when the signal comes back | Installers won't remember to resend |
| Keep a photo with it | The approver has to see the part |
| The approver decides in a browser and gives a reason for a rejection | The installer must know why |

## What was built

Five approaches, compared on one problem:

| # | Approach | State |
| --- | --- | --- |
| A1 | Canvas app + Dataverse mobile offline | Built and published, with its own offline profile |
| A2 | Model-driven app + Dataverse mobile offline | Built and published, with its own offline profile |
| A3 | Microsoft Forms + SharePoint list | Form, site and list built. The flow between them wasn't |
| A4 | Code app with its own offline layer | Scaffold only, not run |
| A5 | Native mobile app (preview) | Plan only |

A1 and A2 share one Dataverse data model, the same security roles and the same test scripts, so the comparison is fair. A3 is the baseline: what "just use what we already have" gives you.

Claude Code built the apps, the scripts and the tests through the Power Apps tools, and ran the desktop and Dataverse checks. I designed the build and reviewed it.

## Architecture

[![Architecture: the installer's phone saves the request to a local store with an ID made on the phone. It syncs with Dataverse every five minutes while online. The server gives the request its number. The approver decides in a browser. The phone picks up the decision at the next sync. Microsoft Forms is the baseline and needs signal to open and submit.](/projects/offline-site-requisition/architecture.svg)](/projects/offline-site-requisition/architecture.svg)

## How it works

1. **The installer saves the request in the Power Apps mobile app.** It goes into a local store on the phone, with an ID made on the phone.
2. **The phone syncs when there's signal.** Power Apps [syncs every five minutes while online](https://learn.microsoft.com/power-apps/mobile/canvas-mobile-offline-working), with the app open and the screen unlocked.
3. **The server gives the request its number.** In a Dataverse check, a sample request got SR-001001 from the server the moment it was created.
4. **The approver decides in a browser,** never in the offline app.
5. **The phone picks up the decision** at the next sync.

This is the installer's new request screen in the canvas app (A1), captured in Power Apps Studio:

![The canvas app's New request screen: what's wrong, material from the catalogue or typed, quantity, crew waiting, site, description, and a button to take or add a photo.](/projects/offline-site-requisition/canvas-new-request.png)

And this is the model-driven app (A2) with offline turned on and its profile selected:

![The model-driven app's settings: Can be used offline is set to Yes, and the offline profile is NL Installer MDA Offline.](/projects/offline-site-requisition/mda-offline-setting.png)

## Key decisions

### 1. Dataverse, because offline needs it

Offline canvas apps [don't support non-Dataverse connectors such as SharePoint, and don't run flows offline](https://learn.microsoft.com/power-apps/mobile/limitations-canvas-apps). Offline also works only in the Power Apps mobile app: a canvas app in a browser [can't run offline, even on a phone](https://learn.microsoft.com/power-apps/maker/canvas-apps/offline-apps). So A1 and A2 keep the request in Dataverse.

### 2. An ID made on the phone

The request number doesn't exist until the request reaches the server. So the phone makes its own ID (Client Reference), and an alternate key on that column is there to stop a retried upload creating a second copy.

### 3. Approvers stay online

An [offline-first app reads from the phone's copy](https://learn.microsoft.com/power-apps/mobile/mobile-offline-overview) even when it's online, so an approver using it could see an old queue. The offline profile downloads only the installer's own requests, and approvers use the browser.

### 4. Roles from day one

A [Basic User can open an offline model-driven app](https://learn.microsoft.com/power-apps/mobile/setup-mobile-offline), but an offline canvas app [needs a custom role](https://learn.microsoft.com/power-apps/mobile/canvas-mobile-offline-setup). The installer has Basic User plus an NL Installer role, and the approver has an NL Supply Approver role.

## Test results

### Desktop and Dataverse checks (verified)

| Check | Result |
| --- | --- |
| Tables enabled for offline | Site Request, Site, Material and Staff Profile: all on |
| Offline profiles | Both published on 8 December |
| Model-driven app offline setting | On, with the NL Installer MDA Offline profile |
| Security roles | Installer: Basic User and NL Installer. Approver: Basic User, NL Supply Approver and System Administrator |
| Request number from the server | A sample request got SR-001001 on creation, then was deleted |
| Requests in the environment after my phone test | 0, and 0 sync errors |

### A3: Microsoft Forms (desktop browser, not a phone)

Claude Code ran these on 19 December 2026 with Playwright, in a desktop browser with a phone-sized window. The test tool cut the network, which acts like airplane mode for the page. **It isn't a phone**, so phone results may differ.

| Test | What happened |
| --- | --- |
| Online submit with a photo | Pass |
| Submit during a 40-second drop | The answers went through by themselves when the network came back. **The photo was lost, with no warning** |
| Submit during a 3-minute drop | "Some of your changes were not saved" after about 90 seconds. Not resent within a minute of reconnecting. Pressing Submit again worked |
| Open the form with no signal | Blank page |
| Close the tab with no signal, reopen online | The answers came back as a draft, not sent |

![Microsoft Forms after about 90 seconds with no network: Some of your changes were not saved. Please check your network connection or try again later.](/projects/offline-site-requisition/F2b-offline-90s-not-saved.png)

Forms doesn't keep a request for later. It survives a short drop only if the tab stays open, and a photo picked offline is gone.

### On the phone (not verified)

On my phone test, a request made offline did not appear in the environment. I did not confirm the cause.

The phone showed the request as synced, with a request number. But the Dataverse check found no requests in Northlift Trial and no sync errors. It also isn't in the other two environments in the same tenant. Auditing is off, so a deleted row would leave no trace.

My notes from the earlier phone steps (first sync, the installer form, saving offline, the material check and a force-close) all say pass, but nothing else checked them, so they stay not verified. So does whether the installer's licence works for offline.

### Not run

- **Rejecting a request** (with and without a comment) in either app. The rejection steps are in both test scripts. The desktop check in the model-driven app stopped when the Dataverse web client asked for the password again, and it wasn't bypassed.
- **Forcing a sync error.** It needs a temporary server-side change to the table.
- **The approval notification.** It needs the approval flow, which wasn't built.
- **Forms on a phone,** with the phone camera.

## What it should be worth

This is the scenario's expected value, not a result. Nothing here was measured, and there's no real company behind it.

- Requests raised at the moment the problem is found, not hours later at the site office.
- Fewer requests without a photo, because the photo is saved with the request.
- Fewer "did you get my request?" calls, because the installer sees the decision on the phone.

To prove any of it, I'd compare the time from finding a problem to the approver's decision before and after.

## Limits

- Phone results aren't verified, and the open finding above has no confirmed cause.
- No flows were built. The automated flow builder needed the Azure CLI, which isn't installed. Approvers decide on the form.
- It runs in a trial environment created on 7 December 2026. It expires about 6 January 2027, 30 days later. That date wasn't confirmed in the admin center. The solution and the sample data are exported.
- A4 and A5 weren't built. Code app offline support isn't documented on Microsoft Learn, and native apps are a preview feature that [Microsoft says isn't meant for production](https://learn.microsoft.com/power-apps/mobile/native-apps/overview).
- No prices are quoted. Licensing for offline wasn't verified.

## Status: closed

I closed this build on 26 December 2026 without the phone retest. The trial environment ends in early January, and the decision this case study set out to make was already clear: offline capture belongs in Dataverse, not Forms. The open phone finding above stays open and is reported as it is.

## What I'd improve

- Find out why the phone's request didn't reach the environment: turn on auditing, repeat the test, and compare the phone's environment with the server.
- Run the rejection tests in both apps.
- Build the approval flow, then test the notification.
- Repeat the Forms tests on a phone.

## Tools used

Dataverse, Power Apps (canvas and model-driven), the Power Apps mobile app, Microsoft Forms and SharePoint. Claude Code with the canvas authoring plugin built the apps, Node.js scripts set up and checked Dataverse, and Playwright ran the browser tests.

## Planning something similar?

Start with the phone: save one request in airplane mode, turn the signal back on, then look for it on the server, not just on the phone. The [blog post](/writing/offline-site-requests-no-signal/) walks through what Forms did with no signal and why the data has to live in Dataverse.
