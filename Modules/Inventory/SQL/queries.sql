USE bloodlink_v2;
SELECT h.name,u.blood_group,u.display_status,COUNT(*) AS units
FROM inventory_status u JOIN hospitals h ON u.hospital_id=h.id
GROUP BY h.name,u.blood_group,u.display_status;
