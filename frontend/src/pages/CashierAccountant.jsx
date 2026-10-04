import React, { useState, useEffect } from 'react';
import './Dashboard.css';

const CashierAccountant = () => {
  const [bills, setBills] = useState([]);
  const [selectedBill, setSelectedBill] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Fetch Invoices from Backend API
  const fetchInvoices = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/billing/invoices');
      if (res.ok) {
        const data = await res.json();
        setBills(data);
      }
    } catch (err) {
      console.error('Error fetching invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
    const interval = setInterval(fetchInvoices, 4000); // Auto-refresh every 4s
    return () => clearInterval(interval);
  }, []);

  // Process Payment Request
  const handleProcessPayment = async (e) => {
    e.preventDefault();
    if (!selectedBill) return;

    setSubmitting(true);
    try {
      const res = await fetch(`http://localhost:8000/api/billing/pay/${selectedBill.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cashier_id: 1, // Default Cashier User ID
          payment_method: paymentMethod
        })
      });

      if (res.ok) {
        alert(`Payment of KES ${selectedBill.amount} for ${selectedBill.first_name} ${selectedBill.last_name} processed via ${paymentMethod}.`);
        setSelectedBill(null);
        fetchInvoices();
      } else {
        const errorData = await res.json();
        alert(`Failed to process payment: ${errorData.error}`);
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const pendingBills = bills.filter(b => b.payment_status === 'Unpaid');

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Billing Portal</div>
        <div className="hms-sidebar-section-title">Pending Invoices ({pendingBills.length})</div>
        
        {pendingBills.map(b => (
          <button 
            key={b.id}
            className={`hms-nav-item ${selectedBill?.id === b.id ? 'active' : ''}`}
            onClick={() => setSelectedBill(b)}
          >
            <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{b.first_name} {b.last_name}</span>
                <small style={{ color: '#10b981', fontWeight: 'bold' }}>KES {parseFloat(b.amount).toFixed(2)}</small>
              </div>
              <small style={{ color: '#94a3b8', fontSize: '11px' }}>Inv #{b.id} • Patient #{b.patient_id}</small>
            </div>
          </button>
        ))}

        {pendingBills.length === 0 && !loading && (
          <div className="hms-nav-item" style={{ opacity: 0.6 }}>No pending invoices</div>
        )}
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
              <p><strong>Patient Name:</strong> {selectedBill.first_name} {selectedBill.last_name} (Patient ID: #{selectedBill.patient_id})</p>
              <p><strong>Consultation Ref ID:</strong> #{selectedBill.consultation_id}</p>
              <p><strong>Invoice Created At:</strong> {new Date(selectedBill.created_at).toLocaleString()}</p>
              <p className="billing-total-amount"><strong>Total Payable:</strong> KES {parseFloat(selectedBill.amount).toFixed(2)}</p>
            </div>

            {selectedBill.payment_status === 'Unpaid' ? (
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
                  <button type="submit" className="hms-btn hms-btn-teal" disabled={submitting}>
                    {submitting ? 'Processing...' : 'Confirm & Issue Receipt'}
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
                    <th>Consultation ID</th>
                    <th>Amount (KES)</th>
                    <th>Status</th>
                    <th>Payment Method</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map(b => (
                    <tr key={b.id}>
                      <td><strong>#INV-{b.id}</strong></td>
                      <td>#P-{b.patient_id}</td>
                      <td>{b.first_name} {b.last_name}</td>
                      <td>#{b.consultation_id}</td>
                      <td>KES {parseFloat(b.amount).toFixed(2)}</td>
                      <td>
                        <span className={`hms-badge ${b.payment_status === 'Paid' ? 'hms-badge-success' : 'hms-badge-warning'}`}>
                          {b.payment_status}
                        </span>
                      </td>
                      <td>{b.payment_method || '—'}</td>
                      <td>
                        {b.payment_status === 'Unpaid' && (
                          <button className="hms-btn hms-btn-primary" onClick={() => setSelectedBill(b)}>
                            Settle Invoice
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {bills.length === 0 && !loading && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', color: '#888' }}>No invoice records found in database.</td>
                    </tr>
                  )}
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