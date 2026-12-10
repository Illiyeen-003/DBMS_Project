CREATE OR REPLACE VIEW eligible_donors AS
SELECT d.* FROM donors d
WHERE d.available = TRUE
AND NOT EXISTS (
    SELECT 1 FROM donations n WHERE n.donor_id = d.id
    AND n.donation_date > DATE_SUB(CURDATE(), INTERVAL 90 DAY)
);
