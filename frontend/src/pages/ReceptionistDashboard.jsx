import React, { useState, useEffect } from 'react';
import './Dashboard.css';

const ReceptionistDashboard = () => {
  const [activeTab, setActiveTab] = useState('register');
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    dob: '',
    gender: 'Male',
    phone: '',
    address: ''
  });

  // Fetch Directory from API (Port 8000)
  const fetchPatients = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/reception/patients');
      const data = await res.json();
      if (Array.isArray(data)) {
        setPatients(data);
      }
    } catch (err) {
      console.error('Failed to load patient directory:', err);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/reception/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (res.ok) {
        alert(`Patient ${formData.first_name} ${formData.last_name} registered and sent to Triage!`);
        setFormData({ first_name: '', last_name: '', dob: '', gender: 'Male', phone: '', address: '' });
        fetchPatients();
        setActiveTab('queue');
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (err) {
      alert(`Network Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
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
          onClick={() => {
            fetchPatients();
            setActiveTab('queue');
          }}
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
              <div className="hms-form-row">
                <div className="hms-form-group">
                  <label htmlFor="p-fname">First Name</label>
                  <input 
                    id="p-fname"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. John"
                    required 
                    value={formData.first_name}
                    onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                  />
                </div>
                <div className="hms-form-group">
                  <label htmlFor="p-lname">Last Name</label>
                  <input 
                    id="p-lname"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. Doe"
                    required 
                    value={formData.last_name}
                    onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                  />
                </div>
              </div>

              <div className="hms-form-row">
                <div className="hms-form-group">
                  <label htmlFor="p-dob">Date of Birth</label>
                  <input 
                    id="p-dob"
                    type="date" 
                    className="hms-form-control" 
                    required 
                    value={formData.dob}
                    onChange={(e) => setFormData({...formData, dob: e.target.value})}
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
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
              </div>

              <div className="hms-form-group">
                <label htmlFor="p-address">Residential Address</label>
                <input 
                  id="p-address"
                  type="text" 
                  className="hms-form-control" 
                  placeholder="e.g. Nairobi"
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                />
              </div>

              <div className="receptionist-actions-row">
                <button type="submit" className="hms-btn hms-btn-teal" disabled={loading}>
                  {loading ? 'Processing...' : 'Register & Queue for Triage'}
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
                    <th>DOB</th>
                    <th>Gender</th>
                    <th>Phone Contact</th>
                    <th>Workflow Status</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((p) => (
                    <tr key={p.id}>
                      <td><strong>#P-{p.id}</strong></td>
                      <td>{p.first_name} {p.last_name}</td>
                      <td>{p.dob ? new Date(p.dob).toLocaleDateString() : 'N/A'}</td>
                      <td>{p.gender}</td>
                      <td>{p.phone}</td>
                      <td>
                        <span className={`hms-badge ${p.triage_status === 'Waiting Triage' ? 'hms-badge-warning' : 'hms-badge-success'}`}>
                          {p.triage_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {patients.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '20px' }}>No patients registered yet.</td>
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

export default ReceptionistDashboard;