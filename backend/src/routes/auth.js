const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const pool = require('../config/db');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, full_name: user.full_name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Đăng ký (có kiểm tra OTP gửi về Gmail)
router.post('/register', async (req, res) => {
  try {
    const full_name = req.body.full_name?.trim();
    const email = req.body.email?.trim();
    const phone = req.body.phone?.trim();
    const password = req.body.password;
    const role = req.body.role;
    const otp_code = String(req.body.otp_code || '').trim();
    if (!full_name || !email || !password || !otp_code) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin và mã OTP' });
    }
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email đã tồn tại' });
    }
    const [otps] = await pool.query(
      'SELECT * FROM otp_codes WHERE email = ? AND code = ? AND is_used = FALSE AND expires_at > NOW() ORDER BY id DESC LIMIT 1',
      [email, otp_code]
    );
    if (otps.length === 0) {
      return res.status(400).json({ message: 'Mã OTP không đúng hoặc đã hết hạn' });
    }
    await pool.query('UPDATE otp_codes SET is_used = TRUE WHERE id = ?', [otps[0].id]);

    const hash = await bcrypt.hash(password, 10);
    const userRole = ['guest', 'hotel'].includes(role) ? role : 'guest';
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, phone, password_hash, role, is_verified) VALUES (?, ?, ?, ?, ?, TRUE)',
      [full_name, email, phone || null, hash, userRole]
    );
    const user = { id: result.insertId, full_name, email, role: userRole };
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Đăng nhập
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
    }
    const user = rows[0];
    if (user.status === 'locked') {
      return res.status(403).json({ message: 'Tài khoản đã bị khóa' });
    }
    const valid = user.password_hash ? await bcrypt.compare(password, user.password_hash) : false;
    // Cho phép tài khoản seed mẫu đăng nhập nhanh bằng mật khẩu '123456' nếu hash là placeholder
    const isSeedPassword = user.password_hash?.startsWith('$2a$10$examplehash') && password === '123456';
    if (!valid && !isSeedPassword) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
    }
    res.json({
      token: signToken(user),
      user: { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Đăng nhập Google (hỗ trợ cả Google ID Token thật lẫn chế độ demo)
router.post('/google', async (req, res) => {
  try {
    let { email, full_name, google_id, credential } = req.body;

    if (credential) {
      const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      if (!verifyRes.ok) {
        return res.status(401).json({ message: 'Google Token không hợp lệ' });
      }
      const payload = await verifyRes.json();
      email = payload.email;
      full_name = payload.name;
      google_id = payload.sub;
    }

    if (!email || !google_id) {
      return res.status(400).json({ message: 'Thiếu thông tin Google OAuth' });
    }
    let [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    let user;
    if (rows.length === 0) {
      const [result] = await pool.query(
        "INSERT INTO users (full_name, email, google_id, role, is_verified) VALUES (?, ?, ?, 'guest', TRUE)",
        [full_name || email.split('@')[0], email, google_id]
      );
      user = { id: result.insertId, full_name: full_name || email.split('@')[0], email, role: 'guest' };
    } else {
      user = rows[0];
      if (!user.google_id) {
        await pool.query('UPDATE users SET google_id = ?, is_verified = TRUE WHERE id = ?', [google_id, user.id]);
      }
    }
    res.json({
      token: signToken(user),
      user: { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Gửi OTP qua Email (nếu chưa cấu hình SMTP sẽ trả về mã OTP demo trong response để dễ test)
router.post('/otp/send', async (req, res) => {
  try {
    const email = req.body.email?.trim();
    if (!email) return res.status(400).json({ message: 'Vui lòng nhập email' });

    const code = String(Math.floor(100000 + Math.random() * 900000));

    await pool.query(
      'INSERT INTO otp_codes (email, code, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))',
      [email, code]
    );

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: email,
        subject: 'Mã OTP đăng nhập Hotel Booking',
        text: `Mã OTP của bạn là: ${code} (có hiệu lực trong 5 phút).`,
      });
      return res.json({ message: 'Đã gửi mã OTP qua email' });
    }

    res.json({ message: 'Đã tạo mã OTP (chế độ dev/demo)', demo_otp: code });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Xác thực OTP và đăng nhập
router.post('/otp/verify', async (req, res) => {
  try {
    const { email, code } = req.body;
    const [otps] = await pool.query(
      'SELECT * FROM otp_codes WHERE email = ? AND code = ? AND is_used = FALSE AND expires_at > NOW() ORDER BY id DESC LIMIT 1',
      [email, code]
    );
    if (otps.length === 0) {
      return res.status(400).json({ message: 'Mã OTP không đúng hoặc đã hết hạn' });
    }
    await pool.query('UPDATE otp_codes SET is_used = TRUE WHERE id = ?', [otps[0].id]);

    let [users] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    let user;
    if (users.length === 0) {
      const [result] = await pool.query(
        "INSERT INTO users (full_name, email, role, is_verified) VALUES (?, ?, 'guest', TRUE)",
        [email.split('@')[0], email]
      );
      user = { id: result.insertId, full_name: email.split('@')[0], email, role: 'guest' };
    } else {
      user = users[0];
    }

    res.json({
      token: signToken(user),
      user: { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Lấy thông tin cá nhân + lịch sử đặt phòng của user đang đăng nhập
router.get('/me', authenticate, async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, full_name, email, phone, role, is_verified, status, created_at, (password_hash IS NOT NULL) AS has_password FROM users WHERE id = ?',
      [req.user.id]
    );
    if (users.length === 0) return res.status(404).json({ message: 'Không tìm thấy tài khoản' });

    const [bookings] = await pool.query(
      `SELECT b.*, rt.name AS room_type_name, h.name AS hotel_name, h.city
       FROM bookings b
       JOIN room_types rt ON b.room_type_id = rt.id
       JOIN hotels h ON rt.hotel_id = h.id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );

    res.json({ user: users[0], bookings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Cập nhật thông tin cá nhân
router.put('/me', authenticate, async (req, res) => {
  try {
    const full_name = req.body.full_name?.trim();
    const phone = req.body.phone?.trim() || null;
    if (!full_name) return res.status(400).json({ message: 'Họ tên không được để trống' });

    await pool.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [
      full_name,
      phone,
      req.user.id,
    ]);
    res.json({ message: 'Cập nhật thông tin thành công', full_name, phone });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Quên mật khẩu (xác thực OTP qua Gmail để đặt lại mật khẩu mới)
router.post('/forgot-password', async (req, res) => {
  try {
    const email = req.body.email?.trim();
    const otp_code = String(req.body.otp_code || '').trim();
    const new_password = req.body.new_password;

    if (!email || !otp_code || !new_password || new_password.length < 6) {
      return res.status(400).json({ message: 'Vui lòng nhập Gmail, mã OTP và mật khẩu mới (tối thiểu 6 ký tự)' });
    }
    const [users] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản với email này' });
    }
    const [otps] = await pool.query(
      'SELECT * FROM otp_codes WHERE email = ? AND code = ? AND is_used = FALSE AND expires_at > NOW() ORDER BY id DESC LIMIT 1',
      [email, otp_code]
    );
    if (otps.length === 0) {
      return res.status(400).json({ message: 'Mã OTP không đúng hoặc đã hết hạn' });
    }
    await pool.query('UPDATE otp_codes SET is_used = TRUE WHERE id = ?', [otps[0].id]);

    const newHash = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, users[0].id]);
    res.json({ message: 'Đặt lại mật khẩu thành công! Vui lòng đăng nhập lại.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Đổi mật khẩu
router.put('/change-password', authenticate, async (req, res) => {
  try {
    const { old_password, new_password } = req.body;
    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải từ 6 ký tự' });
    }
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    const user = rows[0];
    if (user.password_hash) {
      const valid = await bcrypt.compare(old_password || '', user.password_hash);
      const isSeedPassword = user.password_hash.startsWith('$2a$10$examplehash') && old_password === '123456';
      if (!valid && !isSeedPassword) {
        return res.status(400).json({ message: 'Mật khẩu cũ không đúng' });
      }
    }
    const newHash = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);
    res.json({ message: 'Đổi mật khẩu thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
