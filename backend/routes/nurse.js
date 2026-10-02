import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Get Queue Pending Triage
router.get('/queue', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        a.id AS appointment_id, 
        p.id AS patient_id, 
        p.first_name, 
        p.last_name, 
        p.dob, 
        p.gender,
        p.phone
      FROM appointments a 
      JOIN patients p ON a.patient_id = p.id 
      WHERE a.triage_status = 'Waiting Triage' AND a.status = 'In Queue'
      ORDER BY a.id ASC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save Vitals & Route to Doctor
router.post('/vitals', async (req, res) => {
  const { appointment_id, patient_id, nurse_id, bp, temperature, pulse, weight, urgency_level } = req.body;
  try {
    await db.query(
      `INSERT INTO vitals (appointment_id, patient_id, nurse_id, bp, temperature, pulse, weight, urgency_level) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [appointment_id, patient_id, nurse_id || 1, bp, temperature, pulse, weight, urgency_level || 'Normal']
    );

    await db.query(
      `UPDATE appointments SET triage_status = 'Triage Completed' WHERE id = ?`,
      [appointment_id]
    );

    res.json({ message: 'Vitals logged and routed to doctor' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;