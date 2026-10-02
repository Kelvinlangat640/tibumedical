import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Fetch Pending Lab Tests
router.get('/tests', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT lt.id, lt.test_name, lt.status, lt.results, p.first_name, p.last_name, p.id AS patient_id
      FROM lab_tests lt
      JOIN consultations c ON lt.consultation_id = c.id
      JOIN appointments a ON c.appointment_id = a.id
      JOIN patients p ON a.patient_id = p.id
      WHERE lt.status != 'Completed'
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Submit Lab Results
router.put('/results/:id', async (req, res) => {
  const { results, lab_tech_id } = req.body;
  try {
    await db.query(
      `UPDATE lab_tests SET results = ?, lab_tech_id = ?, status = 'Completed' WHERE id = ?`,
      [results, lab_tech_id, req.params.id]
    );
    res.json({ message: 'Lab results updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;