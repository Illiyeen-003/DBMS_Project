USE bloodlink_v2;
SELECT * FROM hospitals;
SELECT full_name,blood_group,district FROM donors WHERE available=TRUE ORDER BY full_name;
SELECT * FROM donors WHERE full_name LIKE '%Demo%';
SELECT DISTINCT district FROM donors;
SELECT * FROM blood_requests WHERE urgency='EMERGENCY' AND status='PENDING';
