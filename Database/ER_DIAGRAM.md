# BloodLink 2.0 ER diagram

```mermaid
erDiagram
 HOSPITALS o|--o{ USERS : employs
 USERS o|--o| DONORS : links
 DONORS ||--o{ DONATIONS : makes
 HOSPITALS ||--o{ DONATIONS : records
 HOSPITALS ||--o{ BLOOD_REQUESTS : creates
 HOSPITALS ||--o{ BLOOD_UNITS : stores
 BLOOD_REQUESTS o|--o{ BLOOD_UNITS : receives
 HOSPITALS {
 int id PK
 string name
 string district
 string phone
 }
 USERS {
 int id PK
 string full_name
 string email UK
 string password_hash
 string role
 int hospital_id FK
 boolean active
 datetime created_at
 }
 DONORS {
 int id PK
 string full_name
 string blood_group
 string district
 string phone
 boolean available
 datetime created_at
 int user_id FK,UK
 }
 BLOOD_REQUESTS {
 int id PK
 int hospital_id FK
 string patient_name
 string blood_group
 int units_needed
 string urgency
 string status
 datetime created_at
 }
 DONATIONS {
 int id PK
 int donor_id FK
 int hospital_id FK
 date donation_date
 }
 BLOOD_UNITS {
 int id PK
 int hospital_id FK
 string blood_group
 date expiry_date
 string status
 int request_id FK
 }
 BLOOD_COMPATIBILITY {
 string donor_group PK
 string recipient_group PK
 }
```

`blood_compatibility` is a lookup table with a composite primary key for donor searches only. It is not a foreign-key relationship. Blood units are hospital-owned stock, independent of donations. `blood_requests.hospital_id` identifies the requester; `blood_units.hospital_id` identifies the supplier, and `request_id` links an issued unit to a fulfilled request. Admin and Donor accounts have no hospital; Hospital accounts use the internal STAFF role. Donor profiles may link to one donor account through a unique optional foreign key.

[Open visual ER diagram](ER_DIAGRAM.svg) | [Data dictionary](DATA_DICTIONARY.md).
