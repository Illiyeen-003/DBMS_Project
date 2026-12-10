CREATE TRIGGER protect_donor_group BEFORE UPDATE ON donors
FOR EACH ROW
BEGIN
    IF NEW.blood_group <> OLD.blood_group AND EXISTS (SELECT 1 FROM donations WHERE donor_id=OLD.id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Blood group cannot change after a donation';
    END IF;
END
