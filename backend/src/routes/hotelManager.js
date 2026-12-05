const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('hotel', 'admin'));

// Danh sách loại phòng (phân trang, tìm kiếm, sắp xếp, lọc)
router.get('/room-types', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const offset = (page - 1) * limit;
    const search = req.query.search ? `%${req.query.search}%` : null;
    const hotelId = req.query.hotel_id || null;
    const sortBy = ['price_per_night', 'name', 'total_rooms'].includes(req.query.sortBy)
      ? req.query.sortBy
      : 'id';
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC';

    const conditions = ['1=1'];
    const params = [];
    if (req.user.role === 'hotel') {
      conditions.push('h.owner_id = ?');
      params.push(req.user.id);
    }
    if (search) {
      conditions.push('(rt.name LIKE ? OR rt.bed_type LIKE ?)');
      params.push(search, search);
    }
    if (hotelId) {
      conditions.push('rt.hotel_id = ?');
      params.push(hotelId);
    }

    const where = conditions.join(' AND ');
    const [rows] = await pool.query(
      `SELECT rt.*, h.name AS hotel_name FROM room_types rt
       JOIN hotels h ON rt.hotel_id = h.id
       WHERE ${where} ORDER BY rt.${sortBy} ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM room_types rt JOIN hotels h ON rt.hotel_id = h.id WHERE ${where}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Thêm loại phòng
router.post('/room-types', async (req, res) => {
  try {
    const { hotel_id, name, bed_type, room_direction, has_bathtub, amenities, price_per_night, total_rooms, images } = req.body;
    const [result] = await pool.query(
      `INSERT INTO room_types (hotel_id, name, bed_type, room_direction, has_bathtub, amenities, price_per_night, total_rooms, images)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        hotel_id,
        name,
        bed_type || '',
        room_direction || '',
        Boolean(has_bathtub),
        JSON.stringify(amenities || []),
        price_per_night,
        total_rooms,
        JSON.stringify(images || []),
      ]
    );
    res.status(201).json({ id: result.insertId, message: 'Thêm loại phòng thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Sửa loại phòng
router.put('/room-types/:id', async (req, res) => {
  try {
    const { name, bed_type, room_direction, has_bathtub, amenities, price_per_night, total_rooms, images } = req.body;
    await pool.query(
      `UPDATE room_types SET name=?, bed_type=?, room_direction=?, has_bathtub=?, amenities=?, price_per_night=?, total_rooms=?, images=? WHERE id=?`,
      [
        name,
        bed_type,
        room_direction,
        Boolean(has_bathtub),
        JSON.stringify(amenities || []),
        price_per_night,
        total_rooms,
        JSON.stringify(images || []),
        req.params.id,
      ]
    );
    res.json({ message: 'Cập nhật loại phòng thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Xóa loại phòng
router.delete('/room-types/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM room_types WHERE id = ?', [req.params.id]);
    res.json({ message: 'Xóa loại phòng thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Cập nhật trạng thái sẵn có của phòng theo ngày
router.put('/availability', async (req, res) => {
  try {
    const { room_type_id, date, available_count, is_blocked } = req.body;
    await pool.query(
      `INSERT INTO room_availability (room_type_id, date, available_count, is_blocked)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE available_count = VALUES(available_count), is_blocked = VALUES(is_blocked)`,
      [room_type_id, date, available_count, Boolean(is_blocked)]
    );
    res.json({ message: 'Cập nhật trạng thái phòng theo ngày thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Danh sách đặt phòng (phân trang, tìm kiếm, lọc trạng thái, sắp xếp)
router.get('/bookings', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const offset = (page - 1) * limit;
    const search = req.query.search ? `%${req.query.search}%` : null;
    const status = req.query.status || null;
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC';

    const conditions = ['1=1'];
    const params = [];
    if (req.user.role === 'hotel') {
      conditions.push('h.owner_id = ?');
      params.push(req.user.id);
    }
    if (search) {
      conditions.push('(b.guest_name LIKE ? OR b.guest_phone LIKE ?)');
      params.push(search, search);
    }
    if (status) {
      conditions.push('b.booking_status = ?');
      params.push(status);
    }

    const where = conditions.join(' AND ');
    const [rows] = await pool.query(
      `SELECT b.*, rt.name AS room_type_name, h.name AS hotel_name
       FROM bookings b
       JOIN room_types rt ON b.room_type_id = rt.id
       JOIN hotels h ON rt.hotel_id = h.id
       WHERE ${where} ORDER BY b.created_at ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM bookings b
       JOIN room_types rt ON b.room_type_id = rt.id
       JOIN hotels h ON rt.hotel_id = h.id
       WHERE ${where}`,
      params
    );
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Cập nhật trạng thái đặt phòng theo luồng hợp lệ
const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['checked_in', 'cancelled'],
  checked_in: [],
  cancelled: [],
};

router.put('/bookings/:id/status', async (req, res) => {
  try {
    const { booking_status } = req.body;
    if (!['pending', 'confirmed', 'checked_in', 'cancelled'].includes(booking_status)) {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
    }
    const [rows] = await pool.query('SELECT booking_status, payment_status FROM bookings WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn đặt phòng' });
    }
    const { booking_status: currentStatus, payment_status: currentPayment } = rows[0];
    if (currentStatus !== booking_status && !ALLOWED_TRANSITIONS[currentStatus]?.includes(booking_status)) {
      return res.status(400).json({ message: `Không thể chuyển từ "${currentStatus}" sang "${booking_status}"` });
    }
    let nextPayment = currentPayment;
    if (booking_status === 'checked_in' && currentPayment === 'unpaid') nextPayment = 'paid';
    if (booking_status === 'cancelled' && currentPayment === 'paid') nextPayment = 'refunded';

    await pool.query('UPDATE bookings SET booking_status = ?, payment_status = ? WHERE id = ?', [
      booking_status,
      nextPayment,
      req.params.id,
    ]);
    res.json({ message: 'Cập nhật trạng thái đặt phòng thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Thống kê danh sách phòng và trạng thái theo khoảng thời gian
router.get('/stats', async (req, res) => {
  try {
    const { from, to } = req.query;
    const fromDate = from || '2026-01-01';
    const toDate = to || '2026-12-31';

    const ownerFilter = req.user.role === 'hotel' ? 'WHERE h.owner_id = ?' : '';
    const statsParams = req.user.role === 'hotel' ? [fromDate, toDate, req.user.id] : [fromDate, toDate];

    const [rows] = await pool.query(
      `SELECT rt.id, rt.name AS room_type_name, h.name AS hotel_name, rt.total_rooms,
              COALESCE(SUM(CASE WHEN b.booking_status != 'cancelled' THEN b.quantity ELSE 0 END), 0) AS booked_rooms,
              COALESCE(SUM(CASE WHEN b.booking_status = 'checked_in' THEN b.quantity ELSE 0 END), 0) AS checked_in_rooms,
              COALESCE(SUM(CASE WHEN b.booking_status = 'cancelled' THEN b.quantity ELSE 0 END), 0) AS cancelled_rooms
       FROM room_types rt
       JOIN hotels h ON rt.hotel_id = h.id
       LEFT JOIN bookings b ON rt.id = b.room_type_id AND b.check_in >= ? AND b.check_out <= ?
       ${ownerFilter}
       GROUP BY rt.id`,
      statsParams
    );
    res.json({ data: rows, range: { from: fromDate, to: toDate } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
