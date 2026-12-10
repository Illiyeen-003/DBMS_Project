USE bloodlink_v2;
SELECT n.id,d.full_name,h.name,n.donation_date
FROM donations n INNER JOIN donors d ON n.donor_id=d.id INNER JOIN hospitals h ON n.hospital_id=h.id;
SELECT d.full_name,n.donation_date FROM donors d LEFT JOIN donations n ON d.id=n.donor_id;
SELECT r.id,h.name FROM blood_requests r RIGHT JOIN hospitals h ON r.hospital_id=h.id;
