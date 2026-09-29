import express from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import db from '../config/db.js';

const router = express.Router();

// Patient registration: Access allowed for Receptionist, Hospital Administrator, and Super Admin[span_1](start_span)[span_1](end_span)
router.post(
  '/register',
  authenticateToken,
  authorizeRoles('Super Admin', 'Hospital Administrator', 'Receptionist'),
  async (req, res) => {
    try {
      const { first_name, last_name, dob, gender, phone, address } = req.body;

      const [result] = await db.query(
        `INSERT INTO patients (first_name, last_name, dob, gender, phone, address) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [first_name, last_name, dob, gender, phone, address]
      );

      res.status(201).json({
        message: 'Patient registered successfully.',
        patientId: result.insertId
      });
    } catch (error) {
      res.status(500).json({ message: 'Error registering patient.', error: error.message });
    }
  }
);

// Get all patient records (accessible to doctors, nurses, admins, receptionists)[span_2](start_span)[span_2](end_span)
router.get(
  '/',
  authenticateToken,
  authorizeRoles('Super Admin', 'Hospital Administrator', 'Receptionist', 'Doctor/Clinician', 'Nurse'),
  async (req, res) => {
    try {
      const [patients] = await db.query('SELECT * FROM patients ORDER BY created_at DESC');
      res.json(patients);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching patients.', error: error.message });
    }
  }
);

export default router;