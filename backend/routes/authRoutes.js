import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const router = express.Router();

// Allowed roles based on system workflow
const ROLES = [
  'Super Admin',
  'Hospital Administrator',
  'Receptionist',
  'Doctor/Clinician',
  'Nurse',
  'Laboratory Technician',
  'Pharmacist',
  'Cashier/Accountant',
  'Patient'
];

// Register Route
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Please fill in all required fields.' });
    }

    if (!ROLES.includes(role)) {
      return res.status(400).json({ message: `Invalid role specified. Allowed roles are: ${ROLES.join(', ')}` });
    }

    // Check for missing JWT_SECRET early
    if (!process.env.JWT_SECRET) {
      console.error('CRITICAL ERROR: JWT_SECRET environment variable is missing.');
      return res.status(500).json({ message: 'Server configuration error.' });
    }

    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userId = await User.create({
      name,
      email,
      password: hashedPassword,
      role
    });

    const token = jwt.sign(
      { id: userId, role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: { id: userId, name, email, role }
    });
  } catch (error) {
    console.error('Registration Error:', error); // Check terminal console for full error
    res.status(500).json({ message: 'Server error during registration.', error: error.message });
  }
});

// Login Route
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide both email and password.' });
    }

    if (!process.env.JWT_SECRET) {
      console.error('CRITICAL ERROR: JWT_SECRET environment variable is missing.');
      return res.status(500).json({ message: 'Server configuration error.' });
    }

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Server error during authentication.', error: error.message });
  }
});

export default router;