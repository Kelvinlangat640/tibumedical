import React, { useState } from 'react';
import './Dashboard.css';

const ReceptionistDashboard = () => {
  const [activeTab, setActiveTab] = useState('register');
  const [patients, setPatients] = useState([
    { id: 'P1001', name: 'John Doe', age: 34, gender: 'Male', contact: '0712345678', status: 'Waiting Triage' },
    { id: 'P1002', name: 'Mary Wanjiku', age: 28, gender: 'Female', contact: '0723456789', status: 'With Nurse' }
  ]);

  const [formData, setFormData] = useState({ name: '', age: '', gender: 'Male', contact: '' });

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    const newPatient = {
      id: `P${1000 + patients.length + 1}`,
      ...formData,
      status: 'Waiting Triage'
    };
    setPatients([...patients, newPatient]);
    setFormData({ name: '', age: '', gender: 'Male', contact: '' });
    alert(`Patient ${newPatient.name} registered and sent to Triage!`);
  };

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Reception Portal</div>
        <button 
          className={`hms-nav-item ${activeTab === 'register' ? 'active' : ''}`}
          onClick={() => setActiveTab('register')}
        >
          Register Patient
        </button>
        <button 
          className={`hms-nav-item ${activeTab === 'queue' ? 'active' : ''}`}
          onClick={() => setActiveTab('queue')}
        >
          Patient Directory ({patients.length})
        </button>
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Receptionist Console</h1>
          <p className="hms-page-subtitle">Register new patients and route them to nurse triage.</p>
        </div>

        {activeTab === 'register' && (
          <div className="hms-card receptionist-form-card">
            <h2 className="hms-card-header">New Patient Intake Registration</h2>
            <form onSubmit={handleRegisterSubmit}>
              <div className="hms-form-group">
                <label htmlFor="p-name">Full Legal Name</label>
                <input 
                  id="p-name"
                  type="text" 
                  className="hms-form-control" 
                  placeholder="e.g. John Doe"
                  required 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>

              <div className="hms-form-row">
                <div className="hms-form-group">
                  <label htmlFor="p-age">Age (Years)</label>
                  <input 
                    id="p-age"
                    type="number" 
                    className="hms-form-control" 
                    placeholder="e.g. 30"
                    required 
                    value={formData.age}
                    onChange={(e) => setFormData({...formData, age: e.target.value})}
                  />
                </div>
                <div className="hms-form-group">
                  <label htmlFor="p-gender">Gender Identity</label>
                  <select 
                    id="p-gender"
                    className="hms-form-control"
                    value={formData.gender}
                    onChange={(e) => setFormData({...formData, gender: e.target.value})}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="hms-form-group">
                <label htmlFor="p-contact">Phone Contact Number</label>
                <input 
                  id="p-contact"
                  type="text" 
                  className="hms-form-control" 
                  placeholder="e.g. 07XXXXXXXX"
                  required 
                  value={formData.contact}
                  onChange={(e) => setFormData({...formData, contact: e.target.value})}
                />
              </div>

              <div className="receptionist-actions-row">
                <button type="submit" className="hms-btn hms-btn-teal">
                  Register & Queue for Triage
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'queue' && (
          <div className="hms-card">
            <h2 className="hms-card-header">Registered Patients List</h2>
            <div className="hms-table-responsive">
              <table className="hms-table">
                <thead>
                  <tr>
                    <th>Patient ID</th>
                    <th>Full Name</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Phone Contact</th>
                    <th>Workflow Status</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.id}</strong></td>
                      <td>{p.name}</td>
                      <td>{p.age}</td>
                      <td>{p.gender}</td>
                      <td>{p.contact}</td>
                      <td>
                        <span className={`hms-badge ${p.status === 'Waiting Triage' ? 'hms-badge-warning' : 'hms-badge-success'}`}>
                          {p.status}
                        </span>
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

export default ReceptionistDashboard;