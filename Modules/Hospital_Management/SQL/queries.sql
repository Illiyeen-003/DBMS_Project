USE bloodlink_v2;
SELECT h.name,COUNT(r.id) AS requests FROM hospitals h LEFT JOIN blood_requests r ON r.hospital_id=h.id GROUP BY h.id,h.name;
