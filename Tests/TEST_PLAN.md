# Final regression checklist

Run `npm run check`, `npm test`, and `npm run test:live`. The live test uses a temporary database and checks both the migration and the current API. Use fictional data for manual tests.

| Screen | Check |
|---|---|
| Login | Admin and Staff can log in and out. No public registration. |
| Dashboard | Counts match donors, pending requests and available stock. |
| Donors | Add/edit/search; only Admin deletes unlinked donors. |
| Hospitals | Admin adds/edits/deletes an unlinked hospital. |
| Find donors | Exact/compatible groups, district filter, unavailable donors excluded. |
| Donations | New donation creates a unit; correction updates it; issued units protected. |
| Blood requests | Create/edit/cancel; fulfill using own hospital stock; insufficient stock rejected. |
| Inventory | Available/issued/expired labels and counts match donations and requests. |
| Manage staff | Admin manages staff accounts; Staff cannot access this page or API. |
| My profile | Update own information and password. |

Check that edits persist after refreshing. Do not delete existing donation or fulfillment history to test deletion. Use a disposable unlinked record instead.
