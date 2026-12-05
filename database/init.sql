SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS hotel_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hotel_booking;
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(20),
  password_hash VARCHAR(255),
  role ENUM('guest', 'hotel', 'admin') DEFAULT 'guest',
  google_id VARCHAR(255),
  is_verified BOOLEAN DEFAULT FALSE,
  status ENUM('active', 'locked') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE otp_codes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL,
  code VARCHAR(10) NOT NULL,
  expires_at DATETIME NOT NULL,
  is_used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE hotels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT,
  name VARCHAR(200) NOT NULL,
  city VARCHAR(100) NOT NULL,
  address VARCHAR(255) NOT NULL,
  description TEXT,
  thumbnail_url VARCHAR(500),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE
  SET NULL
);
CREATE TABLE room_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hotel_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  bed_type VARCHAR(100),
  room_direction VARCHAR(100),
  has_bathtub BOOLEAN DEFAULT FALSE,
  amenities JSON,
  price_per_night DECIMAL(12, 2) NOT NULL,
  total_rooms INT NOT NULL,
  images JSON,
  FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE
);
CREATE TABLE room_availability (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_type_id INT NOT NULL,
  date DATE NOT NULL,
  available_count INT NOT NULL,
  is_blocked BOOLEAN DEFAULT FALSE,
  UNIQUE KEY uq_room_date (room_type_id, date),
  FOREIGN KEY (room_type_id) REFERENCES room_types(id) ON DELETE CASCADE
);
CREATE TABLE bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  room_type_id INT NOT NULL,
  guest_name VARCHAR(100) NOT NULL,
  guest_phone VARCHAR(20) NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  quantity INT NOT NULL,
  total_price DECIMAL(12, 2) NOT NULL,
  booking_status ENUM(
    'pending',
    'confirmed',
    'checked_in',
    'cancelled'
  ) DEFAULT 'pending',
  payment_status ENUM('unpaid', 'paid', 'refunded') DEFAULT 'unpaid',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE
  SET NULL,
    FOREIGN KEY (room_type_id) REFERENCES room_types(id) ON DELETE CASCADE
);
CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  amount DECIMAL(12, 2) NOT NULL,
  method ENUM('vietqr_sim', 'card_sim') DEFAULT 'vietqr_sim',
  transaction_code VARCHAR(100) UNIQUE,
  status ENUM('pending', 'success', 'failed') DEFAULT 'pending',
  paid_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);
-- Dữ liệu mẫu (Seed Data)
INSERT INTO users (
    full_name,
    email,
    phone,
    password_hash,
    role,
    is_verified
  )
VALUES (
    'Admin Hệ Thống',
    'admin@gmail.com',
    '0900000001',
    '$2a$10$examplehashadmin',
    'admin',
    TRUE
  ),
  (
    'Chủ Khách Sạn Sài Gòn',
    'hotel1@gmail.com',
    '0900000002',
    '$2a$10$examplehashhotel',
    'hotel',
    TRUE
  ),
  (
    'Chủ Resort Đà Lạt',
    'hotel2@gmail.com',
    '0900000004',
    '$2a$10$examplehashhotel',
    'hotel',
    TRUE
  ),
  (
    'Chủ Khách Sạn Đà Nẵng',
    'hotel3@gmail.com',
    '0900000005',
    '$2a$10$examplehashhotel',
    'hotel',
    TRUE
  ),
  (
    'Nguyễn Quang Dự',
    'du@student.ptithcm.edu.vn',
    '0900000003',
    '$2a$10$examplehashguest',
    'guest',
    TRUE
  ),
  (
    'Nguyễn Văn Đăng Quang',
    'quang@student.ptithcm.edu.vn',
    '0900000006',
    '$2a$10$examplehashguest',
    'guest',
    TRUE
  ),
  (
    'Nguyễn Phúc Thịnh',
    'thinh@student.ptithcm.edu.vn',
    '0900000007',
    '$2a$10$examplehashguest',
    'guest',
    TRUE
  ),
  (
    'Trần Minh Anh',
    'minhanh@gmail.com',
    '0912345678',
    '$2a$10$examplehashguest',
    'guest',
    TRUE
  );
INSERT INTO hotels (
    owner_id,
    name,
    city,
    address,
    description,
    thumbnail_url
  )
VALUES (
    2,
    'Saigon Center Hotel',
    'Hồ Chí Minh',
    '123 Lê Lợi, Quận 1, TP.HCM',
    'Khách sạn trung tâm Quận 1, gần chợ Bến Thành và phố đi bộ Nguyễn Huệ.',
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'
  ),
  (
    2,
    'Landmark Riverside Suites',
    'Hồ Chí Minh',
    '88 Tôn Đức Thắng, Quận 1, TP.HCM',
    'View sông Sài Gòn tuyệt đẹp, hồ bơi vô cực trên tầng thượng.',
    'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800'
  ),
  (
    3,
    'Dalat Pine Resort',
    'Đà Lạt',
    '45 Trần Hưng Đạo, TP. Đà Lạt',
    'Resort view rừng thông yên tĩnh, không khí mát mẻ quanh năm.',
    'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800'
  ),
  (
    3,
    'Misty Valley Homestay & Hotel',
    'Đà Lạt',
    '12 Đống Đa, Phường 3, TP. Đà Lạt',
    'Không gian ấm cúng, ngắm thung lũng sương mù mỗi sáng.',
    'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800'
  ),
  (
    4,
    'My Khe Beachfront Hotel',
    'Đà Nẵng',
    '210 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng',
    'Nằm ngay sát bãi biển Mỹ Khê, di chuyển thuận tiện ra sân bay.',
    'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800'
  ),
  (
    4,
    'Han River Boutique Hotel',
    'Đà Nẵng',
    '56 Bạch Đằng, Hải Châu, Đà Nẵng',
    'Ngắm cầu Rồng phun lửa trực tiếp từ ban công phòng.',
    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800'
  ),
  (
    2,
    'Hanoi Old Quarter Heritage',
    'Hà Nội',
    '34 Hàng Bông, Hoàn Kiếm, Hà Nội',
    'Kiến trúc Đông Dương cổ điển ngay giữa lòng phố cổ Hà Nội.',
    'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=800'
  ),
  (
    2,
    'West Lake Luxury Hotel',
    'Hà Nội',
    '102 Yên Phụ, Tây Hồ, Hà Nội',
    'Không gian sang trọng ven Hồ Tây với nhà hàng Á - Âu.',
    'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=800'
  ),
  (
    4,
    'Nha Trang Bay Resort',
    'Nha Trang',
    '78 Trần Phú, Lộc Thọ, Nha Trang',
    'Bãi biển riêng, dịch vụ spa và lặn biển chuyên nghiệp.',
    'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800'
  ),
  (
    3,
    'Phu Quoc Sunset Villa',
    'Phú Quốc',
    '15 Trần Hưng Đạo, Dương Đông, Phú Quốc',
    'Biệt thự nghỉ dưỡng ngắm hoàng hôn đẹp nhất đảo ngọc.',
    'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=800'
  );
INSERT INTO room_types (
    hotel_id,
    name,
    bed_type,
    room_direction,
    has_bathtub,
    amenities,
    price_per_night,
    total_rooms,
    images
  )
VALUES (
    1,
    'Deluxe City View',
    '1 Giường Đôi Lớn',
    'Hướng phố',
    TRUE,
    '["Wifi", "Điều hòa", "TV", "Minibar"]',
    1200000,
    10,
    '["https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800"]'
  ),
  (
    1,
    'Standard Twin',
    '2 Giường Đơn',
    'Hướng sân trong',
    FALSE,
    '["Wifi", "Điều hòa", "TV"]',
    800000,
    15,
    '["https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800"]'
  ),
  (
    2,
    'Executive River Suite',
    '1 Giường King',
    'Hướng sông',
    TRUE,
    '["Wifi", "Bồn tắm", "Ban công", "Ăn sáng"]',
    2500000,
    6,
    '["https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800"]'
  ),
  (
    3,
    'Pine View Suite',
    '1 Giường King',
    'Hướng rừng thông',
    TRUE,
    '["Wifi", "Lò sưởi", "Bồn tắm", "Ban công"]',
    1800000,
    8,
    '["https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800"]'
  ),
  (
    3,
    'Family Bungalow',
    '2 Giường Đôi',
    'Hướng vườn',
    TRUE,
    '["Wifi", "Bếp nhỏ", "Sân vườn"]',
    2400000,
    4,
    '["https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=800"]'
  ),
  (
    4,
    'Valley Cozy Room',
    '1 Giường Đôi',
    'Hướng thung lũng',
    FALSE,
    '["Wifi", "Máy sưởi", "Ban công"]',
    750000,
    12,
    '["https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800"]'
  ),
  (
    5,
    'Ocean Front Deluxe',
    '1 Giường King',
    'Hướng biển',
    TRUE,
    '["Wifi", "Bồn tắm", "Hồ bơi", "Ăn sáng"]',
    1950000,
    14,
    '["https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800"]'
  ),
  (
    5,
    'Superior Twin',
    '2 Giường Đơn',
    'Hướng phố',
    FALSE,
    '["Wifi", "Điều hòa", "TV"]',
    950000,
    20,
    '["https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800"]'
  ),
  (
    6,
    'Dragon Bridge View',
    '1 Giường Đôi',
    'Hướng sông Hàn',
    TRUE,
    '["Wifi", "Ban công", "Minibar"]',
    1450000,
    10,
    '["https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800"]'
  ),
  (
    7,
    'Old Quarter Classic',
    '1 Giường Đôi',
    'Hướng phố cổ',
    FALSE,
    '["Wifi", "Điều hòa", "Ăn sáng"]',
    1100000,
    12,
    '["https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800"]'
  ),
  (
    8,
    'Presidential Lake Suite',
    '1 Giường King',
    'Hướng Hồ Tây',
    TRUE,
    '["Wifi", "Bồn tắm", "Phòng khách riêng", "Spa"]',
    4200000,
    3,
    '["https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800"]'
  ),
  (
    9,
    'Beachfront Standard',
    '1 Giường Đôi',
    'Hướng biển',
    FALSE,
    '["Wifi", "Điều hòa", "Hồ bơi"]',
    1350000,
    16,
    '["https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800"]'
  ),
  (
    10,
    'Sunset Pool Villa',
    '2 Giường King',
    'Hướng biển',
    TRUE,
    '["Hồ bơi riêng", "Bồn tắm", "Bếp", "Wifi"]',
    5500000,
    5,
    '["https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=800"]'
  );
INSERT INTO bookings (
    user_id,
    room_type_id,
    guest_name,
    guest_phone,
    check_in,
    check_out,
    quantity,
    total_price,
    booking_status,
    payment_status
  )
VALUES (
    5,
    1,
    'Nguyễn Quang Dự',
    '0900000003',
    '2026-12-10',
    '2026-12-12',
    1,
    2400000,
    'confirmed',
    'paid'
  ),
  (
    6,
    4,
    'Nguyễn Văn Đăng Quang',
    '0900000006',
    '2026-12-15',
    '2026-12-17',
    2,
    7200000,
    'checked_in',
    'paid'
  ),
  (
    7,
    7,
    'Nguyễn Phúc Thịnh',
    '0900000007',
    '2026-12-20',
    '2026-12-22',
    1,
    3900000,
    'pending',
    'unpaid'
  ),
  (
    NULL,
    2,
    'Nguyen Van A',
    '0988777666',
    '2026-12-18',
    '2026-12-19',
    1,
    800000,
    'cancelled',
    'unpaid'
  );
INSERT INTO payments (
    booking_id,
    amount,
    method,
    transaction_code,
    status,
    paid_at
  )
VALUES (
    1,
    2400000,
    'vietqr_sim',
    'TX1796435001',
    'success',
    NOW()
  ),
  (
    2,
    7200000,
    'vietqr_sim',
    'TX1796435002',
    'success',
    NOW()
  );