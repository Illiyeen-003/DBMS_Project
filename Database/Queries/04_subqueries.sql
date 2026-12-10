USE bloodlink_v2;
SELECT full_name FROM donors WHERE id IN (SELECT donor_id FROM donations);
SELECT * FROM blood_requests WHERE units_needed>(SELECT AVG(units_needed) FROM blood_requests);
SELECT full_name FROM donors d WHERE NOT EXISTS (SELECT 1 FROM donations n WHERE n.donor_id=d.id);
SELECT d.full_name,(SELECT MAX(n.donation_date) FROM donations n WHERE n.donor_id=d.id) AS last_donation FROM donors d;
