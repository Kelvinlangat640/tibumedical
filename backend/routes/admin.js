import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../config/db.js';

const router = express.Router();

// Get All Users
router.get('/users', async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT id, name, email, role, created_at FROM users ORDER BY id DESC`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create Staff User Account
router.post('/users', async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password || '123456', 10);
    await db.query(
      `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`,
      [name, email, hashedPassword, role]
    );
    res.status(201).json({ message: 'Staff user created successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Executive Metrics
router.get('/analytics', async (req, res) => {
  try {
    const [[patients]] = await db.query(`SELECT COUNT(*) AS total_patients FROM patients`);
    const [[users]] = await db.query(`SELECT COUNT(*) AS total_staff FROM users`);
    const [[revenue]] = await db.query(`SELECT SUM(amount) AS total_revenue FROM invoices WHERE payment_status = 'Paid'`);
    
    res.json({
      total_patients: patients.total_patients,
      total_staff: users.total_staff,
      total_revenue: revenue.total_revenue || 0
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;