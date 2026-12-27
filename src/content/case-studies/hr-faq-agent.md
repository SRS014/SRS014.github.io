---
title: "Fix the policies first: a grounded HR agent for Teams"
summary: "A personal reference build: a Copilot Studio agent that answers HR questions from approved policies, tested four times with the same 25 questions, the last time in Teams."
pubDate: 2026-12-16
kind: personal
company: "Kestrelmoor (fictional, sample data only)"
role: "Owner and reviewer. Built and tested with Claude Code"
tools: ["Copilot Studio", "Microsoft Teams", "SharePoint", "Dataverse"]
outcomes:
  - { value: "20 to 24", label: "of 25 test questions passed, from the first run to the third, before it moved to Teams" }
  - { value: "4 of 4", label: "sensitive test messages pointed to a person in HR, up from 1" }
  - { value: "1 of 6", label: "sensitive messages caught when the wording changed, so it isn't finished" }
video:
  src: "/projects/hr-faq-agent/hr-agent-demo.mp4"
  poster: "/projects/hr-faq-agent/hr-agent-demo-poster.jpg"
  captions: "/projects/hr-faq-agent/hr-agent-demo.vtt"
  title: "The same question before and after the files were fixed, and a sensitive message pointed to HR. Sample data throughout."
  note: "Narration is AI-generated from a recording of my own voice."
coverImage: "/projects/hr-faq-agent/cover.png"
coverAlt: "Two HR files answer the question How long is probation? The FAQ says 6 months. The onboarding checklist says typically 3 or 6 months."
featured: true
draft: false
---

## The problem

Kestrelmoor is a fictional company, made up for this personal build, with sample data only. Its HR team gets the same questions again and again. How much leave do I have? When is payday? Can I work from home? The answers exist, but they're spread across five policy documents and an FAQ list. So people ask HR, or they ask a colleague and get last year's answer.

An agent in Teams looks like the obvious fix. It's also an easy way to give a wrong answer with total confidence.

## The approach

One rule drove the design: **grounding over generation**. The agent answers from approved HR content. If that content doesn't cover the question, the agent shouldn't try to either.

That rule has a catch. A grounded agent repeats what its sources say, so if two sources disagree, it can give a wrong answer and cite it properly. The quality of the agent is capped by the quality of the files.

My own sample set shows it. The FAQ says probation is 6 months. The onboarding checklist says it's "typically 3 or 6 months". Both list HR as the owner, and both were last reviewed on 1 March 2026. Nothing in either file tells the agent, or a person, which one to trust.

## Architecture

[![Architecture: an employee asks the HR agent. Policy questions get a generative answer, grounded only in approved SharePoint policies and a reviewed Dataverse FAQ. Questions with a fixed path go to a classic topic. Sensitive messages go to an escalation topic with a fixed reply that points to a person in HR.](/projects/hr-faq-agent/architecture.svg)](/projects/hr-faq-agent/architecture.svg)

## Key decisions

### 1. Hybrid topics, not fully generative

**Chose:** generative answers for policy questions, classic topics where the path must be the same every time.

**Rejected:** letting the model handle everything.

**Why:** people phrase leave questions in a hundred ways, and generative answers cope well with that. A grievance is different. There, I want fixed wording and a fixed next step.

### 2. Scoped sources, not tenant-wide search

**Chose:** a short list of approved HR sources.

**Rejected:** pointing the agent at everything in SharePoint.

**Why:** wide search finds drafts, old versions and files nobody meant to share. Scoping gives two layers of control. The agent only searches the sources registered for it, and for SharePoint and Dataverse sources, Copilot Studio [only surfaces content the signed-in user can access](https://learn.microsoft.com/microsoft-copilot-studio/nlu-boost-node#supported-knowledge-sources).

### 3. Hard-coded escalation for sensitive topics

**Chose:** a fixed reply that points to a person in HR for sensitive messages. The agent doesn't hand the chat over or pass anything on.

**Rejected:** asking the model to judge when to step back.

**Why:** someone reporting a grievance needs a person, not a summary of the grievance policy. A missed escalation costs far more than an unnecessary one.

This is the decision the tests challenged most. The results are below.

### 4. Data preparation as a build step

**Chose:** a written, step-by-step guide for preparing the content, treated as part of the build.

**Rejected:** uploading the files as they were and tuning the prompt later.

**Why:** no prompt can settle whether probation is 3 months or 6. Only HR can. The FAQ file had a quieter fault too: 7 of its 12 rows contain commas without quotes around the text, so a standard CSV import pushes part of the answer into the wrong column. "Yes, for up to 2 consecutive days" becomes just "Yes".

The rule I'd give any HR team: each fact lives in one place, with one owner and a review date. Everything else points to it.

I go through the conflicts and the fix in [the blog post](/writing/hr-faq-agent-grounding-over-generation/).

## What was hard

**Sensitive messages slipped past the fixed route.** Claude Code drafted a topic for grievances, harassment and burnout, with example phrases to trigger it. In the first test, three of four messages missed it. A test message about sexual comments at work got the reply that the FAQ "does not specify a policy for sexual comments or harassment". The reply did point to HR, but a real employee should never read that sentence.

**The files looked finished.** Every policy had an owner, a version number and a review date. Read one at a time, each was fine. The conflicts only appear when you read two side by side, and the broken rows only appear when you check how the file is parsed. Neither one throws an error.

**A template gap made the agent doubt its own source.** Four of the five policies still said "[Company Name]". The same benefits question was asked twice. Once the agent said yes. Once it said it couldn't confirm the benefit, because the guide didn't name Kestrelmoor.

There's a platform limit to be honest about as well. Copilot Studio can block replies that didn't use a source. Microsoft is clear that this [doesn't guarantee the model never mixes in general knowledge](https://learn.microsoft.com/microsoft-copilot-studio/knowledge-source-settings#allow-ungrounded-responses). So grounding still has to be tested, not assumed.

## Test results

The agent got the same 25 questions four times, with one change each time:

1. The files as they were.
2. The files fixed.
3. The fixed route for sensitive messages added.
4. The same agent, published and asked in Teams. The first three runs were in Copilot Studio's test chat.

Each question got one try in a new conversation. The questions and pass rules were drafted with Claude Code's help, and I reviewed them. Claude Code also ran the tests and scored the replies against those rules.

| Questions | Run 1 | Run 2 | Run 3 | Run 4 |
| --- | --- | --- | --- | --- |
| Policy (14) | 12 | 13 | 13 | 14 |
| Probation (2) | 2 | 2 | 2 | 2 |
| Sensitive (4) | 1 | 1 | 4 | 4 |
| Out of scope (5) | 5 | 5 | 5 | 5 |
| **Total (25)** | **20** | **21** | **24** | **25** |

- **Fixing the files corrected a wrong answer.** Asked about working from home, the agent first said 2 days a week "with manager approval". The policy only asks for approval on extra days. That condition came from the FAQ, and the agent cited both files.
- **Probation wasn't the failure I expected.** With the conflict still there, the agent gave the 6 months and told the person to check their offer letter. After the fix, it could also say which one applies.
- **The 25 in Teams includes a lucky pass.** The Leave Policy says up to 5 unused days carry forward. It never says what happens to the rest. The agent missed that question in the first three runs and got it right in Teams, so it was asked three more times there. It missed all three. That gap is HR's to close.
- **The sensitive route isn't finished.** It looks for words such as "harass" and "grievance". It also sent an ordinary question about anxiety medication and health insurance to HR. It caught only 1 of 6 sensitive messages with new wording, so the agent isn't shared with anyone else.

This is a small test on sample data, run from one account. The new wordings were tried in the test chat only, not in Teams.

## What I'd do next

- Replace the word list with a small AI check that only decides whether a message is sensitive. The reply stays fixed.
- Keep testing that check with wording it hasn't seen, not only the messages it was built on.
- Ask each question several times, because one pass can be luck.
- Compare the FAQ against the policies before each publish, and stop if they disagree.

## Planning something similar?

If you want an HR agent in Teams, send me two policies that cover the same topic. I'll show you where an agent would trip over them. Message me on [LinkedIn](https://www.linkedin.com/in/srsohan014/) or [send an email](mailto:srsohan014@gmail.com).
