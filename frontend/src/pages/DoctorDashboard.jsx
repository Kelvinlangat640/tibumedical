import React, { useState } from 'react';
import './Dashboard.css';

const DoctorDashboard = () => {
  const [activeQueue] = useState([
    { id: 'P1001', name: 'John Doe', age: 34, bp: '120/80', temp: '37.1', pulse: '72', weight: '70kg', triage: 'Normal' },
    { id: 'P1003', name: 'Alice Smith', age: 45, bp: '145/95', temp: '38.5', pulse: '88', weight: '65kg', triage: 'Urgent' }
  ]);

  const [selectedPatient, setSelectedPatient] = useState(activeQueue[0]);
  const [consultation, setConsultation] = useState({ diagnosis: '', notes: '', labOrder: '', prescription: '' });

  const handleConsultationSubmit = (e) => {
    e.preventDefault();
    alert(`Consultation and prescriptions recorded for ${selectedPatient.name}!`);
    setConsultation({ diagnosis: '', notes: '', labOrder: '', prescription: '' });
  };

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Doctor Console</div>
        <div className="hms-sidebar-section-title">Consultation Queue ({activeQueue.length})</div>
        {activeQueue.map((p) => (
          <button 
            key={p.id}
            className={`hms-nav-item ${selectedPatient?.id === p.id ? 'active' : ''}`}
            onClick={() => setSelectedPatient(p)}
          >
            <span>{p.name}</span>
            {p.triage === 'Urgent' && <span className="doctor-urgent-dot">●</span>}
          </button>
        ))}
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Outpatient Clinical Consultation</h1>
          <p className="hms-page-subtitle">Review patient vitals, enter diagnoses, request lab tests, and prescribe medication.</p>
        </div>

        {selectedPatient && (
          <div className="doctor-workspace-grid">
            {/* Vitals Summary Panel */}
            <div className="hms-card">
              <h2 className="hms-card-header">Vitals & Info</h2>
              <div className="doctor-vitals-item">
                <span>Name:</span> <strong>{selectedPatient.name}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Patient ID:</span> <strong>{selectedPatient.id}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Age:</span> <strong>{selectedPatient.age} yrs</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Blood Pressure:</span> <strong>{selectedPatient.bp}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Temperature:</span> <strong>{selectedPatient.temp} °C</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Pulse Rate:</span> <strong>{selectedPatient.pulse} bpm</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Weight:</span> <strong>{selectedPatient.weight}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Triage Level:</span>
                <span className={`hms-badge ${selectedPatient.triage === 'Urgent' ? 'hms-badge-danger' : 'hms-badge-success'}`}>
                  {selectedPatient.triage}
                </span>
              </div>
            </div>

            {/* Assessment & Orders Panel */}
            <div className="hms-card">
              <h2 className="hms-card-header">Clinical Record</h2>
              <form onSubmit={handleConsultationSubmit}>
                <div className="hms-form-group">
                  <label htmlFor="doc-diag">Diagnosis & Clinical Findings</label>
                  <textarea 
                    id="doc-diag"
                    className="hms-form-control" 
                    rows="3" 
                    placeholder="Enter diagnostic notes..."
                    required 
                    value={consultation.diagnosis}
                    onChange={(e) => setConsultation({...consultation, diagnosis: e.target.value})}
                  />
                </div>

                <div className="hms-form-group">
                  <label htmlFor="doc-lab">Lab Investigation Request (Sends to Lab Tech)</label>
                  <input 
                    id="doc-lab"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. Full Blood Count, Urinalysis" 
                    value={consultation.labOrder}
                    onChange={(e) => setConsultation({...consultation, labOrder: e.target.value})}
                  />
                </div>

                <div className="hms-form-group">
                  <label htmlFor="doc-rx">Prescriptions & Instructions</label>
                  <textarea 
                    id="doc-rx"
                    className="hms-form-control" 
                    rows="3" 
                    placeholder="e.g. Amoxicillin 500mg TDS for 7 days" 
                    value={consultation.prescription}
                    onChange={(e) => setConsultation({...consultation, prescription: e.target.value})}
                  />
                </div>

                <div className="doctor-actions-row">
                  <button type="submit" className="hms-btn hms-btn-primary">Save Medical Record</button>
                  <button 
                    type="button" 
                    className="hms-btn hms-btn-teal" 
                    onClick={() => alert(`Lab order (${consultation.labOrder || 'None'}) dispatched to Laboratory!`)}
                  >
                    Send Lab Requisition
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default DoctorDashboard;