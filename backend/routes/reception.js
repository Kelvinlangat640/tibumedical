import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Register Patient & Create Queue Appointment
router.post('/register', async (req, res) => {
  const { first_name, last_name, dob, gender, phone, address } = req.body;
  try {
    const [patientResult] = await db.query(
      `INSERT INTO patients (first_name, last_name, dob, gender, phone, address) VALUES (?, ?, ?, ?, ?, ?)`,
      [first_name, last_name, dob || '1990-01-01', gender, phone, address || '']
    );

    const patientId = patientResult.insertId;

    // Push into queue
    await db.query(
      `INSERT INTO appointments (patient_id, appointment_date, status, triage_status) VALUES (?, NOW(), 'In Queue', 'Waiting Triage')`,
      [patientId]
    );

    res.status(201).json({ message: 'Patient registered and queued successfully', patientId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fetch Active Directory
router.get('/patients', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        p.id, 
        p.first_name, 
        p.last_name, 
        p.dob, 
        p.gender, 
        p.phone, 
        p.address,
        a.id AS appointment_id, 
        COALESCE(a.triage_status, 'Waiting Triage') AS triage_status,
        a.status AS appointment_status
      FROM patients p 
      LEFT JOIN appointments a ON p.id = a.patient_id 
      ORDER BY p.id DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;