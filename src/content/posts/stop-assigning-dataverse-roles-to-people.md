---
title: "Stop assigning Dataverse roles to people: groups, teams and column security"
description: "The safest access change is the one a Dataverse admin never has to make. An access matrix, three roles on teams, one inheritance setting, and a test that removed a user and watched access go."
pubDate: 2026-12-26
category: "Dataverse"
tags: ["Dataverse", "Security", "Microsoft Entra ID", "Architecture", "Solution architect"]
coverImage: "/projects/dataverse-access-control/architecture.svg"
coverAlt: "Entra groups map to Dataverse teams, which hold the security roles and column security."
featured: false
draft: false
---

The safest access change is the one a Dataverse admin never has to make.

## Access by ticket

Picture a company where every access change is a ticket. A new coordinator joins: ticket. Someone moves to approvals: ticket. Someone leaves: ticket, if anyone remembers. Roles sit on each person. Teams were set up by hand two years ago and nobody is sure who's in them.

Then an auditor asks who can see contract values. Someone spends a day building a spreadsheet from screenshots.

I built a version of this for a fictional company, Corvane Facilities, on top of the service order tables from my last case. The pattern comes from Microsoft's reference architecture on standardizing Dataverse access with Entra security groups.

## From personas to privileges

I started with a matrix, not the role editor. One row per table, one column per persona: Requester, Approver, Admin. Each cell is a privilege and a level. "Own" means User level. "Business unit" means Business Unit level. Admin gets Organization.

One row is a column, not a table: contract value. Requesters get nothing, approvers can read it, admins can change it. That's a column security profile, not a role.

The matrix became three roles in the solution. The roles went on teams. No role went on a person.

## The one setting that matters

When a role sits on a team, Dataverse asks how members inherit it. There are two options: "Team privileges only", or "Direct User (Basic) access level and Team privileges".

With the first, a requester with User-level access only sees rows the *team* owns. Their own orders vanish. With the second, they get the role as if it was assigned to them, so "own" means their own rows. Microsoft's reference architecture recommends the second, and it's the default for new roles. It's still worth checking on every role, because the first option fails quietly.

## The test: remove a user and watch access go

I moved a second test user through the teams and checked what they could do through the Web API, using impersonation.

- **As a requester:** they created an order and saw only that one. I gave that order a contract value as admin, and it still didn't come back to them. Opening someone else's order was refused.
- **As an approver:** they saw all six orders, with contract values.
- **Removed from both:** the next request was refused, 0.4 seconds after the removal.

The first run taught me the most. The requester's create failed with "does not have create permissions to a Contract value secured field". My test had sent a contract value. Column security was right and my test was wrong: a requester shouldn't set that value either. I kept that failed run as evidence and ran it again without the field.

## What I couldn't test

The Entra half. My sign-in could read groups but not create them, and I wasn't going to grant a new permission in an unattended run. So the teams in this build are owner teams standing in for Entra group teams.

That matters for the timing. Removing someone from an owner team applied at once. Removing someone from an Entra group is different: Microsoft says the membership is cached when the user signs in, and the change applies the next time they authenticate. That's Microsoft's claim, and testing it with a real group is the next step.

## The takeaway

Write the matrix before you open the role editor. Put roles on teams, teams on groups, and let the identity process own who's in them. Then the access review is a group membership list, not a day of screenshots.

The full write-up, with every check and every limit, is in the [case study](/case-studies/dataverse-access-control/).
