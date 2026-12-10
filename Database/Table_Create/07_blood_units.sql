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
