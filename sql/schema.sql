CREATE DATABASE IF NOT EXISTS refer_info_db;
USE refer_info_db;

CREATE TABLE IF NOT EXISTS refer_info (
  id INT AUTO_INCREMENT PRIMARY KEY,
  Name VARCHAR(120) NOT NULL,
  Email VARCHAR(255) NOT NULL,
  refereeName VARCHAR(120) NOT NULL,
  refereeEmail VARCHAR(255) NOT NULL,
  INDEX idx_refer_info_email (Email),
  INDEX idx_refer_info_referee_email (refereeEmail)
);
