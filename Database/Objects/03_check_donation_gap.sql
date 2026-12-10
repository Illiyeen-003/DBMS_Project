CREATE TRIGGER check_donation_gap BEFORE INSERT ON donations
FOR EACH ROW
BEGIN
    IF NEW.donation_date > CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Donation date cannot be in the future';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM donors d
                   WHERE d.id=NEW.donor_id AND d.available=TRUE) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Donor is unavailable';
    END IF;
    IF EXISTS (SELECT 1 FROM donations WHERE donor_id=NEW.donor_id
               AND ABS(DATEDIFF(donation_date,NEW.donation_date)) < 90) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Demo rule: donations must be 90 days apart';
    END IF;
END
