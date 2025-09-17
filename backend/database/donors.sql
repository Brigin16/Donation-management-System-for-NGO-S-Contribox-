-- Donors table
CREATE TABLE IF NOT EXISTS donors (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20),
    address TEXT,
    type ENUM('individual', 'corporate', 'organization') NOT NULL,
    total_donations DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Donations table
CREATE TABLE IF NOT EXISTS donations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    campaign_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method ENUM('credit_card', 'bank_transfer', 'cash', 'check') NOT NULL,
    status ENUM('pending', 'completed', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
    transaction_id VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE RESTRICT,
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE RESTRICT
);

-- Create index for faster queries
CREATE INDEX idx_donor_email ON donors(email);
CREATE INDEX idx_donation_donor ON donations(donor_id);
CREATE INDEX idx_donation_campaign ON donations(campaign_id);
CREATE INDEX idx_donation_status ON donations(status);

-- Insert sample donors
INSERT INTO donors (name, email, phone, address, type) VALUES
('John Doe', 'john.doe@example.com', '+1234567890', '123 Main St, City, Country', 'individual'),
('Acme Corporation', 'donations@acme.com', '+1987654321', '456 Business Ave, City, Country', 'corporate'),
('Red Cross', 'donations@redcross.org', '+1122334455', '789 Charity Lane, City, Country', 'organization');

-- Insert sample donations
INSERT INTO donations (donor_id, campaign_id, amount, payment_method, status, transaction_id, notes) VALUES
(1, 1, 100.00, 'credit_card', 'completed', 'TRX123456', 'Monthly donation'),
(2, 1, 1000.00, 'bank_transfer', 'completed', 'TRX789012', 'Corporate sponsorship'),
(3, 2, 5000.00, 'check', 'completed', 'TRX345678', 'Emergency relief fund'); 