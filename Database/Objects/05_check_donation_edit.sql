CREATE TRIGGER check_donation_edit BEFORE UPDATE ON donations
FOR EACH ROW
BEGIN
    IF NEW.donor_id <> OLD.donor_id OR NEW.donation_date > CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid donation correction';
    END IF;
    IF EXISTS (SELECT 1 FROM donations WHERE donor_id=NEW.donor_id AND id<>OLD.id
               AND ABS(DATEDIFF(donation_date,NEW.donation_date)) < 90) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Demo rule: donations must be 90 days apart';
    END IF;
END
