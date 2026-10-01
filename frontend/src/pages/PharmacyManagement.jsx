import React, { useState } from 'react';
import './Dashboard.css';

const PharmacyManagement = () => {
  const [activeTab, setActiveTab] = useState('prescriptions');
  const [prescriptions, setPrescriptions] = useState([
    { id: 'RX101', patientName: 'John Doe', doctor: 'Dr. Smith', medication: 'Amoxicillin 500mg', dosage: '1 tab TDS x 7 days', status: 'Pending' },
    { id: 'RX102', patientName: 'Mary Wanjiku', doctor: 'Dr. Omondi', medication: 'Paracetamol 500mg', dosage: '2 tabs QID x 5 days', status: 'Pending' }
  ]);

  const [inventory, setInventory] = useState([
    { id: 'MED01', name: 'Amoxicillin 500mg', category: 'Antibiotics', stock: 120, unitPrice: 15 },
    { id: 'MED02', name: 'Paracetamol 500mg', category: 'Analgesics', stock: 450, unitPrice: 5 },
    { id: 'MED03', name: 'Ibuprofen 400mg', category: 'NSAIDs', stock: 15, unitPrice: 10 }
  ]);

  const handleDispense = (id) => {
    setPrescriptions(prescriptions.map(p => p.id === id ? { ...p, status: 'Dispensed' } : p));
    alert(`Prescription ${id} successfully dispensed.`);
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
          Drug Inventory
        </button>
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Pharmacy & Medication Management</h1>
          <p className="hms-page-subtitle">Fulfill prescriptions, track stock levels, and issue medications.</p>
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
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {prescriptions.map((rx) => (
                    <tr key={rx.id}>
                      <td><strong>{rx.id}</strong></td>
                      <td>{rx.patientName}</td>
                      <td>{rx.doctor}</td>
                      <td>{rx.medication}</td>
                      <td>{rx.dosage}</td>
                      <td>
                        <span className={`hms-badge ${rx.status === 'Dispensed' ? 'hms-badge-success' : 'hms-badge-warning'}`}>
                          {rx.status}
                        </span>
                      </td>
                      <td>
                        {rx.status === 'Pending' ? (
                          <button className="hms-btn hms-btn-teal" onClick={() => handleDispense(rx.id)}>
                            Dispense
                          </button>
                        ) : (
                          <span className="pharmacy-dispensed-text">Completed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="hms-card">
            <h2 className="hms-card-header">Pharmaceutical Inventory</h2>
            <div className="hms-table-responsive">
              <table className="hms-table">
                <thead>
                  <tr>
                    <th>Item Code</th>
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
                      <td><strong>{item.id}</strong></td>
                      <td>{item.name}</td>
                      <td>{item.category}</td>
                      <td>{item.stock} units</td>
                      <td>{item.unitPrice}</td>
                      <td>
                        {item.stock < 50 ? (
                          <span className="hms-badge hms-badge-danger">Low Stock</span>
                        ) : (
                          <span className="hms-badge hms-badge-success">Optimal</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default PharmacyManagement;