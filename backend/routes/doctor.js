import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Get Patients Ready for Initial Doctor Consultation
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

// Get Patients whose Lab Results are Completed and awaiting final Consultation
router.get('/lab-results-queue', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        c.id AS consultation_id, 
        c.appointment_id, 
        COALESCE(p.id, a.patient_id, c.appointment_id, lt.consultation_id) AS patient_id, 
        COALESCE(p.first_name, 'Patient') AS first_name, 
        COALESCE(p.last_name, CONCAT('#', c.id)) AS last_name, 
        c.symptoms, 
        lt.id AS lab_test_id, 
        lt.test_name, 
        lt.results AS lab_results, 
        v.bp, v.temperature, v.pulse, v.weight, v.urgency_level
      FROM lab_tests lt
      LEFT JOIN consultations c ON lt.consultation_id = c.id
      LEFT JOIN appointments a ON c.appointment_id = a.id
      LEFT JOIN patients p ON a.patient_id = p.id
      LEFT JOIN vitals v ON a.id = v.appointment_id
      WHERE LOWER(lt.status) = 'completed'
        AND COALESCE(a.status, '') != 'Completed'
        AND COALESCE(a.triage_status, '') != 'Doctor Completed'
      ORDER BY lt.id DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching lab results queue:', err);
    res.status(500).json({ error: err.message });
  }
});

// Live Drug Autocomplete Search (For Doctor Prescription Field)
router.get('/drugs/search', async (req, res) => {
  const query = req.query.q || '';
  try {
    const [rows] = await db.query(
      `SELECT id, drug_name AS name, category, stock_quantity AS stock, unit_price 
       FROM inventory 
       WHERE drug_name LIKE ? OR category LIKE ? 
       ORDER BY drug_name ASC 
       LIMIT 10`,
      [`%${query}%`, `%${query}%`]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error searching drug inventory:', err);
    res.status(500).json({ error: err.message });
  }
});

// 1. Request Lab Test Only (Without requiring Diagnosis or Prescription)
router.post('/request-lab', async (req, res) => {
  const { appointment_id, doctor_id, symptoms, lab_tests } = req.body;

  if (!appointment_id || !lab_tests) {
    return res.status(400).json({ error: 'Missing appointment ID or lab test details.' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Check if consultation record already exists for this appointment
    const [existingConsult] = await conn.query(
      `SELECT id FROM consultations WHERE appointment_id = ?`,
      [appointment_id]
    );

    let consultationId;
    if (existingConsult.length > 0) {
      consultationId = existingConsult[0].id;
      await conn.query(
        `UPDATE consultations SET symptoms = ?, doctor_id = ? WHERE id = ?`,
        [symptoms || 'Symptoms Recorded', doctor_id || 1, consultationId]
      );
    } else {
      const [consultRes] = await conn.query(
        `INSERT INTO consultations (appointment_id, doctor_id, symptoms, diagnosis, notes) VALUES (?, ?, ?, 'Pending Lab Results', '')`,
        [appointment_id, doctor_id || 1, symptoms || 'Symptoms Recorded']
      );
      consultationId = consultRes.insertId;
    }

    // Insert Lab Order with status 'Pending'
    await conn.query(
      `INSERT INTO lab_tests (consultation_id, test_name, status) VALUES (?, ?, 'Pending')`,
      [consultationId, lab_tests]
    );

    // Update appointment status
    await conn.query(
      `UPDATE appointments SET status = 'Awaiting Lab Results' WHERE id = ?`,
      [appointment_id]
    );

    await conn.commit();
    res.json({ message: 'Lab request successfully sent to Laboratory', consultation_id: consultationId });
  } catch (err) {
    await conn.rollback();
    console.error('Error in /request-lab:', err);
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// 2. Complete Final Consultation (Diagnosis, Prescriptions, Additional Notes)
router.post('/consultation', async (req, res) => {
  const { 
    appointment_id, 
    consultation_id, 
    doctor_id, 
    symptoms,
    diagnosis, 
    notes, 
    lab_tests, 
    prescriptions, 
    patient_id, 
    total_fee 
  } = req.body;
  
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    let currentConsultationId = consultation_id;

    if (currentConsultationId) {
      // Update existing consultation (e.g., patient returned from Lab)
      await conn.query(
        `UPDATE consultations SET diagnosis = ?, notes = ? WHERE id = ?`,
        [diagnosis, notes, currentConsultationId]
      );
    } else {
      // Insert brand new full consultation directly
      const [consultRes] = await conn.query(
        `INSERT INTO consultations (appointment_id, doctor_id, symptoms, diagnosis, notes) VALUES (?, ?, ?, ?, ?)`,
        [appointment_id, doctor_id || 1, symptoms, diagnosis, notes]
      );
      currentConsultationId = consultRes.insertId;

      // Insert Lab Order if specified
      if (lab_tests && lab_tests.trim() !== '') {
        await conn.query(
          `INSERT INTO lab_tests (consultation_id, test_name, status) VALUES (?, ?, 'Pending')`,
          [currentConsultationId, lab_tests]
        );
      }
    }

    // Insert Prescription if specified
    if (prescriptions && prescriptions.medication) {
      await conn.query(
        `INSERT INTO prescriptions (consultation_id, medication, dosage, instructions, status) VALUES (?, ?, ?, ?, 'Pending')`,
        [currentConsultationId, prescriptions.medication, prescriptions.dosage, prescriptions.instructions]
      );
    }

    // Generate Unpaid Invoice for Cashier / Billing
    await conn.query(
      `INSERT INTO invoices (patient_id, consultation_id, amount, payment_status) VALUES (?, ?, ?, 'Unpaid')`,
      [patient_id || 1, currentConsultationId, total_fee || 0]
    );

    // Update appointment status to Completed for Pharmacy/Cashier stage
    if (appointment_id) {
      await conn.query(
        `UPDATE appointments SET status = 'Completed', triage_status = 'Doctor Completed' WHERE id = ?`,
        [appointment_id]
      );
    }

    await conn.commit();
    res.json({ message: 'Consultation finalized and passed to Cashier & Pharmacy' });
  } catch (err) {
    await conn.rollback();
    console.error('Error in /consultation:', err);
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

export default router;