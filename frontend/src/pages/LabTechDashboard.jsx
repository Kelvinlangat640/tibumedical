import React, { useState } from 'react';
import './Dashboard.css';

const LabTechDashboard = () => {
  const [labOrders, setLabOrders] = useState([
    { id: 'L801', patientId: 'P1001', patientName: 'John Doe', testRequested: 'Full Blood Count', status: 'Pending' },
    { id: 'L802', patientId: 'P1003', patientName: 'Alice Smith', testRequested: 'Urinalysis', status: 'Pending' }
  ]);

  const [activeTest, setActiveTest] = useState(null);
  const [testResult, setTestResult] = useState('');

  const handleResultSubmit = (e) => {
    e.preventDefault();
    setLabOrders(labOrders.map(order => 
      order.id === activeTest.id ? { ...order, status: 'Completed', result: testResult } : order
    ));
    alert(`Laboratory test results for ${activeTest.patientName} submitted!`);
    setActiveTest(null);
    setTestResult('');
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
            onClick={() => { setActiveTest(order); setTestResult(order.result || ''); }}
          >
            <span>{order.testRequested}</span>
            <small>#{order.patientId}</small>
          </button>
        ))}
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Laboratory Analysis & Results</h1>
          <p className="hms-page-subtitle">Process clinical test orders and log diagnostic findings.</p>
        </div>

        {activeTest ? (
          <div className="hms-card lab-process-card">
            <h2 className="hms-card-header">Test Order processing: {activeTest.testRequested}</h2>
            
            <div className="lab-patient-meta">
              <p><strong>Patient Name:</strong> {activeTest.patientName}</p>
              <p><strong>Patient ID:</strong> {activeTest.patientId}</p>
              <p><strong>Order ID:</strong> {activeTest.id}</p>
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
                <button type="submit" className="hms-btn hms-btn-teal">
                  Submit Final Test Results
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
                      <td><strong>{order.id}</strong></td>
                      <td>{order.patientId}</td>
                      <td>{order.patientName}</td>
                      <td>{order.testRequested}</td>
                      <td>
                        <span className={`hms-badge ${order.status === 'Completed' ? 'hms-badge-success' : 'hms-badge-warning'}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <button 
                          className="hms-btn hms-btn-primary" 
                          onClick={() => { setActiveTest(order); setTestResult(order.result || ''); }}
                        >
                          Process
                        </button>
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

export default LabTechDashboard;