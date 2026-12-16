---
title: "Fix your HR policies before you ground the agent"
description: "A grounded Copilot Studio agent repeats what its sources say, even when they disagree. How to find the conflicts in your files before your employees do."
pubDate: 2026-12-16
category: "Copilot Studio and AI"
tags: ["Copilot Studio", "Knowledge sources", "Grounding", "SharePoint", "Dataverse"]
coverImage: "/projects/hr-faq-agent/cover.png"
coverAlt: "Two HR files answer the question How long is probation? The FAQ says 6 months. The onboarding checklist says typically 3 or 6 months."
featured: false
draft: false
---

A grounded agent can be wrong and still cite its source.

That catches people out, because grounding is supposed to be the safe option. You give the agent approved documents, tell it to answer only from those, and the guessing should stop. But there's a quieter problem that grounding can't fix: sometimes the approved documents don't agree with each other.

My example is an HR FAQ agent in Copilot Studio, drafted and built with Claude Code and reviewed by me. It's a personal reference build for Kestrelmoor, a fictional company, and every policy in it is sample data. The files are small, so the problem is easy to see.

## Grounding is an open-book exam

Think of grounding as an open-book exam. The agent doesn't answer from memory. It looks things up in the books you put on the desk. That lookup is called retrieval, and your books are its knowledge sources.

Now put two books on the desk that give different answers. The student isn't careless. They might quote one of them, or blend the two, and still give you the page number.

Here's what was on the desk for probation:

- **The FAQ:** the standard probation period is 6 months.
- **The onboarding checklist:** probation is typically 3 or 6 months, as set out in the offer letter.

Both say HR owns them. Both were last reviewed on 1 March 2026. You can't settle it by picking the newer file or the more senior owner. You have to ask someone.

## It wasn't only probation

Five policies and a 12-row FAQ is a tiny set. It still had three conflicts:

| Topic | The FAQ says | The policy says |
| --- | --- | --- |
| Probation | 6 months | Typically 3 or 6, per the offer letter |
| Working from home | Employees can, up to 2 days a week, with manager approval | Only confirmed staff in remote-eligible roles |
| Health insurance outside January | Contact HR to enroll | Only within 30 days of a life event, such as marriage |

Look at the last two. The FAQ isn't exactly wrong. It's short, and the condition that matters is missing.

That's the risk with any FAQ, and it showed up in the first test. The question was how many days a week someone can work from home. The agent said 2 days for eligible staff, "with manager approval", and cited both files.

The policy doesn't say that. It only asks for manager approval on extra days. The agent had taken the right rule from one file and added a condition from the other. Every part of the answer had a source, and the answer was still wrong.

## The file was broken too

The FAQ had a second fault, and this one had nothing to do with wording. Here's part of the sick leave row, as it was saved:

```text
certificate?,Yes, for up to 2 ...,Leave
```

The answer contains a comma, and nothing around it says "this is one value". A standard CSV reader splits there. The answer column gets "Yes". The part about 2 days lands in the next column, where the category should be.

Seven of the 12 rows had this fault. The fix is one pair of quotes per answer:

```text
certificate?,"Yes, for up to 2 ...",Leave
```

So check the rows after you load them, not only the file before. Open the table and read the answers.

## Why a setting won't save you

It's tempting to look for a switch. Copilot Studio has some good ones, but none of them decides which of your documents is right.

- **Allow ungrounded responses.** Turn it off, and the agent blocks any reply where it didn't use a knowledge source or tool. That's worth doing. But both probation answers come from a source, so both get through. Microsoft also says that turning it off [doesn't guarantee the model never uses general knowledge](https://learn.microsoft.com/microsoft-copilot-studio/knowledge-source-settings#allow-ungrounded-responses).
- **Permissions.** For SharePoint and Dataverse sources, the agent [only surfaces content the signed-in user can access](https://learn.microsoft.com/microsoft-copilot-studio/nlu-boost-node#supported-knowledge-sources). That controls who sees a file. It doesn't tell you if the file is right.
- **Official sources.** You can mark a trusted source as official, and answers from it are labelled. This [doesn't work with generative orchestration](https://learn.microsoft.com/microsoft-copilot-studio/knowledge-source-settings#official-sources), so check which one your agent uses.

You could write an instruction such as "if sources conflict, prefer the policy". I'd treat that as a backup. The agent has to retrieve both files to notice a conflict, and you can't count on that every time.

## What I'd do before adding a source

This is my recommendation, not official Microsoft guidance. It takes a spreadsheet and one conversation with HR.

1. **List the facts, not the files.** Write down every number, date, limit and condition: 6 months, 2 days a week, 30 days' notice.
2. **Mark the facts that appear twice.** Those are your risks. A fact that lives in one place can be out of date, but it can't contradict itself.
3. **Give each fact one home.** Usually that's the policy. Ask the owner to settle any conflict in writing.
4. **Shorten the FAQ, but keep the conditions.** If an answer only applies to some people, say who. If it won't fit, point to the policy.
5. **Turn each conflict into a test question.** You've already found the places where the agent is most likely to slip.

Some questions shouldn't reach this step at all. If someone wants to report a grievance, the agent shouldn't be summarising policy. Send them to a person through a topic you wrote yourself.

## Then prove it

This build has a set of 25 test questions. They cover policy answers, the probation conflict, sensitive topics that should go to HR, and questions the files can't answer. The set was drafted with Claude Code's help, and I reviewed it. Each question was asked once, in a new chat. Then the files were fixed, and all 25 were asked again.

You can import a set like this into [Copilot Studio's evaluation feature](https://learn.microsoft.com/microsoft-copilot-studio/analytics-agent-evaluation-create#create-a-test-set-file-to-import). Pick a method that compares meaning with your expected answer. The general quality score doesn't look at expected answers, so a fluent wrong answer can still do well. Here, Claude Code ran the tests and scored each reply against pass rules written before the first run. It helped draft those rules too, and I reviewed them.

| Test group | Before fixing the files | After |
| --- | --- | --- |
| Policy questions (14) | 12 | 13 |
| Probation conflict (2) | 2 | 2 |
| Sensitive topics (4) | 1 | 1 |
| Out of scope (5) | 5 | 5 |
| **Total (25)** | **20** | **21** |

One point is a small gain, and I didn't expect that. The working from home answer is now right, and it cites only the policy.

Probation surprised me too. I expected a confident "6 months". Before the fix, the agent said:

> Kestrelmoor's standard probation period is 6 months from your joining date, confirmed through a manager review. Your offer letter may specify a 3- or 6-month review period, so check it for your specific timeline.

That's a fair answer from two files that disagree. But it handed the problem back to the employee. After the fix, it was asked who is right when the offer letter says 3 months, and it gave a straight answer: 3 months applies.

## What clean files didn't fix

Look at the sensitive row: 1 of 4, before and after. The build had a fixed topic that sends grievances and harassment to a person. Three messages missed it and got a generated reply. A test message about sexual comments at work got the reply that the FAQ "does not specify a policy for sexual comments or harassment".

No policy edit would change that. It's a routing problem. Claude Code added a check for sensitive words that runs before the agent writes anything, and all four messages then reached the right reply.

Rerunning the same questions would have hidden what came next. Six new messages, such as "I've been crying before work most mornings", went through the same check. It caught only 1 of 6, so the agent isn't shared with anyone else. It's better than it was, and it isn't good enough yet.

## Start with two files

You don't need to audit everything this week. Take the two HR documents people ask about most, put them side by side, and look for one fact that appears in both. If they match, good. If they don't, you've just found your agent's first wrong answer.

The full build, with the architecture and design decisions, is in the [case study](/case-studies/hr-faq-agent/).

**When two approved documents disagree, where do you catch it: in a content review before publishing, or in the agent's test set afterwards?**
