import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Get Patients Ready for Doctor Consultation
router.get('/queue', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT a.id AS appointment_id, p.id AS patient_id, p.first_name, p.last_name, 
             v.bp, v.temperature, v.pulse, v.weight, v.urgency_level
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN vitals v ON a.id = v.appointment_id
      WHERE a.triage_status = 'Triage Completed' AND a.status = 'In Queue'
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create Consultation, Lab Requisition, and Prescription
router.post('/consultation', async (req, res) => {
  const { appointment_id, doctor_id, symptoms, diagnosis, notes, lab_tests, prescriptions, patient_id, total_fee } = req.body;
  
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Insert Consultation
    const [consultRes] = await conn.query(
      `INSERT INTO consultations (appointment_id, doctor_id, symptoms, diagnosis, notes) VALUES (?, ?, ?, ?, ?)`,
      [appointment_id, doctor_id, symptoms, diagnosis, notes]
    );
    const consultationId = consultRes.insertId;

    // 2. Insert Lab Order if exists
    if (lab_tests && lab_tests.length > 0) {
      await conn.query(
        `INSERT INTO lab_tests (consultation_id, test_name, status) VALUES (?, ?, 'Pending')`,
        [consultationId, lab_tests]
      );
    }

    // 3. Insert Prescription if exists
    if (prescriptions && prescriptions.medication) {
      await conn.query(
        `INSERT INTO prescriptions (consultation_id, medication, dosage, instructions, status) VALUES (?, ?, ?, ?, 'Pending')`,
        [consultationId, prescriptions.medication, prescriptions.dosage, prescriptions.instructions]
      );
    }

    // 4. Generate Unpaid Invoice
    await conn.query(
      `INSERT INTO invoices (patient_id, consultation_id, amount, payment_status) VALUES (?, ?, ?, 'Unpaid')`,
      [patient_id, consultationId, total_fee || 1500.00]
    );

    // Update appointment status
    await conn.query(`UPDATE appointments SET status = 'Completed', triage_status = 'With Doctor' WHERE id = ?`, [appointment_id]);

    await conn.commit();
    res.json({ message: 'Consultation completed and medical orders created' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

export default router;