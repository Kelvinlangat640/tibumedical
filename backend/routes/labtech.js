import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Fetch Pending Lab Tests (Using LEFT JOIN so missing joins never hide lab records)
router.get('/tests', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        lt.id, 
        lt.test_name, 
        lt.status, 
        lt.results,
        COALESCE(p.first_name, 'Patient') AS first_name,
        COALESCE(p.last_name, CONCAT('#', lt.consultation_id)) AS last_name,
        COALESCE(p.id, c.appointment_id, lt.consultation_id) AS patient_id,
        c.appointment_id
      FROM lab_tests lt
      LEFT JOIN consultations c ON lt.consultation_id = c.id
      LEFT JOIN appointments a ON c.appointment_id = a.id
      LEFT JOIN patients p ON a.patient_id = p.id
      WHERE LOWER(lt.status) = 'pending'
      ORDER BY lt.id DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching lab tests:', err);
    res.status(500).json({ error: err.message });
  }
});

// Submit Lab Results & Route Patient Back to Doctor
router.put('/results/:id', async (req, res) => {
  const { results, lab_tech_id } = req.body;
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Update Lab Test Status and Results
    await conn.query(
      `UPDATE lab_tests SET results = ?, lab_tech_id = ?, status = 'Completed' WHERE id = ?`,
      [results, lab_tech_id || 1, req.params.id]
    );

    // 2. Fetch associated Consultation ID & Appointment ID
    const [labRows] = await conn.query(
      `SELECT lt.consultation_id, c.appointment_id 
       FROM lab_tests lt 
       LEFT JOIN consultations c ON lt.consultation_id = c.id 
       WHERE lt.id = ?`,
      [req.params.id]
    );

    if (labRows.length > 0 && labRows[0].appointment_id) {
      // Update appointment status to ready for doctor review
      await conn.query(
        `UPDATE appointments SET status = 'Awaiting Doctor Review' WHERE id = ?`,
        [labRows[0].appointment_id]
      );
    }

    await conn.commit();
    res.json({ message: 'Lab results updated successfully and returned to doctor dashboard.' });
  } catch (err) {
    await conn.rollback();
    console.error('Error submitting lab results:', err);
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

export default router;