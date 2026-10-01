import React, { useState } from 'react';
import './Dashboard.css';

const HospitalAdministrator = () => {
  const [activeTab, setActiveTab] = useState('overview');

  const departments = [
    { name: 'Outpatient (OPD)', staffCount: 14, head: 'Dr. Smith', occupancy: 'N/A' },
    { name: 'Inpatient (IPD)', staffCount: 22, head: 'Dr. Vance', occupancy: '78%' },
    { name: 'Laboratory', staffCount: 6, head: 'Tech. Mercy', occupancy: 'N/A' },
    { name: 'Pharmacy', staffCount: 5, head: 'Pharm. David', occupancy: 'N/A' }
  ];

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Admin Console</div>
        <button 
          className={`hms-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Hospital Analytics
        </button>
        <button 
          className={`hms-nav-item ${activeTab === 'depts' ? 'active' : ''}`}
          onClick={() => setActiveTab('depts')}
        >
          Departments
        </button>
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Hospital Administration & Operations</h1>
          <p className="hms-page-subtitle">Monitor departmental metrics, staff allocation, and operational efficiency.</p>
        </div>

        {activeTab === 'overview' && (
          <div className="admin-stats-grid">
            <div className="hms-card admin-stat-card">
              <h3>Today's Patient Visits</h3>
              <p className="admin-stat-number">124</p>
            </div>
            <div className="hms-card admin-stat-card">
              <h3>Active On-Duty Staff</h3>
              <p className="admin-stat-number">47</p>
            </div>
            <div className="hms-card admin-stat-card">
              <h3>Bed Occupancy</h3>
              <p className="admin-stat-number">78%</p>
            </div>
            <div className="hms-card admin-stat-card">
              <h3>Daily Revenue (KES)</h3>
              <p className="admin-stat-number">184,500</p>
            </div>
          </div>
        )}

        {activeTab === 'depts' && (
          <div className="hms-card">
            <h2 className="hms-card-header">Hospital Departments Overview</h2>
            <div className="hms-table-responsive">
              <table className="hms-table">
                <thead>
                  <tr>
                    <th>Department Name</th>
                    <th>Department Head</th>
                    <th>Assigned Staff</th>
                    <th>Current Occupancy</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((dept, idx) => (
                    <tr key={idx}>
                      <td><strong>{dept.name}</strong></td>
                      <td>{dept.head}</td>
                      <td>{dept.staffCount} Staff Members</td>
                      <td>{dept.occupancy}</td>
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

export default HospitalAdministrator;