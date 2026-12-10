# BloodLink — Smart Blood Bank & Emergency Donor Network

BloodLink is a database-driven web application for managing donor records, hospital blood stock and inter-hospital blood requests. It is an academic prototype for ICE 3324: Database Management Lab, Department of Information and Communication Engineering, Daffodil International University.

**Course teacher:** Adnan Ibney Faruq (AIF)

## Team

| Member | Student ID | GitHub |
| --- | --- | --- |
| Illiyeen Khan (Leader) | 242-50-003 | [Illiyeen-003](https://github.com/Illiyeen-003) |
| Ruma Akter | 242-50-004 | [Ruha-004](https://github.com/Ruha-004) |
| Sumaiya Islam | 242-50-027 | — |

## Features

- **Admin:** manage hospital and donor accounts, maintain donor records, view network requests and read-only hospital stock.
- **Hospital:** manage own blood stock, search donors, record donations, publish requests and accept requests from other hospitals when sufficient stock is available.
- **Donor:** update own contact details and availability, view matching pending requests and own donation history.
- Hospital stock and donation history are independent. Donor searches support compatibility and district filters; hospital stock allocation uses exact blood-group matching.
- Request fulfillment uses a transaction and row locking to prevent duplicate stock allocation. Public registration is not included.

## Technology stack

HTML5, CSS3, vanilla JavaScript, Node.js (20 or later), Express, MySQL 8, mysql2 and dotenv. No PHP is required.

## Local setup (Windows PowerShell)

Prerequisites: Node.js 20+, npm and a running MySQL 8 server. Open the project folder in VS Code.

```powershell
Copy-Item .env.example .env
notepad .env
```

Set the local MySQL password and connection settings in `.env`. Do not commit this file.

```powershell
npm ci --cache ./.npm-cache --no-audit --no-fund
npm run setup
npm start
```

Open http://localhost:3000. Setup creates the `bloodlink_v2` database and seeds fictional records on a fresh installation. Existing compatible databases are not reset by setup. Local demo account credentials are defined in `Database/seed.js` and are intentionally not displayed on the login page. They are for classroom use only.

Do not run `npm run reset:demo -- --confirm` on a database containing data you wish to retain; it recreates the configured BloodLink demo database. Export a SQL backup before any intentional reset.

## Database design

Seven base tables: `users`, `hospitals`, `donors`, `blood_compatibility`, `blood_requests`, `donations`, `blood_units`.

Two views: `eligible_donors`, `inventory_status`.

Three triggers: `check_donation_gap`, `check_donation_edit`, `protect_donor_group`.

The Hospital role is stored internally as `STAFF`. The compatibility table is a lookup table, not a foreign-key relationship. Issued blood units retain their supplier hospital and request reference.

- [ER diagram](Database/ER_DIAGRAM.md)
- [Visual ER diagram](Database/ER_DIAGRAM.svg)
- [Data dictionary](Database/DATA_DICTIONARY.md)
- [SQL demonstration queries](Database/Queries/)
- [Integrity checks](Database/Queries/10_integrity_checks.sql)

## Project structure

```text
Backend/    Express server
Core/       Database connection, middleware and security
Database/   Schema, SQL examples, setup and seed scripts
Frontend/   Login and application shell
Modules/    Feature-specific frontend, backend and SQL
Shared/     Common CSS and JavaScript utilities
Tests/      Automated tests and test documentation
```

## Testing

```powershell
npm run check
npm test
npm run test:live
```

The live suite creates and removes a temporary test database. See [test report](Tests/TEST_REPORT.md) for the latest reported local results and remaining manual checks.

## Classroom demonstration

1. Sign in as Admin and register a second hospital.
2. Sign in as the requesting hospital and create a blood request.
3. Sign in as the supplying hospital, add sufficient exact-group stock and accept the request.
4. Check that the supplying hospital stock decreases and the request becomes fulfilled.
5. Sign in as Donor and demonstrate profile, availability, matching requests and donation history.

## Repository and safety

[Shared repository](https://github.com/Illiyeen-003/DBMS_Project). Individual contributions are recorded in Git history. Keep `.env`, `node_modules`, `.npm-cache` and `Local_Backups` out of version control.

This is an educational prototype using fictional data only. It is not a clinical blood banking system; clinical screening, crossmatching and physical delivery are outside its scope.
