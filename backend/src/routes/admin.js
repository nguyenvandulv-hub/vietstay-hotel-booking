const express = require('express');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('admin'));

// Quản lý tài khoản (phân trang, tìm kiếm, lọc role, sắp xếp)
router.get('/users', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const offset = (page - 1) * limit;
    const search = req.query.search ? `%${req.query.search}%` : null;
    const role = req.query.role || null;
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC';

    const conditions = ['1=1'];
    const params = [];
    if (search) {
      conditions.push('(full_name LIKE ? OR email LIKE ?)');
      params.push(search, search);
    }
    if (role) {
      conditions.push('role = ?');
      params.push(role);
    }

    const where = conditions.join(' AND ');
    const [rows] = await pool.query(
      `SELECT id, full_name, email, phone, role, status, is_verified, created_at
       FROM users WHERE ${where} ORDER BY created_at ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users WHERE ${where}`, params);
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/users/:id', async (req, res) => {
  try {
    const { full_name, phone, role, status } = req.body;
    await pool.query('UPDATE users SET full_name=?, phone=?, role=?, status=? WHERE id=?', [
      full_name,
      phone,
      role,
      status,
      req.params.id,
    ]);
    res.json({ message: 'Cập nhật tài khoản thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'Xóa tài khoản thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Quản lý khách sạn (phân trang, tìm kiếm, lọc thành phố, sắp xếp)
router.get('/hotels', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);
    const offset = (page - 1) * limit;
    const search = req.query.search ? `%${req.query.search}%` : null;
    const city = req.query.city || null;
    const order = req.query.order === 'asc' ? 'ASC' : 'DESC';

    const conditions = ['1=1'];
    const params = [];
    if (search) {
      conditions.push('(name LIKE ? OR address LIKE ?)');
      params.push(search, search);
    }
    if (city) {
      conditions.push('city = ?');
      params.push(city);
    }

    const where = conditions.join(' AND ');
    const [rows] = await pool.query(
      `SELECT * FROM hotels WHERE ${where} ORDER BY created_at ${order} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM hotels WHERE ${where}`, params);
    res.json({ data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/hotels', async (req, res) => {
  try {
    const { owner_id, name, city, address, description, thumbnail_url } = req.body;
    const [result] = await pool.query(
      'INSERT INTO hotels (owner_id, name, city, address, description, thumbnail_url) VALUES (?, ?, ?, ?, ?, ?)',
      [owner_id || null, name, city, address, description || '', thumbnail_url || '']
    );
    res.status(201).json({ id: result.insertId, message: 'Thêm khách sạn thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/hotels/:id', async (req, res) => {
  try {
    const { name, city, address, description, thumbnail_url, status } = req.body;
    await pool.query(
      'UPDATE hotels SET name=?, city=?, address=?, description=?, thumbnail_url=?, status=? WHERE id=?',
      [name, city, address, description, thumbnail_url, status || 'active', req.params.id]
    );
    res.json({ message: 'Cập nhật khách sạn thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/hotels/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM hotels WHERE id = ?', [req.params.id]);
    res.json({ message: 'Xóa khách sạn thành công' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
