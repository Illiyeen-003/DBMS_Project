USE bloodlink_v2;
SELECT blood_group,COUNT(*) AS total FROM inventory_status WHERE display_status='AVAILABLE' GROUP BY blood_group;
