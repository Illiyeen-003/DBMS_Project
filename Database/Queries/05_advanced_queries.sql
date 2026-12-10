USE bloodlink_v2;
SELECT d.full_name,d.blood_group,d.district FROM eligible_donors d
JOIN blood_compatibility c ON c.donor_group=d.blood_group
WHERE c.recipient_group='A+' AND LOCATE('dhaka', LOWER(d.district)) > 0 ORDER BY d.full_name;
SELECT h.name,COUNT(u.id) AS available_units FROM hospitals h
LEFT JOIN inventory_status u ON u.hospital_id=h.id AND u.display_status='AVAILABLE'
GROUP BY h.id,h.name ORDER BY available_units DESC;
SELECT r.id,r.units_needed,COUNT(u.id) AS issued FROM blood_requests r LEFT JOIN blood_units u ON u.request_id=r.id
GROUP BY r.id,r.units_needed,r.status HAVING r.status='FULFILLED' AND COUNT(u.id)<>r.units_needed;
