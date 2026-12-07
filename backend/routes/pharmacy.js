import express from 'express';
import db from '../config/db.js';

const router = express.Router();

// Helper to verify whether the related invoice in `invoices` is settled ('Paid')
const isPrescriptionPaid = async (conn, rx, consultationRow) => {
  const consultationId = rx.consultation_id || consultationRow?.id || null;
  const patientId = consultationRow?.patient_id || null;

  if (!consultationId && !patientId) {
    return { paid: false, reason: 'No billing invoice found for this prescription.' };
  }

  let invoiceRows = [];
  if (consultationId) {
    const [rows] = await conn.query(
      `SELECT id, payment_status FROM invoices WHERE consultation_id = ? ORDER BY id DESC LIMIT 1`,
      [consultationId]
    );
    invoiceRows = rows;
  }

  if (invoiceRows.length === 0 && patientId) {
    const [rows] = await conn.query(
      `SELECT id, payment_status FROM invoices WHERE patient_id = ? ORDER BY id DESC LIMIT 1`,
      [patientId]
    );
    invoiceRows = rows;
  }

  if (invoiceRows.length === 0) {
    return { paid: false, reason: 'Invoice has not been generated or settled yet.' };
  }

  if (invoiceRows[0].payment_status !== 'Paid') {
    return {
      paid: false,
      reason: `Invoice #${invoiceRows[0].id} is currently ${invoiceRows[0].payment_status}. Payment must be settled before dispensing.`
    };
  }

  return { paid: true };
};

// Get Pending / All Prescriptions + Invoice Payment Status
router.get('/prescriptions', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT pr.*,
             p.first_name,
             p.last_name,
             CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
             u.name AS doctor_name,
             COALESCE(inv_c.id, inv_p.id) AS invoice_id,
             COALESCE(inv_c.payment_status, inv_p.payment_status, 'Unpaid') AS payment_status
      FROM prescriptions pr
      LEFT JOIN consultations c ON pr.consultation_id = c.id
      LEFT JOIN users u ON c.doctor_id = u.id
      LEFT JOIN appointments a ON c.appointment_id = a.id
      LEFT JOIN patients p ON a.patient_id = p.id
      LEFT JOIN invoices inv_c ON inv_c.id = (
        SELECT id FROM invoices WHERE consultation_id = c.id ORDER BY id DESC LIMIT 1
      )
      LEFT JOIN invoices inv_p ON inv_p.id = (
        SELECT id FROM invoices WHERE patient_id = a.patient_id ORDER BY id DESC LIMIT 1
      )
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

// Shared handler for dispensing medication (blocks if unpaid, deducts stock & updates status)
const handleDispensePrescription = async (req, res) => {
  const prescriptionId = req.params.id;
  const { pharmacist_id, drug_id, quantity = 1 } = req.body || {};
  const qtyToDeduct = Math.max(1, Number(quantity) || 1);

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

    // 2. Verify invoice payment status before dispensing
    let consultationRow = null;
    if (rx.consultation_id) {
      const [cRows] = await conn.query(
        `SELECT c.id, a.patient_id FROM consultations c LEFT JOIN appointments a ON c.appointment_id = a.id WHERE c.id = ?`,
        [rx.consultation_id]
      );
      if (cRows.length > 0) consultationRow = cRows[0];
    }

    const paymentCheck = await isPrescriptionPaid(conn, rx, consultationRow);
    if (!paymentCheck.paid) {
      await conn.rollback();
      return res.status(400).json({ error: paymentCheck.reason });
    }

    // 3. Deduct stock from inventory (by drug_id or by matching drug_name against rx.medication)
    if (drug_id) {
      const [drugRows] = await conn.query(
        `SELECT * FROM inventory WHERE id = ? FOR UPDATE`,
        [drug_id]
      );
      if (drugRows.length > 0) {
        const drug = drugRows[0];
        if (drug.stock_quantity < qtyToDeduct) {
          await conn.rollback();
          return res.status(400).json({
            error: `Insufficient stock for ${drug.drug_name}. Available: ${drug.stock_quantity}`
          });
        }
        await conn.query(
          `UPDATE inventory SET stock_quantity = stock_quantity - ? WHERE id = ?`,
          [qtyToDeduct, drug_id]
        );
      }
    } else if (rx.medication) {
      const [allDrugs] = await conn.query(`SELECT * FROM inventory FOR UPDATE`);
      const medText = String(rx.medication).toLowerCase();
      const matchedDrugs = allDrugs.filter((d) =>
        d.drug_name && medText.includes(String(d.drug_name).toLowerCase())
      );

      for (const drug of matchedDrugs) {
        if (drug.stock_quantity < qtyToDeduct) {
          await conn.rollback();
          return res.status(400).json({
            error: `Insufficient stock for ${drug.drug_name}. Available: ${drug.stock_quantity}`
          });
        }
        await conn.query(
          `UPDATE inventory SET stock_quantity = stock_quantity - ? WHERE id = ?`,
          [qtyToDeduct, drug.id]
        );
      }
    }

    // 4. Mark prescription as Dispensed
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
};

router.put('/dispense/:id', handleDispensePrescription);
router.post('/dispense/:id', handleDispensePrescription);

export default router;