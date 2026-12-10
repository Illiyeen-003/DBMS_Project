USE bloodlink_v2;
SELECT COUNT(*) AS total_donors FROM donors;
SELECT SUM(units_needed) AS requested_units,AVG(units_needed) AS average_units,
       MIN(units_needed) AS minimum_units,MAX(units_needed) AS maximum_units FROM blood_requests;
SELECT blood_group,COUNT(*) AS total FROM inventory_status WHERE display_status='AVAILABLE' GROUP BY blood_group;
SELECT hospital_id,COUNT(*) AS requests FROM blood_requests GROUP BY hospital_id HAVING COUNT(*)>=1;
