import React, { useState } from 'react';
import './Dashboard.css';

const CashierAccountant = () => {
  const [bills, setBills] = useState([
    { id: 'INV-301', patientId: 'P1001', patientName: 'John Doe', service: 'Consultation & Lab Test', amount: 3500, status: 'Unpaid' },
    { id: 'INV-302', patientId: 'P1002', patientName: 'Mary Wanjiku', service: 'Pharmacy Prescription', amount: 1200, status: 'Unpaid' }
  ]);

  const [selectedBill, setSelectedBill] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');

  const handleProcessPayment = (e) => {
    e.preventDefault();
    setBills(bills.map(b => b.id === selectedBill.id ? { ...b, status: 'Paid' } : b));
    alert(`Payment of KES ${selectedBill.amount} for ${selectedBill.patientName} processed via ${paymentMethod}.`);
    setSelectedBill(null);
  };

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Billing Portal</div>
        <div className="hms-sidebar-section-title">Pending Invoices ({bills.filter(b => b.status === 'Unpaid').length})</div>
        {bills.map(b => (
          <button 
            key={b.id}
            className={`hms-nav-item ${selectedBill?.id === b.id ? 'active' : ''}`}
            onClick={() => setSelectedBill(b)}
          >
            <span>{b.patientName}</span>
            <small>KES {b.amount}</small>
          </button>
        ))}
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Cashier & Accounts Billing</h1>
          <p className="hms-page-subtitle">Process payments, generate patient receipts, and reconcile invoices.</p>
        </div>

        {selectedBill ? (
          <div className="hms-card billing-card">
            <h2 className="hms-card-header">Process Invoice #{selectedBill.id}</h2>
            <div className="billing-summary-box">
              <p><strong>Patient Name:</strong> {selectedBill.patientName} ({selectedBill.patientId})</p>
              <p><strong>Services Rendered:</strong> {selectedBill.service}</p>
              <p className="billing-total-amount"><strong>Total Payable:</strong> KES {selectedBill.amount}</p>
            </div>

            {selectedBill.status === 'Unpaid' ? (
              <form onSubmit={handleProcessPayment}>
                <div className="hms-form-group">
                  <label htmlFor="pay-method">Payment Gateway / Method</label>
                  <select 
                    id="pay-method"
                    className="hms-form-control"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="M-Pesa">M-Pesa Express (Daraja)</option>
                    <option value="Cash">Cash Handover</option>
                    <option value="Card">Credit / Debit Card</option>
                    <option value="Insurance">NHIF / Insurance Cover</option>
                  </select>
                </div>

                <div className="billing-actions-row">
                  <button type="submit" className="hms-btn hms-btn-teal">
                    Confirm & Issue Receipt
                  </button>
                  <button type="button" className="hms-btn hms-btn-danger" onClick={() => setSelectedBill(null)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <span className="hms-badge hms-badge-success">Invoice Paid in Full</span>
            )}
          </div>
        ) : (
          <div className="hms-card">
            <h2 className="hms-card-header">All Ledger Transactions</h2>
            <div className="hms-table-responsive">
              <table className="hms-table">
                <thead>
                  <tr>
                    <th>Invoice ID</th>
                    <th>Patient ID</th>
                    <th>Patient Name</th>
                    <th>Service Description</th>
                    <th>Amount (KES)</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map(b => (
                    <tr key={b.id}>
                      <td><strong>{b.id}</strong></td>
                      <td>{b.patientId}</td>
                      <td>{b.patientName}</td>
                      <td>{b.service}</td>
                      <td>KES {b.amount}</td>
                      <td>
                        <span className={`hms-badge ${b.status === 'Paid' ? 'hms-badge-success' : 'hms-badge-warning'}`}>
                          {b.status}
                        </span>
                      </td>
                      <td>
                        {b.status === 'Unpaid' && (
                          <button className="hms-btn hms-btn-primary" onClick={() => setSelectedBill(b)}>
                            Settle Invoice
                          </button>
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

export default CashierAccountant;