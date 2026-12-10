USE bloodlink_v2;
SELECT d.full_name,d.blood_group,MAX(n.donation_date) AS last_donation FROM donors d LEFT JOIN donations n ON n.donor_id=d.id GROUP BY d.id,d.full_name,d.blood_group;
