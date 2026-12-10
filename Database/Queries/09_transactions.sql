USE bloodlink_v2;
START TRANSACTION;
SELECT id,status FROM blood_requests WHERE id=1 FOR UPDATE;
SELECT id,display_status FROM inventory_status WHERE hospital_id=1;
ROLLBACK;
-- The request fulfillment route demonstrates COMMIT and ROLLBACK with real related records.
START TRANSACTION;
INSERT INTO hospitals(name,district,phone) VALUES (CONCAT('Viva ',UUID()),'Dhaka','01700000999');
SET @viva_id=LAST_INSERT_ID();
DELETE FROM hospitals WHERE id=@viva_id;
COMMIT;
