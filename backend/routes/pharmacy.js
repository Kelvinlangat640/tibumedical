import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Pending Prescriptions
router.get('/prescriptions', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT pr.*, p.first_name, p.last_name, u.name AS doctor_name
      FROM prescriptions pr
      JOIN consultations c ON pr.consultation_id = c.id
      JOIN users u ON c.doctor_id = u.id
      JOIN appointments a ON c.appointment_id = a.id
      JOIN patients p ON a.patient_id = p.id
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Dispense Medication
router.put('/dispense/:id', async (req, res) => {
  const { pharmacist_id } = req.body;
  try {
    await db.query(
      `UPDATE prescriptions SET status = 'Dispensed', pharmacist_id = ? WHERE id = ?`,
      [pharmacist_id, req.params.id]
    );
    res.json({ message: 'Prescription dispensed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Drug Inventory
router.get('/inventory', async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT * FROM inventory`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;