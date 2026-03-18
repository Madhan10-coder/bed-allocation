CREATE DATABASE IF NOT EXISTS smart_bed_allocation;
USE smart_bed_allocation;

CREATE TABLE IF NOT EXISTS beds (
    id VARCHAR(10) PRIMARY KEY,
    ward VARCHAR(20) NOT NULL,
    status ENUM('Available', 'Reserved', 'Occupied') DEFAULT 'Available',
    patient_name VARCHAR(100),
    allocation_time VARCHAR(20)
);

-- Initialize the 24 beds if the table is empty
INSERT IGNORE INTO beds (id, ward, status) VALUES 
('B-001', 'General', 'Available'), ('B-002', 'General', 'Available'), ('B-003', 'ICU', 'Available'), ('B-004', 'Emergency', 'Available'),
('B-005', 'General', 'Available'), ('B-006', 'General', 'Available'), ('B-007', 'ICU', 'Available'), ('B-008', 'Emergency', 'Available'),
('B-009', 'General', 'Available'), ('B-010', 'General', 'Available'), ('B-011', 'ICU', 'Available'), ('B-012', 'Emergency', 'Available'),
('B-013', 'General', 'Available'), ('B-014', 'General', 'Available'), ('B-015', 'ICU', 'Available'), ('B-016', 'Emergency', 'Available'),
('B-017', 'General', 'Available'), ('B-018', 'General', 'Available'), ('B-019', 'ICU', 'Available'), ('B-020', 'Emergency', 'Available'),
('B-021', 'General', 'Available'), ('B-022', 'General', 'Available'), ('B-023', 'ICU', 'Available'), ('B-024', 'Emergency', 'Available');
