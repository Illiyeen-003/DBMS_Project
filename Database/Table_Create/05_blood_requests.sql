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
