import React, { useState, useEffect } from 'react';
import './Dashboard.css';

const LabTechDashboard = () => {
  const [labOrders, setLabOrders] = useState([]);
  const [activeTest, setActiveTest] = useState(null);
  const [testResult, setTestResult] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch pending lab requests from Backend Server API (/api/labtech/tests)
  const fetchLabOrders = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/labtech/tests');
      const data = await res.json();
      if (Array.isArray(data)) {
        setLabOrders(data);
      }
    } catch (err) {
      console.error('Error fetching lab tests:', err);
    }
  };

  useEffect(() => {
    fetchLabOrders();
    const interval = setInterval(fetchLabOrders, 3000); // Poll lab requests every 3 seconds
    return () => clearInterval(interval);
  }, []);

  const handleResultSubmit = async (e) => {
    e.preventDefault();
    if (!activeTest) return;

    setSubmitting(true);
    try {
      const res = await fetch(`http://localhost:8000/api/labtech/results/${activeTest.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          results: testResult,
          lab_tech_id: 1
        })
      });

      if (res.ok) {
        alert(`Laboratory test results for ${activeTest.first_name} ${activeTest.last_name} submitted successfully! Returned to Doctor queue.`);
        setActiveTest(null);
        setTestResult('');
        fetchLabOrders();
      } else {
        const errData = await res.json();
        alert(`Failed to save results: ${errData.error}`);
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Laboratory Portal</div>
        <div className="hms-sidebar-section-title">Test Requests ({labOrders.length})</div>
        {labOrders.map(order => (
          <button 
            key={order.id}
            className={`hms-nav-item ${activeTest?.id === order.id ? 'active' : ''}`}
            onClick={() => { setActiveTest(order); setTestResult(order.results || ''); }}
          >
            <span>{order.test_name}</span>
            <small>#P-{order.patient_id}</small>
          </button>
        ))}
        {labOrders.length === 0 && (
          <div className="hms-nav-item" style={{ opacity: 0.6 }}>No pending requests</div>
        )}
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Laboratory Analysis & Results</h1>
          <p className="hms-page-subtitle">Process clinical test orders and log diagnostic findings.</p>
        </div>

        {activeTest ? (
          <div className="hms-card lab-process-card">
            <h2 className="hms-card-header">Test Order Processing: {activeTest.test_name}</h2>
            
            <div className="lab-patient-meta">
              <p><strong>Patient Name:</strong> {activeTest.first_name} {activeTest.last_name}</p>
              <p><strong>Patient ID:</strong> #P-{activeTest.patient_id}</p>
              <p><strong>Order ID:</strong> #{activeTest.id}</p>
            </div>

            <form onSubmit={handleResultSubmit}>
              <div className="hms-form-group">
                <label htmlFor="lab-results">Lab Metrics & Diagnostic Report</label>
                <textarea 
                  id="lab-results"
                  className="hms-form-control" 
                  rows="6" 
                  required
                  placeholder="Enter lab values, observations, and findings..."
                  value={testResult}
                  onChange={e => setTestResult(e.target.value)}
                />
              </div>

              <div className="lab-actions-row">
                <button type="submit" className="hms-btn hms-btn-teal" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Final Test Results'}
                </button>
                <button 
                  type="button" 
                  className="hms-btn hms-btn-amber"
                  onClick={() => alert('Sample flagged for re-collection')}
                >
                  Flag Sample Re-collection
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="hms-card">
            <h2 className="hms-card-header">Pending Laboratory Work Orders</h2>
            <div className="hms-table-responsive">
              <table className="hms-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Patient ID</th>
                    <th>Patient Name</th>
                    <th>Test Requested</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {labOrders.map(order => (
                    <tr key={order.id}>
                      <td><strong>#{order.id}</strong></td>
                      <td>#P-{order.patient_id}</td>
                      <td>{order.first_name} {order.last_name}</td>
                      <td>{order.test_name}</td>
                      <td>
                        <span className={`hms-badge ${order.status === 'Completed' ? 'hms-badge-success' : 'hms-badge-warning'}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <button 
                          className="hms-btn hms-btn-primary" 
                          onClick={() => { setActiveTest(order); setTestResult(order.results || ''); }}
                        >
                          Process
                        </button>
                      </td>
                    </tr>
                  ))}
                  {labOrders.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', color: '#888', padding: '20px' }}>
                        No lab test orders received from doctors yet.
                      </td>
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

export default LabTechDashboard;