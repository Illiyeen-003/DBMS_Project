USE bloodlink_v2;
SELECT d.full_name, d.blood_group, d.district, d.phone
FROM eligible_donors d
JOIN blood_compatibility c ON c.donor_group = d.blood_group
WHERE c.recipient_group = 'A+'
  AND LOCATE('dhaka', LOWER(d.district)) > 0
ORDER BY d.full_name;
