# BloodLink — Local test report

## Latest reported Windows run (10 December 2026)

These results are transcribed from the terminal output supplied by the project team. They are not a new independent test run.

| Command | Result |
| --- | --- |
| `npm run check` | 41 JavaScript files passed syntax checks |
| `npm test` | 21 tests passed; 0 failed, 0 skipped |
| `npm run test:live` | 11 live MySQL workflow groups passed |

## Live workflow coverage

1. Fresh three-role demo setup and idempotent seed.
2. Three logins, donor profile privacy and permissions.
3. Hospital account registration.
4. Donor CRUD, search and Admin account creation.
5. Donation records independent of stock.
6. Hospital-scoped stock CRUD and Admin read-only access.
7. Network visibility, privacy, ownership and insufficient stock.
8. Cross-hospital acceptance and issued-history protection.
9. Concurrent allocation protection.
10. Request editing, cancellation and deletion.
11. Dashboard stock consistency.

The temporary database was reported removed successfully. These tests establish the tested behavior, not a guarantee of absence of defects.

## Remaining manual verification

Before submission, team members should demonstrate all three logins in the browser, a full inter-hospital request and supply workflow, and donor profile updates. Verify the integrity-check SQL in MySQL Workbench. Record any observed failures and corrections; do not mark these browser or SQL checks passed without executing them.
