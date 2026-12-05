const express = require('express');
const pool = require('../config/db');

const router = express.Router();

// Tìm kiếm & lọc khách sạn (thành phố, khoảng giá, loại phòng, sắp xếp, phân trang)
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const offset = (page - 1) * limit;
    const search = req.query.search ? `%${req.query.search}%` : null;
    const city = req.query.city || null;
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const roomType = req.query.roomType ? `%${req.query.roomType}%` : null;

    const sortMap = {
      name: 'h.name',
      min_price: 'min_price',
      created_at: 'h.created_at',
    };
    const sortBy = sortMap[req.query.sortBy] || 'h.created_at';
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC';

    const conditions = ["h.status = 'active'"];
    const params = [];

    if (search) {
      conditions.push('(h.name LIKE ? OR h.address LIKE ?)');
      params.push(search, search);
    }
    if (city) {
      conditions.push('h.city = ?');
      params.push(city);
    }
    if (minPrice !== null) {
      conditions.push('rt.price_per_night >= ?');
      params.push(minPrice);
    }
    if (maxPrice !== null) {
      conditions.push('rt.price_per_night <= ?');
      params.push(maxPrice);
    }
    if (roomType) {
      conditions.push('(rt.name LIKE ? OR rt.bed_type LIKE ?)');
      params.push(roomType, roomType);
    }

    const whereClause = conditions.join(' AND ');
    const [rows] = await pool.query(
      `SELECT h.*, MIN(rt.price_per_night) AS min_price
       FROM hotels h
       LEFT JOIN room_types rt ON h.id = rt.hotel_id
       WHERE ${whereClause}
       GROUP BY h.id
       ORDER BY ${sortBy} ${order}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(DISTINCT h.id) AS total
       FROM hotels h
       LEFT JOIN room_types rt ON h.id = rt.hotel_id
       WHERE ${whereClause}`,
      params
    );
    const total = countRows[0]?.total || 0;

    res.json({
      data: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Chi tiết khách sạn + danh sách loại phòng
router.get('/:id', async (req, res) => {
  try {
    const [hotels] = await pool.query('SELECT * FROM hotels WHERE id = ?', [req.params.id]);
    if (hotels.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy khách sạn' });
    }
    const [roomTypes] = await pool.query('SELECT * FROM room_types WHERE hotel_id = ?', [req.params.id]);
    res.json({ hotel: hotels[0], roomTypes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
