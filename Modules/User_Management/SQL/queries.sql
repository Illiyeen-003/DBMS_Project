USE bloodlink_v2;
SELECT u.full_name,u.role,h.name FROM users u LEFT JOIN hospitals h ON h.id=u.hospital_id;
