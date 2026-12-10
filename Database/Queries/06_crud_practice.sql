USE bloodlink_v2;
START TRANSACTION;
INSERT INTO donors(full_name,blood_group,district,phone) VALUES ('Viva demo','A+','Dhaka','01700000999');
SET @demo_id=LAST_INSERT_ID();
SELECT * FROM donors WHERE id=@demo_id;
UPDATE donors SET available=FALSE WHERE id=@demo_id;
DELETE FROM donors WHERE id=@demo_id;
ROLLBACK;
