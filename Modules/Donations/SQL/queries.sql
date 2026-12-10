USE bloodlink_v2;
SELECT d.full_name,n.donation_date,h.name FROM donations n JOIN donors d ON n.donor_id=d.id JOIN hospitals h ON n.hospital_id=h.id;
