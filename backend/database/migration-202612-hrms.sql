-- ==============================================================
-- Migration: HRMS Complete System
-- Date: 2026-12-12
-- ==============================================================

CREATE TABLE IF NOT EXISTS `hrms_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `office_lat` DECIMAL(10,7) DEFAULT -7.9666204,
  `office_lng` DECIMAL(10,7) DEFAULT 112.6326321,
  `radius_meters` INT DEFAULT 200,
  `working_days_per_month` INT DEFAULT 26,
  `weekend_work_dates` TEXT NULL,
  `announcement` TEXT NULL,
  `lottery_period` INT DEFAULT 1,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `hrms_employees` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NULL,
  `name` VARCHAR(150) NOT NULL,
  `photo_url` VARCHAR(255) NULL,
  `position_division` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(50) NULL,
  `bank_account` VARCHAR(100) NULL,
  `join_date` DATE NULL,
  `status` ENUM('aktif','nonaktif','cuti') DEFAULT 'aktif',
  `daily_base_salary` DECIMAL(15,2) DEFAULT 0,
  `target_work_hours` DECIMAL(5,2) DEFAULT 8.00,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_hrms_emp_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `hrms_attendances` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_id` INT NOT NULL,
  `attendance_date` DATE NOT NULL,
  `clock_in_time` DATETIME NULL,
  `clock_in_photo` VARCHAR(255) NULL,
  `clock_in_lat` DECIMAL(10,7) NULL,
  `clock_in_lng` DECIMAL(10,7) NULL,
  `clock_in_address` TEXT NULL,
  `clock_out_time` DATETIME NULL,
  `clock_out_photo` VARCHAR(255) NULL,
  `clock_out_lat` DECIMAL(10,7) NULL,
  `clock_out_lng` DECIMAL(10,7) NULL,
  `clock_out_address` TEXT NULL,
  `work_minutes` INT DEFAULT 0,
  `shortage_minutes` INT DEFAULT 0,
  `overtime_minutes` INT DEFAULT 0,
  `daily_adjustment_amount` DECIMAL(15,2) DEFAULT 0,
  `status` ENUM('hadir','terlambat','izin','sakit','cuti','alpha') DEFAULT 'hadir',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_emp_date` (`employee_id`, `attendance_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `hrms_leaves` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_id` INT NOT NULL,
  `leave_type` ENUM('izin_pribadi','sakit','cuti','lainnya') NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `reason` TEXT NOT NULL,
  `attachment_url` VARCHAR(255) NULL,
  `status` ENUM('pending','approved','rejected') DEFAULT 'pending',
  `reviewed_by` INT NULL,
  `reviewed_at` DATETIME NULL,
  `review_notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `hrms_payrolls` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_id` INT NOT NULL,
  `month` INT NOT NULL,
  `year` INT NOT NULL,
  `working_days` INT DEFAULT 26,
  `present_days` INT DEFAULT 0,
  `weekend_absent_days` INT DEFAULT 0,
  `base_salary` DECIMAL(15,2) DEFAULT 0,
  `overtime_bonus` DECIMAL(15,2) DEFAULT 0,
  `shortage_deduction` DECIMAL(15,2) DEFAULT 0,
  `absent_deduction` DECIMAL(15,2) DEFAULT 0,
  `total_salary` DECIMAL(15,2) DEFAULT 0,
  `payment_80_amount` DECIMAL(15,2) DEFAULT 0,
  `payment_20_amount` DECIMAL(15,2) DEFAULT 0,
  `payment_80_status` ENUM('pending','paid') DEFAULT 'pending',
  `payment_80_paid_at` DATETIME NULL,
  `payment_20_status` ENUM('pending','paid') DEFAULT 'pending',
  `payment_20_paid_at` DATETIME NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_payroll_emp_period` (`employee_id`, `month`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `hrms_performance_reviews` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_id` INT NOT NULL,
  `month` INT NOT NULL,
  `year` INT NOT NULL,
  `attendance_score` DECIMAL(4,2) DEFAULT 0,
  `quality_score` DECIMAL(4,2) DEFAULT 0,
  `productivity_score` DECIMAL(4,2) DEFAULT 0,
  `teamwork_score` DECIMAL(4,2) DEFAULT 0,
  `customer_score` DECIMAL(4,2) DEFAULT 0,
  `cleanliness_score` DECIMAL(4,2) DEFAULT 0,
  `ethics_score` DECIMAL(4,2) DEFAULT 0,
  `sop_score` DECIMAL(4,2) DEFAULT 0,
  `final_score` DECIMAL(5,2) DEFAULT 0,
  `predicate` VARCHAR(50) NULL,
  `evaluation` TEXT NULL,
  `strengths` TEXT NULL,
  `weaknesses` TEXT NULL,
  `improvement_target` TEXT NULL,
  `punishment_note` VARCHAR(255) NULL,
  `coupons_earned` INT DEFAULT 0,
  `is_approved` TINYINT(1) DEFAULT 0,
  `approved_by` INT NULL,
  `approved_at` DATETIME NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uniq_perf_emp_period` (`employee_id`, `month`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `hrms_disciplinary_actions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_id` INT NOT NULL,
  `stage` ENUM('teguran_lisan','teguran_tertulis','sp1','sp2','sp3') NOT NULL,
  `action_date` DATE NOT NULL,
  `reason` TEXT NOT NULL,
  `notes` TEXT NULL,
  `attachment_url` VARCHAR(255) NULL,
  `created_by` INT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `hrms_coupons` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_id` INT NOT NULL,
  `performance_review_id` INT NULL,
  `month` INT NOT NULL,
  `year` INT NOT NULL,
  `coupon_code` VARCHAR(50) NOT NULL,
  `period_id` INT DEFAULT 1,
  `is_drawn` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `hrms_lottery_prizes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `description` TEXT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `hrms_lottery_winners` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `period_id` INT DEFAULT 1,
  `employee_id` INT NOT NULL,
  `coupon_id` INT NOT NULL,
  `coupon_code` VARCHAR(50) NOT NULL,
  `prize_name` VARCHAR(150) NOT NULL,
  `drawn_by` INT NULL,
  `won_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
