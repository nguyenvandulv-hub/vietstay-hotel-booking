# VietStay — Website Booking Khách Sạn (Nhóm 16)

Hệ thống đặt phòng khách sạn trực tuyến sử dụng **ReactJS + ExpressJS + MySQL + Docker Compose**, tích hợp **Google OAuth**, **OTP Gmail** và cổng thanh toán **VNPay Sandbox**.

---

## 1. Cách chạy dự án bằng Docker

```bash
git clone https://github.com/nguyenvandulv-hub/vietstay-hotel-booking.git
cd vietstay-hotel-booking
cp .env.example .env   # (Tuỳ chọn) Điền Gmail SMTP, Google Client ID, VNPay Sandbox nếu muốn dùng tính năng thật
docker compose up --build
```

Sau khi chạy xong:
* **Frontend:** `http://localhost:3080`
* **Backend API:** `http://localhost:5000/api/health`
* **MySQL:** `localhost:3307` (`user: root`, `pass: root123`, `db: hotel_booking`)

---

## 2. Danh sách tài khoản mẫu (Mật khẩu chung: `123456`)

| Vai trò | Họ tên | Email | Mật khẩu |
| :--- | :--- | :--- | :--- |
| **Admin** | Admin Hệ Thống | `admin@gmail.com` | `123456` |
| **Chủ khách sạn** | Chủ Khách Sạn Sài Gòn | `hotel1@gmail.com` | `123456` |
| **Chủ khách sạn** | Chủ Resort Đà Lạt | `hotel2@gmail.com` | `123456` |
| **Chủ khách sạn** | Chủ Khách Sạn Đà Nẵng | `hotel3@gmail.com` | `123456` |
| **Khách du lịch** | Khách Hàng A | `khach1@gmail.com` | `123456` |
| **Khách du lịch** | Khách Hàng B | `khach2@gmail.com` | `123456` |
| **Khách du lịch** | Khách Hàng C | `khach3@gmail.com` | `123456` |
| **Khách du lịch** | Trần Minh Anh | `minhanh@gmail.com` | `123456` |

---

## 3. Thẻ test thanh toán VNPay Sandbox (không trừ tiền thật)
* **Ngân hàng:** `NCB`
* **Số thẻ:** `9704198526191432198`
* **Tên chủ thẻ:** `NGUYEN VAN A`
* **Ngày phát hành:** `07/15`
* **Mã OTP:** `123456`
