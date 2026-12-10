USE bloodlink_v2;
SELECT r.id, h.name AS requesting_hospital, s.name AS supplying_hospital, r.blood_group, COUNT(u.id) AS issued_units
FROM blood_requests r JOIN hospitals h ON r.hospital_id=h.id
LEFT JOIN blood_units u ON u.request_id=r.id
LEFT JOIN hospitals s ON s.id=u.hospital_id
GROUP BY r.id,h.name,s.name,r.blood_group;
