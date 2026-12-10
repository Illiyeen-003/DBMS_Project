CREATE TABLE IF NOT EXISTS blood_compatibility (
    donor_group VARCHAR(3) NOT NULL,
    recipient_group VARCHAR(3) NOT NULL,
    PRIMARY KEY (donor_group, recipient_group),
    CHECK (donor_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+')),
    CHECK (recipient_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+'))
) ENGINE=InnoDB;
