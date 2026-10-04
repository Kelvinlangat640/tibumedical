import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Get Invoices
router.get('/invoices', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        i.*, 
        COALESCE(p.first_name, 'Patient') AS first_name, 
        COALESCE(p.last_name, CONCAT('#', i.patient_id)) AS last_name 
      FROM invoices i
      LEFT JOIN patients p ON i.patient_id = p.id
      ORDER BY i.id DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching invoices:', err);
    res.status(500).json({ error: err.message });
  }
});

// Settle Invoice Payment
router.put('/pay/:id', async (req, res) => {
  const { cashier_id, payment_method } = req.body;
  try {
    await db.query(
      `UPDATE invoices SET payment_status = 'Paid', payment_method = ?, cashier_id = ? WHERE id = ?`,
      [payment_method || 'Cash', cashier_id || 1, req.params.id]
    );
    res.json({ message: 'Payment successfully processed' });
  } catch (err) {
    console.error('Error settling payment:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;