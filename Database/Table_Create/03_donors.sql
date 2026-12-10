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
