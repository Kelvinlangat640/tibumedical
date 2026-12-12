import React, { useState, useEffect, useRef } from 'react';
import './Dashboard.css';

const formatDateForInput = (dobValue) => {
  if (!dobValue) return '';
  if (typeof dobValue === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dobValue)) {
    return dobValue.slice(0, 10);
  }
  const parsed = new Date(dobValue);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
};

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

  // Returning patient lookup & selection state
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [phoneSuggestions, setPhoneSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeoutRef = useRef(null);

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
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, []);

  const resetIntakeForm = () => {
    setSelectedPatientId(null);
    setPhoneSuggestions([]);
    setShowSuggestions(false);
    setFormData({
      first_name: '',
      last_name: '',
      dob: '',
      gender: 'Male',
      phone: '',
      address: ''
    });
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value;
    setSelectedPatientId(null);
    setFormData((prev) => ({ ...prev, phone: value }));

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    const trimmed = value.trim();
    if (!trimmed) {
      setPhoneSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `http://localhost:8000/api/reception/patients/search?phone=${encodeURIComponent(trimmed)}`
        );
        const data = await res.json();
        if (Array.isArray(data)) {
          setPhoneSuggestions(data);
          setShowSuggestions(true);
        }
      } catch (err) {
        console.error('Error searching patient by phone:', err);
      }
    }, 250);
  };

  const handleSelectPatientSuggestion = (patient) => {
    setSelectedPatientId(patient.id);
    setFormData({
      first_name: patient.first_name || '',
      last_name: patient.last_name || '',
      dob: formatDateForInput(patient.dob),
      gender: patient.gender || 'Male',
      phone: patient.phone || '',
      address: patient.address || ''
    });
    setPhoneSuggestions([]);
    setShowSuggestions(false);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...formData,
        ...(selectedPatientId ? { patient_id: selectedPatientId } : {})
      };

      const res = await fetch('http://localhost:8000/api/reception/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok) {
        const label = selectedPatientId
          ? `Returning patient ${formData.first_name} ${formData.last_name} queued for Triage!`
          : `Patient ${formData.first_name} ${formData.last_name} registered and sent to Triage!`;
        alert(label);
        resetIntakeForm();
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
          <p className="hms-page-subtitle">Register new patients or look up returning patients by phone to route them to nurse triage.</p>
        </div>

        {activeTab === 'register' && (
          <div className="hms-card receptionist-form-card">
            <h2 className="hms-card-header">Patient Intake & Triage Queue</h2>

            {selectedPatientId && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  marginBottom: '16px',
                  borderRadius: '6px',
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #10b981',
                  color: '#065f46',
                  fontSize: '13px'
                }}
              >
                <span>
                  <strong>Returning Patient Auto-Filled:</strong> {formData.first_name} {formData.last_name} (#P-{selectedPatientId})
                </span>
                <button
                  type="button"
                  className="hms-btn"
                  style={{ padding: '4px 10px', fontSize: '12px' }}
                  onClick={resetIntakeForm}
                >
                  Clear / New Patient
                </button>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit}>
              <div className="hms-form-group" style={{ position: 'relative' }}>
                <label htmlFor="p-contact">Phone Contact Number (Search Returning Patient)</label>
                <input 
                  id="p-contact"
                  type="text" 
                  autoComplete="off"
                  className="hms-form-control" 
                  placeholder="Type phone number to find returning patient (e.g. 07XXXXXXXX)"
                  required 
                  value={formData.phone}
                  onChange={handlePhoneChange}
                  onFocus={() => {
                    if (phoneSuggestions.length > 0) setShowSuggestions(true);
                  }}
                />

                {showSuggestions && phoneSuggestions.length > 0 && (
                  <ul
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      backgroundColor: '#fff',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      listStyle: 'none',
                      padding: 0,
                      margin: '4px 0 0 0',
                      zIndex: 15,
                      boxShadow: '0 6px 12px rgba(0, 0, 0, 0.12)'
                    }}
                  >
                    {phoneSuggestions.map((patient) => (
                      <li
                        key={patient.id}
                        onClick={() => handleSelectPatientSuggestion(patient)}
                        style={{
                          padding: '10px 12px',
                          cursor: 'pointer',
                          borderBottom: '1px solid #f1f5f9',
                          fontSize: '13px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#f8fafc';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '#fff';
                        }}
                      >
                        <div>
                          <strong>{patient.first_name} {patient.last_name}</strong>
                          <span style={{ color: '#64748b', marginLeft: '8px' }}>#P-{patient.id}</span>
                        </div>
                        <span style={{ fontWeight: '600', color: '#0f766e' }}>{patient.phone}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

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
                  {loading
                    ? 'Processing...'
                    : selectedPatientId
                      ? 'Queue Returning Patient for Triage'
                      : 'Register & Queue for Triage'}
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