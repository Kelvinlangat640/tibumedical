import React, { useState, useEffect } from 'react';
import api from '../services/api';
import './Dashboard.css';

const PharmacyManagement = () => {
  const [activeTab, setActiveTab] = useState('prescriptions');
  const [prescriptions, setPrescriptions] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const [newDrug, setNewDrug] = useState({ name: '', category: '', stock: '', unit_price: '' });

  const fetchData = async () => {
    try {
      const [rxRes, invRes, billRes] = await Promise.all([
        api.get('/api/pharmacy/prescriptions'),
        api.get('/api/pharmacy/inventory'),
        api.get('/api/billing/invoices')
      ]);

      if (Array.isArray(rxRes.data)) setPrescriptions(rxRes.data);
      if (Array.isArray(invRes.data)) setInventory(invRes.data);
      if (Array.isArray(billRes.data)) setInvoices(billRes.data);
    } catch (err) {
      console.error('Error fetching pharmacy data:', err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const getInvoiceStatusForRx = (rx) => {
    if (rx.payment_status) return rx.payment_status;
    const matchedBill = invoices.find(
      (b) => rx.consultation_id && b.consultation_id === rx.consultation_id
    );
    return matchedBill ? matchedBill.payment_status : 'Unpaid';
  };

  const handleDispense = async (rx) => {
    const id = typeof rx === 'object' ? rx.id : rx;
    const invoiceStatus = typeof rx === 'object' ? getInvoiceStatusForRx(rx) : 'Unpaid';

    if (invoiceStatus !== 'Paid') {
      alert('Cannot dispense medication: The patient invoice is still Unpaid. Please settle payment at Cashier/Accounts first.');
      return;
    }

    const medName = typeof rx === 'object' ? (rx.medication || '').toLowerCase() : '';
    const matchedDrug = medName
      ? inventory.find((item) => item.name && medName.includes(String(item.name).toLowerCase()))
      : null;

    try {
      await api.put(`/api/pharmacy/dispense/${id}`, {
        drug_id: matchedDrug ? matchedDrug.id : undefined,
        quantity: 1
      });

      alert(`Prescription ${id} successfully dispensed and inventory updated.`);
      fetchData();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      alert(`Failed to dispense: ${errorMsg}`);
    }
  };

  const handleAddDrug = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/pharmacy/inventory', newDrug);
      alert('Drug added to inventory successfully!');
      setNewDrug({ name: '', category: '', stock: '', unit_price: '' });
      fetchData();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      alert(`Failed to add drug: ${errorMsg}`);
    }
  };

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Pharmacy Portal</div>
        <button
          className={`hms-nav-item ${activeTab === 'prescriptions' ? 'active' : ''}`}
          onClick={() => setActiveTab('prescriptions')}
        >
          Prescriptions Queue ({prescriptions.filter(p => p.status === 'Pending').length})
        </button>
        <button
          className={`hms-nav-item ${activeTab === 'inventory' ? 'active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          Drug Inventory & Pricing
        </button>
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Pharmacy & Medication Management</h1>
          <p className="hms-page-subtitle">Fulfill prescriptions, update real stock levels, and issue medications.</p>
        </div>

        {activeTab === 'prescriptions' && (
          <div className="hms-card">
            <h2 className="hms-card-header">Pending Doctor Prescriptions</h2>
            <div className="hms-table-responsive">
              <table className="hms-table">
                <thead>
                  <tr>
                    <th>Rx ID</th>
                    <th>Patient Name</th>
                    <th>Prescribing Doctor</th>
                    <th>Medication</th>
                    <th>Dosage & Regimen</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((rx) => {
                    const paymentStatus = getInvoiceStatusForRx(rx);
                    const isPaid = paymentStatus === 'Paid';

                    return (
                      <tr key={rx.id}>
                        <td><strong>#RX-{rx.id}</strong></td>
                        <td>{rx.patient_name || 'Patient'}</td>
                        <td>{rx.doctor_name || 'Dr. Smith'}</td>
                        <td>{rx.medication}</td>
                        <td>{rx.dosage}</td>
                        <td>
                          <span className={`hms-badge ${isPaid ? 'hms-badge-success' : 'hms-badge-danger'}`}>
                            {paymentStatus}
                          </span>
                        </td>
                        <td>
                          <span className={`hms-badge ${rx.status === 'Dispensed' ? 'hms-badge-success' : 'hms-badge-warning'}`}>
                            {rx.status || 'Pending'}
                          </span>
                        </td>
                        <td>
                          {rx.status === 'Pending' ? (
                            <button
                              className="hms-btn hms-btn-teal"
                              disabled={!isPaid}
                              title={!isPaid ? 'Invoice must be Paid before dispensing' : 'Dispense medication'}
                              style={!isPaid ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                              onClick={() => handleDispense(rx)}
                            >
                              {isPaid ? 'Dispense' : 'Awaiting Payment'}
                            </button>
                          ) : (
                            <span className="pharmacy-dispensed-text">Completed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {prescriptions.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '20px', color: '#666' }}>No pending prescriptions.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div>
            <div className="hms-card" style={{ marginBottom: '20px' }}>
              <h2 className="hms-card-header">Add New Drug / Update Inventory</h2>
              <form onSubmit={handleAddDrug} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                <div className="hms-form-group" style={{ margin: 0 }}>
                  <label>Drug Name</label>
                  <input type="text" className="hms-form-control" placeholder="e.g. Paracetamol 500mg" required value={newDrug.name} onChange={(e) => setNewDrug({ ...newDrug, name: e.target.value })} />
                </div>
                <div className="hms-form-group" style={{ margin: 0 }}>
                  <label>Category</label>
                  <input type="text" className="hms-form-control" placeholder="e.g. Analgesics" required value={newDrug.category} onChange={(e) => setNewDrug({ ...newDrug, category: e.target.value })} />
                </div>
                <div className="hms-form-group" style={{ margin: 0 }}>
                  <label>Initial Stock Level</label>
                  <input type="number" className="hms-form-control" placeholder="e.g. 200" required value={newDrug.stock} onChange={(e) => setNewDrug({ ...newDrug, stock: e.target.value })} />
                </div>
                <div className="hms-form-group" style={{ margin: 0 }}>
                  <label>Unit Price (KES)</label>
                  <input type="number" step="0.01" className="hms-form-control" placeholder="e.g. 15.00" required value={newDrug.unit_price} onChange={(e) => setNewDrug({ ...newDrug, unit_price: e.target.value })} />
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                  <button type="submit" className="hms-btn hms-btn-primary" style={{ width: '100%' }}>Save Drug</button>
                </div>
              </form>
            </div>

            <div className="hms-card">
              <h2 className="hms-card-header">Pharmaceutical Inventory & Real Pricing</h2>
              <div className="hms-table-responsive">
                <table className="hms-table">
                  <thead>
                    <tr>
                      <th>Item ID</th>
                      <th>Drug Name</th>
                      <th>Category</th>
                      <th>Stock Level</th>
                      <th>Unit Price (KES)</th>
                      <th>Stock Alert</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.map((item) => (
                      <tr key={item.id}>
                        <td><strong>#MED-{item.id}</strong></td>
                        <td>{item.name}</td>
                        <td>{item.category}</td>
                        <td>{item.stock} units</td>
                        <td>KES {Number(item.unit_price).toFixed(2)}</td>
                        <td>
                          {item.stock < 30 ? (
                            <span className="hms-badge hms-badge-danger">Low Stock</span>
                          ) : (
                            <span className="hms-badge hms-badge-success">Optimal</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {inventory.length === 0 && (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: '#666' }}>No inventory items found. Add some above.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default PharmacyManagement;
