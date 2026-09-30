import React, { useState } from 'react';
import './Dashboard.css';

const NurseDashboard = () => {
  const [patientsToTriage, setPatientsToTriage] = useState([
    { id: 'P1001', name: 'John Doe', age: 34, gender: 'Male' }
  ]);

  const [selectedPatient, setSelectedPatient] = useState(patientsToTriage[0] || null);
  const [vitals, setVitals] = useState({ bp: '', temp: '', pulse: '', weight: '', triageLevel: 'Normal' });

  const handleVitalsSubmit = (e) => {
    e.preventDefault();
    alert(`Vitals recorded for ${selectedPatient.name}. Routed to Doctor consultation queue!`);
    const remaining = patientsToTriage.filter(p => p.id !== selectedPatient.id);
    setPatientsToTriage(remaining);
    setSelectedPatient(remaining[0] || null);
    setVitals({ bp: '', temp: '', pulse: '', weight: '', triageLevel: 'Normal' });
  };

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Nurse Portal</div>
        <div className="hms-sidebar-section-title">Pending Triage ({patientsToTriage.length})</div>
        {patientsToTriage.map(p => (
          <button 
            key={p.id}
            className={`hms-nav-item ${selectedPatient?.id === p.id ? 'active' : ''}`}
            onClick={() => setSelectedPatient(p)}
          >
            <span>{p.name}</span>
            <small>#{p.id}</small>
          </button>
        ))}
        {patientsToTriage.length === 0 && (
          <div className="hms-nav-item">No waiting patients</div>
        )}
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Patient Triage & Vitals Recording</h1>
          <p className="hms-page-subtitle">Perform initial checkups and evaluate patient priority level.</p>
        </div>

        {selectedPatient ? (
          <div className="hms-card nurse-vitals-card">
            <h2 className="hms-card-header">
              Vitals Check: {selectedPatient.name} ({selectedPatient.id})
            </h2>
            <form onSubmit={handleVitalsSubmit}>
              <div className="nurse-vitals-grid">
                <div className="hms-form-group">
                  <label htmlFor="v-bp">Blood Pressure (mmHg)</label>
                  <input 
                    id="v-bp"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. 120/80" 
                    required 
                    value={vitals.bp} 
                    onChange={e => setVitals({...vitals, bp: e.target.value})}
                  />
                </div>
                <div className="hms-form-group">
                  <label htmlFor="v-temp">Temperature (°C)</label>
                  <input 
                    id="v-temp"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. 36.8" 
                    required 
                    value={vitals.temp} 
                    onChange={e => setVitals({...vitals, temp: e.target.value})}
                  />
                </div>
                <div className="hms-form-group">
                  <label htmlFor="v-pulse">Pulse Rate (bpm)</label>
                  <input 
                    id="v-pulse"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. 72" 
                    required 
                    value={vitals.pulse} 
                    onChange={e => setVitals({...vitals, pulse: e.target.value})}
                  />
                </div>
                <div className="hms-form-group">
                  <label htmlFor="v-weight">Weight (kg)</label>
                  <input 
                    id="v-weight"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. 70" 
                    required 
                    value={vitals.weight} 
                    onChange={e => setVitals({...vitals, weight: e.target.value})}
                  />
                </div>
              </div>

              <div className="hms-form-group">
                <label htmlFor="v-triage">Triage Urgency Rating</label>
                <select 
                  id="v-triage"
                  className="hms-form-control"
                  value={vitals.triageLevel}
                  onChange={e => setVitals({...vitals, triageLevel: e.target.value})}
                >
                  <option value="Normal">Normal (Standard Routine Queue)</option>
                  <option value="Urgent">Urgent (Priority Assessment Required)</option>
                  <option value="Emergency">Emergency (Immediate Critical Care)</option>
                </select>
              </div>

              <button type="submit" className="hms-btn hms-btn-primary">
                Save Vitals & Send to Doctor
              </button>
            </form>
          </div>
        ) : (
          <div className="hms-card">
            <p className="nurse-no-selection">Select a patient from the left panel to begin taking vitals.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default NurseDashboard;