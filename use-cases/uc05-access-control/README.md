# UC5 · Access control at scale: Entra groups, Dataverse teams, column security

**Company:** Corvane Facilities (fictional, the UC3 data). **Scenario:** [Microsoft Learn: standardize Dataverse access control](https://learn.microsoft.com/power-platform/architecture/reference-architectures/standardize-dataverse-access-control). Roles assigned straight to users, hand-maintained teams that drift, and no single place for access reviews.

**Question:** how should access be granted so it's least privilege, auditable, and maintained by identity processes rather than Dataverse admins?

## Decision note (draft)

- **Recommendation:** Entra security groups mapped to Dataverse Microsoft Entra group teams, roles on the teams, and a column security profile for contract value. Access then follows group membership and access reviews; Learn says a removal takes effect the next time the user authenticates.
- **Rejected:** roles on each user plus manual owner teams (every change is a ticket; reviews are spreadsheet work). SharePoint permissions alone (no row or column security on relational data).
- **What would change it:** a handful of users and no identity-governance process. Then direct roles are simpler, written down as exceptions.

## Access matrix

| Table | Requester | Approver | Admin |
| --- | --- | --- | --- |
| Service order | Create, Read, Write: own (Basic) | Read: business unit; Write: business unit (status only via form) | All: organization |
| SLA | Read: own orders | Read, Write: business unit | All: organization |
| Termination request | Create, Read: own | Read, Write: business unit | All: organization |
| Approval task | Read: own | Read, Write: assigned | All: organization |
| Account | Read: organization | Read: organization | All: organization |
| Contract value (column) | No read | Read | Read, Update |

Personas map to: Entra group `CORV-SO-Requesters` → Dataverse group team "SO Requesters" → role `SRS SO Requester`. Same for Approvers and Admins. Team's **member's privilege inheritance** set to *Direct User (Basic) access level and Team privileges*, so "own" means the user's own rows, not the team's.

## Build checklist

| # | Step | Hours | Pass check |
| --- | --- | --- | --- |
| 1 | Write the matrix (above) into 3 security roles in the UC3 solution | 1 | Roles exported in solution |
| 2 | 2 Entra security groups (Requesters, Approvers) in my own tenant; 2 Dataverse Entra group teams with the roles | 0.5 | Teams list shows the groups |
| 3 | Column security profile "Contract value readers" on `srs_contractvalue`, given to the Approvers team | 0.5 | Profile exists |
| 4 | Test user (needs a Power Apps trial licence) in Requesters: sign in, screenshot what they see | 0.5 | Own orders only; contract value hidden |
| 5 | Move test user to Approvers; sign in again | 0.25 | BU orders visible; contract value visible |
| 6 | Remove test user from both groups; sign in again; record how long access took to go | 0.25 | No access; timing recorded |
| 7 | Export solution | 0.25 | Files committed |

Needs admin rights in a tenant I own. If a second user can't get a free Power Apps trial, mark steps 4–6 "not run" and say why.

**Evidence:** `requester-view.png`, `approver-view.png`, `removed-access.png`, `timing.txt`.

## Content

- **Title:** Stop assigning Dataverse roles to people: groups, teams and column security
- **Hook:** The safest access change is the one a Dataverse admin never has to make.
- **Outline:** 1. From personas to privileges: the access matrix. 2. Entra group teams and the one inheritance setting that matters. 3. The test: remove a user from a group and watch access go.

**Review fixes (PR #21, 26 Dec 2026):** each role now starts from the predefined App Opener role's privileges (roles made through the Web API don't get them) and is assigned to UC3's "Corvane Service Orders" app. The test deletes test orders from earlier runs, gives the requester's order a contract value as admin before checking that it's hidden, counts only a 403 privilege refusal as a refusal, checks the requester can read the app's site map, form and views, and always removes the test user from the three teams, even after an error. Run 3: 7 of 7 checks pass (`evidence/impersonation-test.json`, `evidence/access-run3.log`). `solution/` and `evidence/SRSServiceOrders.zip` are a fresh export after run 3.

## Sources

- https://learn.microsoft.com/power-platform/architecture/reference-architectures/standardize-dataverse-access-control
- https://learn.microsoft.com/power-platform/admin/manage-group-teams
- https://learn.microsoft.com/power-platform/admin/security-roles-privileges
- https://learn.microsoft.com/power-platform/admin/wp-security-cds
- https://learn.microsoft.com/power-platform/admin/create-edit-security-role#minimum-privileges-for-common-tasks
- https://learn.microsoft.com/power-apps/maker/model-driven-apps/app-visibility-privileges
