# Step 7: the same query against two SharePoint lists (written up, not built)

**Question:** all SLAs ending this month for orders I own.

**Lists:** `Service orders` (Title, Customer, Status, Owner as a Person column) and `SLAs` (End date, a lookup column to Service orders).

**How you'd have to do it**

1. A view on `SLAs` can filter `End date` to this month with `[Today]` formulas. Fine so far.
2. "Orders I own" is a column on the *other* list. A SharePoint view can show columns from a lookup's
   target (projected fields), but it can't filter on the target's Person column with `[Me]`.
3. So you either copy the owner onto every SLA (a second Owner column that a flow keeps in step), or
   you query twice: get my order IDs, then get SLAs where the lookup is in that list. In Power Apps, check
   delegation for that second query: a query SharePoint can't delegate only looks at the first rows
   (500 by default, 2,000 at most) and gives no error.

**What breaks as it grows (Microsoft Learn figures)**

- The list view threshold is 5,000 items. A view or query that has to scan more than that is blocked
  unless the filter uses an indexed column first.
- The list view lookup threshold is 12 join operations per query (lookup, person or group columns).
- Neither list enforces that an SLA's order still exists. Deleting an order leaves SLAs pointing at
  nothing, unless you turn on the lookup's restrict-delete option for each lookup by hand.
- Row security is per item permission. Giving "own orders only" means breaking inheritance on every
  item. Microsoft's limits page caps unique security scopes at 50,000 per list and suggests staying
  nearer 5,000.

**In Dataverse** the same question is one FetchXML condition (`this-month`) plus one linked-entity
condition (`eq-userid`), it uses the platform's row security, and the restrict-delete relationship
was created with the schema. See `query-result.json`.

Sources:
- https://learn.microsoft.com/sharepoint/install/software-boundaries-limits-2019#limits-and-boundaries
- https://learn.microsoft.com/troubleshoot/sharepoint/lists-and-libraries/items-exceeds-list-view-threshold
- https://learn.microsoft.com/power-apps/maker/canvas-apps/delegation-overview
