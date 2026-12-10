CREATE DATABASE IF NOT EXISTS bloodlink_v2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bloodlink_v2;
SET time_zone = '+06:00';

CREATE TABLE IF NOT EXISTS hospitals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    district VARCHAR(50) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    UNIQUE (name, district)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN','STAFF','DONOR') NOT NULL,
    hospital_id INT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
    CHECK ((role = 'STAFF' AND hospital_id IS NOT NULL) OR
           (role <> 'STAFF' AND hospital_id IS NULL))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    blood_group VARCHAR(3) NOT NULL,
    district VARCHAR(50) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CHECK (blood_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+')),
    user_id INT NULL UNIQUE,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_donor_search (blood_group, district, available)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_compatibility (
    donor_group VARCHAR(3) NOT NULL,
    recipient_group VARCHAR(3) NOT NULL,
    PRIMARY KEY (donor_group, recipient_group),
    CHECK (donor_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+')),
    CHECK (recipient_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+'))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    hospital_id INT NOT NULL,
    patient_name VARCHAR(100) NOT NULL,
    blood_group VARCHAR(3) NOT NULL,
    units_needed INT NOT NULL,
    urgency ENUM('NORMAL','EMERGENCY') NOT NULL DEFAULT 'NORMAL',
    status ENUM('PENDING','FULFILLED','CANCELLED') NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
    CHECK (blood_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+')),
    CHECK (units_needed BETWEEN 1 AND 20),
    INDEX idx_request (hospital_id, status, urgency)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    donor_id INT NOT NULL,
    hospital_id INT NOT NULL,
    donation_date DATE NOT NULL,
    FOREIGN KEY (donor_id) REFERENCES donors(id),
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
    INDEX idx_donation (donor_id, donation_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_units (
    id INT AUTO_INCREMENT PRIMARY KEY,
    hospital_id INT NOT NULL,
    blood_group VARCHAR(3) NOT NULL,
    expiry_date DATE NOT NULL,
    status ENUM('AVAILABLE','ISSUED') NOT NULL DEFAULT 'AVAILABLE',
    request_id INT NULL,
    FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
    FOREIGN KEY (request_id) REFERENCES blood_requests(id),
    CHECK (blood_group IN ('O-','O+','A-','A+','B-','B+','AB-','AB+')),
    CHECK ((status = 'AVAILABLE' AND request_id IS NULL) OR
           (status = 'ISSUED' AND request_id IS NOT NULL)),
    INDEX idx_stock (hospital_id, status, blood_group, expiry_date)
) ENGINE=InnoDB;

INSERT IGNORE INTO blood_compatibility VALUES
('O-','O-'),('O-','O+'),('O-','A-'),('O-','A+'),('O-','B-'),('O-','B+'),('O-','AB-'),('O-','AB+'),
('O+','O+'),('O+','A+'),('O+','B+'),('O+','AB+'),
('A-','A-'),('A-','A+'),('A-','AB-'),('A-','AB+'),('A+','A+'),('A+','AB+'),
('B-','B-'),('B-','B+'),('B-','AB-'),('B-','AB+'),('B+','B+'),('B+','AB+'),
('AB-','AB-'),('AB-','AB+'),('AB+','AB+');

CREATE OR REPLACE VIEW eligible_donors AS
SELECT d.* FROM donors d
WHERE d.available = TRUE
AND NOT EXISTS (
    SELECT 1 FROM donations n WHERE n.donor_id = d.id
    AND n.donation_date > DATE_SUB(CURDATE(), INTERVAL 90 DAY)
);

CREATE OR REPLACE VIEW inventory_status AS
SELECT u.*, CASE WHEN u.status = 'AVAILABLE' AND u.expiry_date < CURDATE()
                 THEN 'EXPIRED' ELSE u.status END AS display_status
FROM blood_units u;

DELIMITER $$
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
END$$
DELIMITER ;


DELIMITER $$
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
END$$
DELIMITER ;



DELIMITER $$
CREATE TRIGGER protect_donor_group BEFORE UPDATE ON donors
FOR EACH ROW
BEGIN
    IF NEW.blood_group <> OLD.blood_group AND EXISTS (SELECT 1 FROM donations WHERE donor_id=OLD.id) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Blood group cannot change after a donation';
    END IF;
END$$
DELIMITER ;

