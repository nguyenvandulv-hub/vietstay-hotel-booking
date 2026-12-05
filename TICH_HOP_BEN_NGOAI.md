# TÀI LIỆU CÁC DỊCH VỤ & TÍCH HỢP BÊN NGOÀI (VIETSTAY)

Tài liệu này tổng hợp toàn bộ các dịch vụ bên thứ 3 đã tích hợp vào đồ án **Website Booking Khách Sạn (Nhóm 16)**, kèm link trang quản trị và các file mã nguồn liên quan.

> **Lưu ý bảo mật:** Toàn bộ key/mật khẩu thật được lưu trong file `.env` (không đẩy lên GitHub công khai). File mẫu cấu hình nằm ở `.env.example`.

---

## 1. Đăng nhập bằng Google (Google OAuth 2.0 / Google Identity Services)
* **Nhà cung cấp / Trang quản trị:** Google Cloud Console — Google Auth Platform  
  * Link quản trị: `https://console.cloud.google.com/apis/credentials`
  * Project trên Google Cloud: **VietStay**
  * Authorized JavaScript origins: `http://localhost:3080`
* **Biến môi trường (`.env`):**
  * `VITE_GOOGLE_CLIENT_ID`
* **Cách hoạt động:**
  1. Frontend ([index.html](file:///c:/Users/Lenovo/Desktop/do%20an/web/frontend/index.html)) nạp thư viện `https://accounts.google.com/gsi/client`.
  2. Trang đăng nhập ([AuthPage.jsx](file:///c:/Users/Lenovo/Desktop/do%20an/web/frontend/src/pages/AuthPage.jsx)) hiển thị nút **Sign in with Google** và nhận `credential` (Google ID Token) khi người dùng chọn tài khoản.
  3. Backend ([auth.js](file:///c:/Users/Lenovo/Desktop/do%20an/web/backend/src/routes/auth.js) — `POST /api/auth/google`) gọi `https://oauth2.googleapis.com/tokeninfo?id_token=...` để xác thực token với Google, tự động tạo tài khoản mới hoặc liên kết `google_id` nếu email đã tồn tại, rồi cấp JWT đăng nhập.

---

## 2. Gửi mã OTP & Email xác nhận đặt phòng (Gmail SMTP)
* **Nhà cung cấp / Trang quản trị:** Google Account — App Passwords (Mật khẩu ứng dụng)  
  * Link tạo App Password: `https://myaccount.google.com/apppasswords` *(yêu cầu bật Xác minh 2 bước)*
* **Biến môi trường (`.env`):**
  * `SMTP_USER` (Gmail dùng để gửi thư)
  * `SMTP_PASS` (Mật khẩu ứng dụng 16 ký tự)
* **Thư viện sử dụng:** `nodemailer` (`^6.9.13`)
* **Cách hoạt động:**
  * **Gửi OTP đăng ký / quên mật khẩu:** `POST /api/auth/otp/send` trong [auth.js](file:///c:/Users/Lenovo/Desktop/do%20an/web/backend/src/routes/auth.js) tạo mã 6 số lưu vào bảng `otp_codes` (hiệu lực 5 phút, UI đếm ngược 60s gửi lại) và gửi qua Gmail SMTP.
  * **Gửi hóa đơn xác nhận đặt phòng:** Khi thanh toán thành công trong [bookings.js](file:///c:/Users/Lenovo/Desktop/do%20an/web/backend/src/routes/bookings.js), hệ thống tự động gửi email xác nhận (mã đơn, khách sạn, loại phòng, ngày ở, tổng tiền, mã giao dịch) về Gmail của khách hàng.

---

## 3. Cổng thanh toán trực tuyến (VNPay Sandbox)
* **Nhà cung cấp / Trang quản trị:** Cổng thanh toán VNPAY — Môi trường thử nghiệm (Sandbox)  
  * Link đăng ký Merchant test: `https://pay.vnpaytest.vn/dev-registration`
  * Host thanh toán Sandbox: `https://sandbox.vnpaytest.vn`
  * Tài liệu tích hợp: `https://sandbox.vnpaytest.vn/apis/docs/gioi-thieu/`
* **Biến môi trường (`.env`):**
  * `VNP_TMN_CODE`
  * `VNP_HASH_SECRET`
  * `VNP_RETURN_URL=http://localhost:3080/payment-result`
* **Thư viện sử dụng:** `vnpay` (`^2.5.0`)
* **Thông tin thẻ test NCB (không trừ tiền thật):**
  * Ngân hàng: **NCB**
  * Số thẻ: `9704198526191432198`
  * Tên chủ thẻ: `NGUYEN VAN A`
  * Ngày phát hành: `07/15`
  * Mã OTP: `123456`
* **Cách hoạt động:**
  1. Khách đặt phòng tại [HotelDetailPage.jsx](file:///c:/Users/Lenovo/Desktop/do%20an/web/frontend/src/pages/HotelDetailPage.jsx) hoặc chọn thanh toán lại trong [ProfilePage.jsx](file:///c:/Users/Lenovo/Desktop/do%20an/web/frontend/src/pages/ProfilePage.jsx) → gọi `POST /api/bookings/vnpay/create-url` ([bookings.js](file:///c:/Users/Lenovo/Desktop/do%20an/web/backend/src/routes/bookings.js)) để tạo URL ký số SHA512 và chuyển hướng sang `sandbox.vnpaytest.vn`.
  2. Sau khi thanh toán trên VNPay, trình duyệt tự chuyển về [PaymentResultPage.jsx](file:///c:/Users/Lenovo/Desktop/do%20an/web/frontend/src/pages/PaymentResultPage.jsx) (`/payment-result`).
  3. Frontend gọi `GET /api/bookings/vnpay/return` để Backend chạy `vnpay.verifyReturnUrl(...)` xác thực chữ ký, lưu giao dịch vào bảng `payments`, cập nhật đơn sang `paid` + `confirmed` và gửi email xác nhận.

---

## 4. Nguồn tài nguyên hỗ trợ khác
* **Hình ảnh khách sạn / phòng mẫu:** Unsplash (`https://images.unsplash.com`) — lưu URL trực tiếp trong [init.sql](file:///c:/Users/Lenovo/Desktop/do%20an/web/database/init.sql).
* **Font chữ:** Google Fonts (`https://fonts.googleapis.com` — **Playfair Display** & **Be Vietnam Pro**) trong [index.html](file:///c:/Users/Lenovo/Desktop/do%20an/web/frontend/index.html).
* **UI Framework & Icons:** TailwindCSS CDN (`https://cdn.tailwindcss.com`) và `lucide-react`.
