import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Get Pending / All Prescriptions
router.get('/prescriptions', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT pr.*, p.first_name, p.last_name, 
             CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
             u.name AS doctor_name
      FROM prescriptions pr
      LEFT JOIN consultations c ON pr.consultation_id = c.id
      LEFT JOIN users u ON c.doctor_id = u.id
      LEFT JOIN appointments a ON c.appointment_id = a.id
      LEFT JOIN patients p ON a.patient_id = p.id
      ORDER BY pr.id DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching prescriptions:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get Drug Inventory
router.get('/inventory', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT id, drug_name AS name, category, stock_quantity AS stock, unit_price 
      FROM inventory 
      ORDER BY drug_name ASC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching inventory:', err);
    res.status(500).json({ error: err.message });
  }
});

// Add New Drug / Update Inventory
router.post('/inventory', async (req, res) => {
  const { name, category, stock, unit_price } = req.body;

  if (!name || !category || stock === undefined || unit_price === undefined) {
    return res.status(400).json({ error: 'Missing required drug inventory fields.' });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO inventory (drug_name, category, stock_quantity, unit_price) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE stock_quantity = stock_quantity + VALUES(stock_quantity), unit_price = VALUES(unit_price)`,
      [name, category, Number(stock), Number(unit_price)]
    );
    res.json({ message: 'Drug inventory saved successfully', id: result.insertId });
  } catch (err) {
    console.error('Error saving inventory drug:', err);
    res.status(500).json({ error: err.message });
  }
});

// Dispense Medication (Deducts stock & updates prescription status)
router.put('/dispense/:id', async (req, res) => {
  const prescriptionId = req.params.id;
  const { pharmacist_id, drug_id, quantity = 1 } = req.body;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Check prescription status
    const [rxRows] = await conn.query(`SELECT * FROM prescriptions WHERE id = ?`, [prescriptionId]);
    if (rxRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Prescription not found.' });
    }

    const rx = rxRows[0];
    if (rx.status === 'Dispensed') {
      await conn.rollback();
      return res.status(400).json({ error: 'Prescription has already been dispensed.' });
    }

    // 2. If a specific drug_id is provided, check stock and deduct
    if (drug_id) {
      const [drugRows] = await conn.query(`SELECT * FROM inventory WHERE id = ?`, [drug_id]);
      if (drugRows.length > 0) {
        const drug = drugRows[0];
        const qtyToDeduct = Number(quantity);

        if (drug.stock_quantity < qtyToDeduct) {
          await conn.rollback();
          return res.status(400).json({ error: `Insufficient stock for ${drug.drug_name}. Available: ${drug.stock_quantity}` });
        }

        // Deduct inventory stock
        await conn.query(
          `UPDATE inventory SET stock_quantity = stock_quantity - ? WHERE id = ?`,
          [qtyToDeduct, drug_id]
        );
      }
    }

    // 3. Mark prescription as Dispensed
    await conn.query(
      `UPDATE prescriptions SET status = 'Dispensed', pharmacist_id = ? WHERE id = ?`,
      [pharmacist_id || 1, prescriptionId]
    );

    await conn.commit();
    res.json({ message: 'Prescription dispensed successfully and inventory updated.' });
  } catch (err) {
    await conn.rollback();
    console.error('Error in /dispense:', err);
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

export default router;