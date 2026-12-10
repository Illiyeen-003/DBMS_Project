CREATE OR REPLACE VIEW inventory_status AS
SELECT u.*, CASE WHEN u.status = 'AVAILABLE' AND u.expiry_date < CURDATE()
                 THEN 'EXPIRED' ELSE u.status END AS display_status
FROM blood_units u;
