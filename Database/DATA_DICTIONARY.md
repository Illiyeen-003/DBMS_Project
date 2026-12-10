# BloodLink — Final database reference

Database: `bloodlink_v2` · MySQL/InnoDB · 7 tables, 2 views, 3 triggers.
Based on `Database/database.sql` in the three-role update. The live database was not independently inspected here; use the metadata queries at the end to compare your installation.

## Relational schema

- **HOSPITALS** (id [PK], name, district, phone)
- **USERS** (id [PK], full_name, email [UQ], password_hash, role, hospital_id [FK], active, created_at)
- **DONORS** (id [PK], full_name, blood_group, district, phone, available, created_at, user_id [FK, UQ])
- **BLOOD_COMPATIBILITY** (donor_group [PK part], recipient_group [PK part])
- **BLOOD_REQUESTS** (id [PK], hospital_id [FK], patient_name, blood_group, units_needed, urgency, status, created_at)
- **DONATIONS** (id [PK], donor_id [FK], hospital_id [FK], donation_date)
- **BLOOD_UNITS** (id [PK], hospital_id [FK], blood_group, expiry_date, status, request_id [FK])

PK = primary key; FK = foreign key; UQ = unique. In `blood_compatibility`, the PK is the pair `(donor_group, recipient_group)`.

## Foreign-key relationships

| Parent | Child column | Child → parent | Parent → child |
|---|---|---|---|
| hospitals | users.hospital_id | 0 or 1 | 0 or many |
| users | donors.user_id | 0 or 1 | 0 or 1 |
| donors | donations.donor_id | 1 | 0 or many |
| hospitals | donations.hospital_id | 1 | 0 or many |
| hospitals | blood_requests.hospital_id | 1 | 0 or many |
| hospitals | blood_units.hospital_id | 1 | 0 or many |
| blood_requests | blood_units.request_id | 0 or 1 | 0 or many |

Admin and Donor have no hospital; Hospital (stored as STAFF) must have one. Donor contact records can optionally link to one donor login. Compatibility uses value joins, not FKs.

## Data dictionary

### hospitals

| Column | MySQL type | Key | Column definition / purpose |
|---|---|---|---|
| `id` | `INT` | PK | Unique record ID. AUTO_INCREMENT PRIMARY KEY. |
| `name` | `VARCHAR(100)` | — | Hospital name. NOT NULL. |
| `district` | `VARCHAR(50)` | — | District or area. NOT NULL. |
| `phone` | `VARCHAR(20)` | — | Contact number. NOT NULL. |

Additional table constraints and indexes:
- `UNIQUE (name, district)`

### users

| Column | MySQL type | Key | Column definition / purpose |
|---|---|---|---|
| `id` | `INT` | PK | Unique record ID. AUTO_INCREMENT PRIMARY KEY. |
| `full_name` | `VARCHAR(100)` | — | Name of account holder or donor. NOT NULL. |
| `email` | `VARCHAR(190)` | UQ | Unique login email. NOT NULL UNIQUE. |
| `password_hash` | `VARCHAR(255)` | — | Stored password hash, not plaintext. NOT NULL. |
| `role` | `ENUM('ADMIN','STAFF','DONOR')` | — | Admin, hospital or donor. NOT NULL. |
| `hospital_id` | `INT` | FK | Linked hospital ID. NULL. |
| `active` | `BOOLEAN` | — | Account enabled flag. NOT NULL DEFAULT TRUE. |
| `created_at` | `TIMESTAMP` | — | Creation timestamp. DEFAULT CURRENT_TIMESTAMP. |

Additional table constraints and indexes:
- `FOREIGN KEY (hospital_id) REFERENCES hospitals(id)`
- Role/hospital CHECK: staff requires hospital; admin and donor have no hospital.

### donors

| Column | MySQL type | Key | Column definition / purpose |
|---|---|---|---|
| `id` | `INT` | PK | Unique record ID. AUTO_INCREMENT PRIMARY KEY. |
| `full_name` | `VARCHAR(100)` | — | Name of account holder or donor. NOT NULL. |
| `blood_group` | `VARCHAR(3)` | — | ABO/Rh blood group. NOT NULL. |
| `district` | `VARCHAR(50)` | — | District or area. NOT NULL. |
| `phone` | `VARCHAR(20)` | — | Contact number. NOT NULL. |
| `available` | `BOOLEAN` | — | Donor availability flag. NOT NULL DEFAULT TRUE. |
| `created_at` | `TIMESTAMP` | — | Creation timestamp. DEFAULT CURRENT_TIMESTAMP. |
| `user_id` | `INT` | FK, UQ | Optional linked donor account. NULL UNIQUE. |

Additional table constraints and indexes:
- `FOREIGN KEY (user_id) REFERENCES users(id)`
- `CHECK (blood_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+'))`
- `INDEX idx_donor_search (blood_group, district, available)`

### blood_compatibility

| Column | MySQL type | Key | Column definition / purpose |
|---|---|---|---|
| `donor_group` | `VARCHAR(3)` | PK part | Donor blood group used in matching. NOT NULL. |
| `recipient_group` | `VARCHAR(3)` | PK part | Requested blood group used in matching. NOT NULL. |

Additional table constraints and indexes:
- `PRIMARY KEY (donor_group, recipient_group)`
- `CHECK (donor_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+'))`
- `CHECK (recipient_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+'))`

### blood_requests

| Column | MySQL type | Key | Column definition / purpose |
|---|---|---|---|
| `id` | `INT` | PK | Unique record ID. AUTO_INCREMENT PRIMARY KEY. |
| `hospital_id` | `INT` | FK | Linked hospital ID. NOT NULL. |
| `patient_name` | `VARCHAR(100)` | — | Fictional patient reference; not shared with other hospitals. NOT NULL. |
| `blood_group` | `VARCHAR(3)` | — | ABO/Rh blood group. NOT NULL. |
| `units_needed` | `INT` | — | Requested unit count (1–20). NOT NULL. |
| `urgency` | `ENUM('NORMAL','EMERGENCY')` | — | Normal or emergency. NOT NULL DEFAULT 'NORMAL'. |
| `status` | `ENUM('PENDING','FULFILLED','CANCELLED')` | — | Stored workflow state. NOT NULL DEFAULT 'PENDING'. |
| `created_at` | `TIMESTAMP` | — | Creation timestamp. DEFAULT CURRENT_TIMESTAMP. |

Additional table constraints and indexes:
- `FOREIGN KEY (hospital_id) REFERENCES hospitals(id)`
- `CHECK (blood_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+'))`
- `CHECK (units_needed BETWEEN 1 AND 20)`
- `INDEX idx_request (hospital_id, status, urgency)`

### donations

| Column | MySQL type | Key | Column definition / purpose |
|---|---|---|---|
| `id` | `INT` | PK | Unique record ID. AUTO_INCREMENT PRIMARY KEY. |
| `donor_id` | `INT` | FK | Linked donor ID. NOT NULL. |
| `hospital_id` | `INT` | FK | Linked hospital ID. NOT NULL. |
| `donation_date` | `DATE` | — | Date donation was recorded for. NOT NULL. |

Additional table constraints and indexes:
- `FOREIGN KEY (donor_id) REFERENCES donors(id)`
- `FOREIGN KEY (hospital_id) REFERENCES hospitals(id)`
- `INDEX idx_donation (donor_id, donation_date)`

### blood_units

| Column | MySQL type | Key | Column definition / purpose |
|---|---|---|---|
| `id` | `INT` | PK | Unique record ID. AUTO_INCREMENT PRIMARY KEY. |
| `hospital_id` | `INT` | FK | Linked hospital ID. NOT NULL. |
| `blood_group` | `VARCHAR(3)` | — | ABO/Rh blood group. NOT NULL. |
| `expiry_date` | `DATE` | — | Demo blood unit expiry date. NOT NULL. |
| `status` | `ENUM('AVAILABLE','ISSUED')` | — | Stored workflow state. NOT NULL DEFAULT 'AVAILABLE'. |
| `request_id` | `INT` | FK | Linked request ID when issued. NULL. |

Additional table constraints and indexes:
- `FOREIGN KEY (hospital_id) REFERENCES hospitals(id)`
- `FOREIGN KEY (request_id) REFERENCES blood_requests(id)`
- `CHECK (blood_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+'))`
- CHECK: AVAILABLE requires a NULL request_id; ISSUED requires a non-NULL request_id.
- `INDEX idx_stock (hospital_id, status, blood_group, expiry_date)`

## Views and triggers

| Object | Purpose |
|---|---|
| `eligible_donors` (view) | Available donors with no donation in the last 90 days under the demo rule. |
| `inventory_status` (view) | Derives EXPIRED for available units with expiry date before today. Stored status is AVAILABLE or ISSUED. |
| `check_donation_gap` | BEFORE INSERT: validates date, availability, and demo 90-day interval. |
| `check_donation_edit` | BEFORE UPDATE: rejects invalid changes and interval violations. |
| `protect_donor_group` | BEFORE UPDATE: prevents blood-group changes after donation. |

## Integrity and viva notes

- Blood units are manually entered by their owning hospital and are independent of donations. Issued units are immutable through the application.
- Other foreign keys have the default restrictive delete behavior.
- Fulfillment uses transactions and row locks so stock allocation is all-or-nothing.
- Exact-group stock allocation and the 90-day donor interval are classroom assumptions, not clinical clearance. Use fictional records only.

## Read-only verification

```sql
USE bloodlink_v2;
SHOW FULL TABLES;
SHOW TRIGGERS;
SELECT DISTINCT role FROM users;
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY, COLUMN_DEFAULT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY TABLE_NAME, ORDINAL_POSITION;
```
