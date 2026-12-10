

USE bloodlink_v2;

-- Check registered user roles
SELECT role, COUNT(*) AS total_users
FROM users
GROUP BY role;

-- Check donor account relationships
SELECT d.id, d.full_name
FROM donors d
JOIN users u ON d.user_id = u.id
WHERE u.role <> 'DONOR';

-- Check fulfilled request quantities
SELECT r.id, r.units_needed,
       COUNT(b.id) AS supplied_units
FROM blood_requests r
LEFT JOIN blood_units b ON r.id = b.request_id
WHERE r.status = 'FULFILLED'
GROUP BY r.id, r.units_needed
HAVING COUNT(b.id) <> r.units_needed;

-- Check incorrect blood group allocation
SELECT r.id, r.blood_group AS requested,
       b.blood_group AS supplied
FROM blood_requests r
JOIN blood_units b ON r.id = b.request_id
WHERE r.blood_group <> b.blood_group;

-- Check hospital self-allocation
SELECT r.id, r.hospital_id
FROM blood_requests r
JOIN blood_units b ON r.id = b.request_id
WHERE r.hospital_id = b.hospital_id;