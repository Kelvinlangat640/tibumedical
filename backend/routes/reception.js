import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Search Returning Patients by Phone Number
router.get('/patients/search', async (req, res) => {
  const phoneQuery = String(req.query.phone || '').trim();
  if (!phoneQuery) {
    return res.json([]);
  }

  try {
    const [rows] = await db.query(
      `SELECT id, first_name, last_name, dob, gender, phone, address
       FROM patients
       WHERE phone LIKE ?
       ORDER BY id DESC
       LIMIT 10`,
      [`%${phoneQuery}%`]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error searching patients by phone:', err);
    res.status(500).json({ error: err.message });
  }
});

// Register New Patient OR Queue Returning Patient for Triage
router.post('/register', async (req, res) => {
  const {
    patient_id,
    existing_patient_id,
    first_name,
    last_name,
    dob,
    gender,
    phone,
    address
  } = req.body;

  const existingId = patient_id || existing_patient_id || null;
  const formattedDob = dob || '1990-01-01';

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    let patientId = existingId;
    let isReturning = false;

    if (patientId) {
      const [existingRows] = await conn.query(
        `SELECT id FROM patients WHERE id = ?`,
        [patientId]
      );

      if (existingRows.length > 0) {
        isReturning = true;
        await conn.query(
          `UPDATE patients
           SET first_name = ?, last_name = ?, dob = ?, gender = ?, phone = ?, address = ?
           WHERE id = ?`,
          [first_name, last_name, formattedDob, gender, phone, address || '', patientId]
        );
      } else {
        patientId = null;
      }
    }

    if (!patientId) {
      const [patientResult] = await conn.query(
        `INSERT INTO patients (first_name, last_name, dob, gender, phone, address)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [first_name, last_name, formattedDob, gender, phone, address || '']
      );
      patientId = patientResult.insertId;
    }

    // Push into triage queue
    const [apptResult] = await conn.query(
      `INSERT INTO appointments (patient_id, appointment_date, status, triage_status)
       VALUES (?, NOW(), 'In Queue', 'Waiting Triage')`,
      [patientId]
    );

    await conn.commit();
    res.status(201).json({
      message: isReturning
        ? 'Returning patient queued for triage successfully'
        : 'Patient registered and queued successfully',
      patientId,
      appointmentId: apptResult.insertId,
      returning: isReturning
    });
  } catch (err) {
    await conn.rollback();
    console.error('Error registering/queueing patient:', err);
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// Fetch Active Directory (Latest Appointment Status per Patient)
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
      LEFT JOIN (
        SELECT patient_id, MAX(id) AS latest_appt_id
        FROM appointments
        GROUP BY patient_id
      ) latest ON latest.patient_id = p.id
      LEFT JOIN appointments a ON a.id = latest.latest_appt_id
      ORDER BY p.id DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching patient directory:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;