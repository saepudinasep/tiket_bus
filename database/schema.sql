-- ============================================================
-- DATABASE: tiket_bus
-- Jalankan file ini di MySQL / phpMyAdmin / TablePlus
-- ============================================================
CREATE DATABASE IF NOT EXISTS tiket_bus CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE tiket_bus;

-- ----------------------------------------------------------
-- TABEL: operators
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS operators (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(10) NOT NULL DEFAULT '🚌',
  color VARCHAR(20) NOT NULL DEFAULT '#f97316',
  bg_color VARCHAR(40) NOT NULL DEFAULT 'rgba(249,115,22,0.15)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------
-- TABEL: buses
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS buses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  operator_id INT NOT NULL,
  bus_class ENUM(
    'Ekonomi',
    'Ekonomi AC',
    'Eksekutif',
    'VIP',
    'VIP Sleeper'
  ) NOT NULL DEFAULT 'Eksekutif',
  total_seats INT NOT NULL DEFAULT 32,
  plate_number VARCHAR(20) UNIQUE,
  facilities JSON,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (operator_id) REFERENCES operators(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- TABEL: routes
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS routes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  from_city VARCHAR(100) NOT NULL,
  to_city VARCHAR(100) NOT NULL,
  distance_km INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_route (from_city, to_city)
);

-- ----------------------------------------------------------
-- TABEL: schedules
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS schedules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bus_id INT NOT NULL,
  route_id INT NOT NULL,
  departure_time TIME NOT NULL,
  arrival_time TIME NOT NULL,
  duration_text VARCHAR(30) NOT NULL,
  price DECIMAL(12, 0) NOT NULL,
  depart_date DATE NOT NULL,
  status ENUM('active', 'cancelled', 'full') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE,
  FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE,
  INDEX idx_schedule_date (depart_date),
  INDEX idx_schedule_route (route_id, depart_date)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- TABEL: bookings (dengan kolom Midtrans)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(20) NOT NULL UNIQUE,
  schedule_id INT NOT NULL,
  contact_name VARCHAR(150) NOT NULL,
  contact_phone VARCHAR(20) NOT NULL,
  contact_email VARCHAR(150) NOT NULL,
  total_price DECIMAL(12, 0) NOT NULL,
  promo_code VARCHAR(30) DEFAULT NULL,
  discount_amount DECIMAL(12, 0) DEFAULT 0,
  -- Midtrans
  midtrans_order_id VARCHAR(60) DEFAULT NULL UNIQUE,
  midtrans_token TEXT DEFAULT NULL,
  midtrans_url TEXT DEFAULT NULL,
  payment_method VARCHAR(50) DEFAULT NULL,
  payment_status ENUM(
    'pending',
    'paid',
    'cancelled',
    'refunded',
    'expired'
  ) DEFAULT 'pending',
  paid_at DATETIME DEFAULT NULL,
  booked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE RESTRICT,
  INDEX idx_booking_code (booking_code),
  INDEX idx_booking_status (payment_status),
  INDEX idx_midtrans_order (midtrans_order_id)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- TABEL: passengers
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS passengers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  gender ENUM('Laki-laki', 'Perempuan') NOT NULL,
  nik VARCHAR(16) NOT NULL,
  seat_number INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  UNIQUE KEY uq_seat (booking_id, seat_number)
) ENGINE=InnoDB;

-- ----------------------------------------------------------
-- TABEL: promo_codes
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS promo_codes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  discount_pct INT NOT NULL DEFAULT 10,
  max_uses INT DEFAULT 100,
  used_count INT DEFAULT 0,
  valid_from DATE NOT NULL,
  valid_until DATE NOT NULL,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Untuk database yang sudah ada, jalankan hanya blok promo_banner ini.
-- Satu baris menyimpan promo pilihan admin; menghapus promo mengosongkan pilihan.
CREATE TABLE IF NOT EXISTS promo_banner (
  id TINYINT NOT NULL PRIMARY KEY,
  promo_id INT NULL,
  CONSTRAINT fk_promo_banner_promo FOREIGN KEY (promo_id) REFERENCES promo_codes(id) ON DELETE SET NULL,
  CONSTRAINT chk_promo_banner_singleton CHECK (id = 1)
);

-- ----------------------------------------------------------
-- TABEL: payment_logs (log webhook Midtrans)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  order_id VARCHAR(60) NOT NULL,
  transaction_id VARCHAR(100) DEFAULT NULL,
  transaction_status VARCHAR(50) NOT NULL,
  payment_type VARCHAR(50) DEFAULT NULL,
  gross_amount DECIMAL(12, 0) DEFAULT NULL,
  fraud_status VARCHAR(30) DEFAULT NULL,
  raw_payload JSON DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  INDEX idx_order_id (order_id),
  INDEX idx_transaction_status (transaction_status)
);

-- ============================================================
-- SEED DATA
-- ============================================================
INSERT INTO
  operators (name, icon, color, bg_color)
VALUES
  (
    'Sinar Jaya',
    '🔵',
    '#1d4ed8',
    'rgba(29,78,216,0.15)'
  ),
  (
    'Pahala Kencana',
    '🟠',
    '#ea580c',
    'rgba(234,88,12,0.15)'
  ),
  (
    'Budiman',
    '🟢',
    '#16a34a',
    'rgba(22,163,74,0.15)'
  ),
  (
    'Primajasa',
    '🔴',
    '#dc2626',
    'rgba(220,38,38,0.15)'
  ),
  (
    'Lorena',
    '🟣',
    '#7c3aed',
    'rgba(124,58,237,0.15)'
  ),
  (
    'Handoyo',
    '🟡',
    '#ca8a04',
    'rgba(202,138,4,0.15)'
  );

INSERT INTO
  buses (
    operator_id,
    bus_class,
    total_seats,
    plate_number,
    facilities
  )
VALUES
  (
    1,
    'Eksekutif',
    32,
    'B 1234 SJ',
    '["AC","WiFi","Reclining Seat","Toilet"]'
  ),
  (
    2,
    'VIP Sleeper',
    20,
    'B 5678 PK',
    '["AC","WiFi","Sleeping Bed","Makan"]'
  ),
  (
    3,
    'Ekonomi AC',
    44,
    'B 9012 BD',
    '["AC","Kursi Tegak"]'
  ),
  (
    4,
    'Eksekutif',
    32,
    'B 3456 PJ',
    '["AC","WiFi","Snack"]'
  ),
  (
    5,
    'Eksekutif',
    36,
    'B 7890 LR',
    '["AC","WiFi","Selimut","Makan"]'
  ),
  (
    6,
    'VIP',
    28,
    'Z 2345 HW',
    '["AC","WiFi","Bantal","Selimut"]'
  );

INSERT INTO
  routes (from_city, to_city, distance_km)
VALUES
  ('Jakarta', 'Bandung', 160),
  ('Jakarta', 'Cirebon', 250),
  ('Jakarta', 'Yogyakarta', 565),
  ('Cirebon', 'Yogyakarta', 320),
  ('Bandung', 'Yogyakarta', 420),
  ('Jakarta', 'Surabaya', 800);

INSERT INTO
  schedules (
    bus_id,
    route_id,
    departure_time,
    arrival_time,
    duration_text,
    price,
    depart_date
  )
VALUES
  (
    1,
    1,
    '07:00:00',
    '10:30:00',
    '3j 30m',
    150000,
    CURDATE()
  ),
  (
    2,
    1,
    '09:00:00',
    '12:00:00',
    '3j 00m',
    220000,
    CURDATE()
  ),
  (
    3,
    1,
    '11:00:00',
    '15:00:00',
    '4j 00m',
    85000,
    CURDATE()
  ),
  (
    4,
    2,
    '08:30:00',
    '12:30:00',
    '4j 00m',
    130000,
    CURDATE()
  ),
  (
    5,
    3,
    '19:00:00',
    '05:00:00',
    '10j 00m',
    185000,
    CURDATE()
  ),
  (
    6,
    4,
    '22:00:00',
    '05:30:00',
    '7j 30m',
    175000,
    CURDATE()
  ),
  (
    1,
    1,
    '07:00:00',
    '10:30:00',
    '3j 30m',
    150000,
    DATE_ADD(CURDATE(), INTERVAL 1 DAY)
  ),
  (
    2,
    1,
    '09:00:00',
    '12:00:00',
    '3j 00m',
    220000,
    DATE_ADD(CURDATE(), INTERVAL 1 DAY)
  ),
  (
    4,
    2,
    '08:30:00',
    '12:30:00',
    '4j 00m',
    130000,
    DATE_ADD(CURDATE(), INTERVAL 1 DAY)
  ),
  (
    5,
    3,
    '19:00:00',
    '05:00:00',
    '10j 00m',
    185000,
    DATE_ADD(CURDATE(), INTERVAL 1 DAY)
  );

INSERT INTO
  promo_codes (
    code,
    discount_pct,
    max_uses,
    valid_from,
    valid_until
  )
VALUES
  (
    'WCTV20',
    20,
    100,
    CURDATE(),
    DATE_ADD(CURDATE(), INTERVAL 30 DAY)
  ),
  (
    'NEWUSER',
    15,
    50,
    CURDATE(),
    DATE_ADD(CURDATE(), INTERVAL 14 DAY)
  ),
  (
    'LEBARAN10',
    10,
    200,
    CURDATE(),
    DATE_ADD(CURDATE(), INTERVAL 60 DAY)
  );

-- ----------------------------------------------------------
-- TABEL: admin_users (admin & petugas)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
  role ENUM('superadmin', 'admin', 'petugas') NOT NULL DEFAULT 'petugas',
  is_active TINYINT(1) DEFAULT 1,
  last_login DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email (email)
);

-- Hak akses superadmin selalu penuh dan tidak diatur melalui tabel ini.
-- Untuk database yang sudah ada, jalankan hanya blok role_permissions ini.
CREATE TABLE IF NOT EXISTS role_permissions (
  role ENUM('admin', 'petugas') NOT NULL,
  permission VARCHAR(50) NOT NULL,
  allowed TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (role, permission)
);

-- INSERT IGNORE tidak menimpa pengaturan yang sudah diubah.
INSERT IGNORE INTO role_permissions (role, permission, allowed) VALUES
  ('admin', 'dashboard.view', 1),
  ('admin', 'dashboard.revenue', 1),
  ('admin', 'schedules.view', 1),
  ('admin', 'schedules.manage', 1),
  ('admin', 'bookings.view', 1),
  ('admin', 'bookings.manage', 1),
  ('admin', 'buses.manage', 1),
  ('admin', 'routes.manage', 1),
  ('admin', 'promos.manage', 1),
  ('petugas', 'dashboard.view', 1),
  ('petugas', 'dashboard.revenue', 0),
  ('petugas', 'schedules.view', 1),
  ('petugas', 'schedules.manage', 0),
  ('petugas', 'bookings.view', 1),
  ('petugas', 'bookings.manage', 1),
  ('petugas', 'buses.manage', 0),
  ('petugas', 'routes.manage', 0),
  ('petugas', 'promos.manage', 0);

-- Seed: superadmin default (password: Admin@123)
-- Ganti password setelah pertama login!
INSERT INTO
  admin_users (name, email, password, role)
VALUES
  (
    'Super Admin',
    'admin@busgo.id',
    '$2b$12$iz70.ZGBHmeX85bwNwEjF.PyckoaPtlx5in5gmFEuLHQHNwstN5Lu',
    'superadmin'
  ),
  (
    'Petugas Solo',
    'petugas@busgo.id',
    '$2b$12$iz70.ZGBHmeX85bwNwEjF.PyckoaPtlx5in5gmFEuLHQHNwstN5Lu',
    'petugas'
  );

-- password hash di atas = Admin@123