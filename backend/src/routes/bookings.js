const express = require('express');
const nodemailer = require('nodemailer');
const { VNPay, ignoreLogger, ProductCode, VnpLocale, dateFormat } = require('vnpay');
const pool = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function getVNPay() {
  return new VNPay({
    tmnCode: process.env.VNP_TMN_CODE || '',
    secureSecret: process.env.VNP_HASH_SECRET || '',
    vnpayHost: 'https://sandbox.vnpaytest.vn',
    testMode: true,
    hashAlgorithm: 'SHA512',
    loggerFn: ignoreLogger,
  });
}

async function sendBookingEmail(booking, txCode) {
  if (!booking.user_id || !process.env.SMTP_USER || !process.env.SMTP_PASS) return;
  const [infoRows] = await pool.query(
    `SELECT u.email, rt.name AS room_type_name, h.name AS hotel_name
     FROM users u
     JOIN room_types rt ON rt.id = ?
     JOIN hotels h ON h.id = rt.hotel_id
     WHERE u.id = ?`,
    [booking.room_type_id, booking.user_id]
  );
  if (infoRows.length === 0 || !infoRows[0].email) return;
  const info = infoRows[0];
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  transporter
    .sendMail({
      from: process.env.SMTP_USER,
      to: info.email,
      subject: `[VietStay] Xác nhận đặt phòng #${booking.id} thành công`,
      text:
        `Xin chào ${booking.guest_name},\n\n` +
        `Đơn đặt phòng #${booking.id} của bạn đã được thanh toán thành công!\n` +
        `- Khách sạn: ${info.hotel_name}\n` +
        `- Loại phòng: ${info.room_type_name} (${booking.quantity} phòng)\n` +
        `- Thời gian: ${new Date(booking.check_in).toLocaleDateString('vi-VN')} -> ${new Date(booking.check_out).toLocaleDateString('vi-VN')}\n` +
        `- Tổng thanh toán: ${Number(booking.total_price).toLocaleString('vi-VN')}đ\n` +
        `- Mã giao dịch: ${txCode}\n\n` +
        `Cảm ơn bạn đã sử dụng dịch vụ VietStay!`,
    })
    .catch((e) => console.error('Send booking email error:', e.message));
}

// Đặt phòng nhanh (chỉ cần Họ tên, SĐT, loại phòng, số lượng, ngày ở)
router.post('/', async (req, res) => {
  try {
    const { user_id, room_type_id, guest_name, guest_phone, check_in, check_out, quantity } = req.body;
    if (!room_type_id || !guest_name || !guest_phone || !check_in || !check_out || !quantity) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin đặt phòng' });
    }

    const [rooms] = await pool.query('SELECT * FROM room_types WHERE id = ?', [room_type_id]);
    if (rooms.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy loại phòng' });
    }

    const nights = Math.max(
      1,
      Math.ceil((new Date(check_out) - new Date(check_in)) / (1000 * 60 * 60 * 24))
    );
    const totalPrice = Number(rooms[0].price_per_night) * Number(quantity) * nights;

    let validUserId = null;
    if (user_id) {
      const [uRows] = await pool.query('SELECT id FROM users WHERE id = ?', [user_id]);
      if (uRows.length > 0) validUserId = user_id;
    }

    const [result] = await pool.query(
      `INSERT INTO bookings (user_id, room_type_id, guest_name, guest_phone, check_in, check_out, quantity, total_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [validUserId, room_type_id, guest_name, guest_phone, check_in, check_out, quantity, totalPrice]
    );

    res.status(201).json({
      message: 'Đặt phòng thành công',
      booking: {
        id: result.insertId,
        room_type_id,
        guest_name,
        guest_phone,
        check_in,
        check_out,
        quantity,
        nights,
        total_price: totalPrice,
        booking_status: 'pending',
        payment_status: 'unpaid',
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Thanh toán online giả lập (VietQR / Thẻ)
router.post('/payments/simulate', async (req, res) => {
  try {
    const { booking_id, method } = req.body;
    const [bookings] = await pool.query('SELECT * FROM bookings WHERE id = ?', [booking_id]);
    if (bookings.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn đặt phòng' });
    }
    const booking = bookings[0];
    const txCode = `TX${Date.now()}${Math.floor(Math.random() * 1000)}`;

    await pool.query(
      `INSERT INTO payments (booking_id, amount, method, transaction_code, status, paid_at)
       VALUES (?, ?, ?, ?, 'success', NOW())
       ON DUPLICATE KEY UPDATE status = 'success', transaction_code = VALUES(transaction_code), paid_at = NOW()`,
      [booking.id, booking.total_price, method || 'vietqr_sim', txCode]
    );

    await pool.query(
      "UPDATE bookings SET payment_status = 'paid', booking_status = 'confirmed' WHERE id = ?",
      [booking.id]
    );

    await sendBookingEmail(booking, txCode);

    res.json({
      message: 'Thanh toán giả lập thành công',
      transaction_code: txCode,
      amount: booking.total_price,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Tạo URL thanh toán VNPay Sandbox
router.post('/vnpay/create-url', async (req, res) => {
  try {
    if (!process.env.VNP_TMN_CODE || !process.env.VNP_HASH_SECRET) {
      return res.status(400).json({ message: 'Chưa cấu hình VNP_TMN_CODE và VNP_HASH_SECRET trong .env' });
    }
    const { booking_id } = req.body;
    const [bookings] = await pool.query('SELECT * FROM bookings WHERE id = ?', [booking_id]);
    if (bookings.length === 0) return res.status(404).json({ message: 'Không tìm thấy đơn đặt phòng' });
    const booking = bookings[0];

    const vnpay = getVNPay();
    const txnRef = `${booking.id}_${Date.now()}`;
    const paymentUrl = vnpay.buildPaymentUrl({
      vnp_Amount: Math.round(Number(booking.total_price)),
      vnp_IpAddr: req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress || '127.0.0.1',
      vnp_TxnRef: txnRef,
      vnp_OrderInfo: `Thanh toan don dat phong #${booking.id}`,
      vnp_OrderType: ProductCode.Hotel_Tourism,
      vnp_ReturnUrl: process.env.VNP_RETURN_URL || 'http://localhost:3080/payment-result',
      vnp_Locale: VnpLocale.VN,
      vnp_CreateDate: dateFormat(new Date()),
    });

    res.json({ paymentUrl });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Xác thực kết quả VNPay Sandbox trả về
router.get('/vnpay/return', async (req, res) => {
  try {
    const vnpay = getVNPay();
    const verify = vnpay.verifyReturnUrl(req.query);
    if (!verify.isVerified) {
      return res.status(400).json({ success: false, message: 'Chữ ký VNPay không hợp lệ' });
    }
    if (req.query.vnp_ResponseCode !== '00') {
      return res.json({ success: false, message: 'Giao dịch bị hủy hoặc không thành công', code: req.query.vnp_ResponseCode });
    }

    const bookingId = String(req.query.vnp_TxnRef || '').split('_')[0];
    const txCode = req.query.vnp_TransactionNo || req.query.vnp_TxnRef;
    const [bookings] = await pool.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (bookings.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn đặt phòng' });
    }
    const booking = bookings[0];

    await pool.query(
      `INSERT INTO payments (booking_id, amount, method, transaction_code, status, paid_at)
       VALUES (?, ?, 'card_sim', ?, 'success', NOW())
       ON DUPLICATE KEY UPDATE status = 'success', transaction_code = VALUES(transaction_code), paid_at = NOW()`,
      [booking.id, booking.total_price, txCode]
    );
    await pool.query(
      "UPDATE bookings SET payment_status = 'paid', booking_status = 'confirmed' WHERE id = ?",
      [booking.id]
    );

    await sendBookingEmail(booking, txCode);

    res.json({
      success: true,
      booking_id: booking.id,
      transaction_code: txCode,
      amount: booking.total_price,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Khách hàng tự hủy đơn đặt phòng của mình
router.put('/:id/cancel', authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM bookings WHERE id = ? AND user_id = ?', [
      req.params.id,
      req.user.id,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn đặt phòng của bạn' });
    }
    const booking = rows[0];
    if (!['pending', 'confirmed'].includes(booking.booking_status)) {
      return res.status(400).json({ message: 'Không thể hủy đơn ở trạng thái hiện tại' });
    }
    const nextPayment = booking.payment_status === 'paid' ? 'refunded' : booking.payment_status;
    await pool.query(
      "UPDATE bookings SET booking_status = 'cancelled', payment_status = ? WHERE id = ?",
      [nextPayment, booking.id]
    );
    res.json({ message: 'Đã hủy đặt phòng thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
