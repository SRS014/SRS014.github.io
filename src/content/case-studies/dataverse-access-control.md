---
title: "Access control at scale: groups, teams and column security in Dataverse"
summary: "A personal reference build: an access matrix turned into three Dataverse roles on teams, plus column security on contract value. Seven checks passed. The Entra half wasn't built."
pubDate: 2026-12-26
kind: personal
company: "Corvane Facilities (fictional, sample data only)"
role: "Design, decisions and review. Build automated with Claude Code"
tools: ["Dataverse", "Security roles", "Column security", "Dataverse Web API", "Microsoft Entra ID", "Claude Code"]
outcomes:
  - { value: "7 of 7", label: "checks that passed for a test user moved from requester to approver to no access" }
  - { value: "0.4 s", label: "from removing the user from an owner team to their next request being refused. Owner team, not Entra group" }
  - { value: "3", label: "security roles written from one access matrix and given to teams, not to people" }
coverImage: "/projects/dataverse-access-control/requester-role.png"
coverAlt: "The SRS SO Requester security role in the maker portal: User level on the four service order tables."
draft: false
---

## The problem

Every access change at Corvane Facilities is a ticket to a Dataverse admin. Roles are assigned straight to people. Teams are maintained by hand and drift. When someone asks "who can see contract values?", the answer is a spreadsheet someone builds from screenshots.

The question for this case: how should access be granted so it's least privilege, can be reviewed, and is run by the identity process instead of a Dataverse admin?

## Who it's for

Corvane Facilities, a fictional company, with the service order data from [UC3](/case-studies/service-orders-data-model/). The pattern comes from Microsoft's public reference architecture, [Standardize access control for Dataverse with Microsoft Entra security groups](https://learn.microsoft.com/power-platform/architecture/reference-architectures/standardize-dataverse-access-control).

| Persona | Sees | Can't see |
| --- | --- | --- |
| Requester | Their own orders, SLAs and terminations | Anyone else's orders. Contract value, even on their own order |
| Approver | Every order in the business unit, with contract value | Nothing they need is hidden |
| Admin | Everything, and can change contract value | Nothing |

## What was built

In the UC3 solution, `SRSServiceOrders`:

| Piece | What it is |
| --- | --- |
| 3 security roles | SRS SO Requester, SRS SO Approver, SRS SO Admin, written from the access matrix. Each also holds the App Opener privileges and is assigned to the "Corvane Service Orders" app |
| 3 teams | SO Requesters, SO Approvers, SO Admins, each holding one role |
| Column security | Contract value is a secured column. "Contract value readers" (read) goes to approvers, "Contract value editors" (read, update, create) to admins |
| Test script | Moves a test user through the teams and checks what they can do, through the Web API |

**The teams are owner teams, standing in for Entra group teams.** The design maps each Entra security group to a Dataverse Microsoft Entra group team. The groups couldn't be created in this run, so owner teams with the same roles took their place. Everything about the roles and column security is the same. What's missing is the group sync.

## Architecture

![Entra groups map to Dataverse teams, which hold the roles. Approvers also get the column security profile. The groups are dashed because they weren't built.](/projects/dataverse-access-control/architecture.svg)

## How it works

1. **Personas become a matrix, the matrix becomes roles.** Each cell is a table, a privilege and an access level. "Own" is User level, "business unit" is Business Unit level, admin is Organization.
2. **Roles go on teams, never on people.** A person gets access by joining the team. In production that's joining an Entra group, which is what access reviews and HR processes already manage.
3. **One setting makes "own" mean the user's own rows.** On each role, Member's privilege inheritance is "Direct User (Basic) access level and Team privileges". Without it, a team member with User-level access only gets the rows the team owns, not the rows they own themselves. This is Microsoft's recommended setting in the reference architecture, and it's the default for new roles.
4. **Column security sits on top.** Row access says which orders you can open. The column profile says whether contract value comes back at all.
5. **A role has to open the app, too.** Roles made in the admin center include the App Opener privileges by default. Roles made through the Web API don't, so the script copies them from the predefined App Opener role. Each role is also assigned to the app, because a user with only read access to apps can open an app only if they hold one of its roles.

![The SRS SO Requester role: User level on the four tables](/projects/dataverse-access-control/requester-role.png)

![The SRS SO Approver role: Business Unit level on orders, SLAs and terminations; User level on approval tasks](/projects/dataverse-access-control/approver-role.png)

## Key decisions

| | A. Entra groups to group teams | B. Roles on each user, manual teams | C. SharePoint permissions only |
| --- | --- | --- | --- |
| Who changes access | Identity process (group membership) | A Dataverse admin, per ticket | A site owner |
| Access reviews | Entra access reviews on the group | Spreadsheet work | Per site and per item |
| Row security | Yes, from the roles | Yes | Item permissions only |
| Column security | Yes | Yes | No |
| Removal takes effect | Next time the user authenticates (Microsoft) | When the admin gets to it | When the owner gets to it |

**Recommendation: A.** Entra security groups mapped to Dataverse group teams, roles on the teams, and a column security profile for contract value.

**The one condition that would change it:** a handful of users and no identity governance process. Then roles assigned straight to people are simpler, written down as exceptions.

## Test results

The test ran on 26 December 2026 in a Dataverse trial. It used impersonation: my admin account called the Web API with the `CallerObjectId` header set to a second test user, and Consistency set to Strong so permission caches didn't hide changes. Microsoft's docs say the impersonated user's own privileges apply. Evidence is in `use-cases/uc05-access-control/evidence/`.

| # | Step | Result | Evidence |
| --- | --- | --- | --- |
| 1 | 3 roles from the matrix, in the solution | Pass. Exported with the solution, with the App Opener privileges, and assigned to the app | `solution/Roles/`, `AppModule.xml` |
| 2 | 2 Entra groups and 2 group teams | **Not run: needs consent.** Owner teams used as stand-ins | `setup.json` |
| 3 | Column security profile on contract value | Pass. Two profiles exported | `solution/Other/FieldSecurityProfiles.xml` |
| 4 | Test user in Requesters | Pass: created an order and saw only that 1 order. An admin then gave it a contract value (1,234), and the requester still got none back. Reading someone else's order was refused (403). It could read the app's site map, order form and views | `impersonation-test.json` |
| 5 | Test user moved to Approvers | Pass: saw all 6 orders and all 6 contract values | `impersonation-test.json` |
| 6 | Test user removed from both | Pass: refused (403, missing read privilege) 0.4 seconds after removal | `timing.txt`, `impersonation-test.json` |

**What run 1 taught me.** On the first run the requester's create failed: "does not have create permissions to a Contract value secured field". My test was sending a contract value. That's column security doing its job. A requester can't set the value either. I kept the failed run as evidence and ran the test again without that field.

**What the review caught.** Run 2 reported "contract value not returned", but the requester's only order had no contract value at all, so that check proved nothing. A review of the test also found the roles had no App Opener privileges and weren't assigned to the app. Run 3 fixed both: an admin sets a value on the requester's order before the requester reads it, and the roles now carry App Opener and sit on the app. The table above is run 3.

## What it should be worth

Expected, not measured:

- **Fewer access tickets.** A joiner, mover or leaver is a group change in Entra, which the identity team already handles.
- **Reviews in one place.** "Who can see contract values?" is "who's in the approvers group?", not a spreadsheet.
- **Leavers lose access without a Dataverse admin.** Microsoft says a removal from the group applies the next time the user authenticates. I didn't test that path.

## Limits

- **No Entra groups.** My cached sign-in has Group.Read.All, not Group.ReadWrite.All. Creating the groups needs a new consent, and I didn't ask for it unattended. So the Entra half, including group sync and the "next sign-in" timing, isn't tested.
- **No sign-in as the test user.** Impersonation tests the Dataverse privilege model. It doesn't test sign-in, licensing, the app opening or what the screens show. The test user could read the app's site map, form and views through the API, which is what App Opener is for, but nobody opened the app as them.
- **Owner-team removal isn't group removal.** The 0.4 seconds is for removing someone from an owner team. Microsoft's docs say Entra group membership is cached at sign-in and refreshed at the next sign-in, or after 8 hours of continuous sign-in.
- **"Read SLAs on own orders" is approximated.** The requester role reads SLAs they own. Dataverse has no "rows whose parent I own" level, so a real build would cascade ownership from order to SLA, or share. Not built.
- **"Approval tasks assigned to me" is User level.** It works when tasks are assigned to the approver. Not tested with real assignments.
- Built and run with Claude Code from my design. I reviewed the plan and the results.

## What I'd improve

- Grant the Graph consent, create the three groups, turn the teams into Microsoft Entra group teams, and run the test again with a real sign-in.
- Time a group removal for real, both before and after the user signs in again.
- Add cascading ownership from order to SLA, and test it.

## Tools used

Dataverse security roles, teams and column security, the Dataverse Web API with impersonation, Power Platform CLI (`pac`), Claude Code, and Playwright for the screen captures.

## Planning something similar?

Write the matrix first, one row per table and one column per persona, before you open the role editor. The [blog post](/writing/stop-assigning-dataverse-roles-to-people/) covers the one inheritance setting that matters and what happened when the test user was removed.
