import React, { useState, useEffect } from 'react';
import './Dashboard.css';

const NurseDashboard = () => {
  const [patientsToTriage, setPatientsToTriage] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [vitals, setVitals] = useState({ bp: '', temp: '', pulse: '', weight: '', triageLevel: 'Normal' });
  const [submitting, setSubmitting] = useState(false);

  // Fetch pending queue from backend API (Port 8000)
  const fetchTriageQueue = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/nurse/queue');
      const data = await res.json();
      if (Array.isArray(data)) {
        setPatientsToTriage(data);
        if (data.length > 0 && !selectedPatient) {
          setSelectedPatient(data[0]);
        } else if (data.length === 0) {
          setSelectedPatient(null);
        }
      }
    } catch (err) {
      console.error('Error fetching triage queue:', err);
    }
  };

  useEffect(() => {
    fetchTriageQueue();
    const interval = setInterval(fetchTriageQueue, 5000); // refresh queue every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const handleVitalsSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPatient) return;

    setSubmitting(true);
    try {
      const res = await fetch('http://localhost:8000/api/nurse/vitals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment_id: selectedPatient.appointment_id,
          patient_id: selectedPatient.patient_id,
          nurse_id: 1,
          bp: vitals.bp,
          temperature: vitals.temp,
          pulse: vitals.pulse,
          weight: vitals.weight,
          urgency_level: vitals.triageLevel
        })
      });

      if (res.ok) {
        alert(`Vitals recorded for ${selectedPatient.first_name} ${selectedPatient.last_name}. Routed to Doctor!`);
        setVitals({ bp: '', temp: '', pulse: '', weight: '', triageLevel: 'Normal' });
        setSelectedPatient(null);
        fetchTriageQueue();
      } else {
        const errorData = await res.json();
        alert(`Failed to save vitals: ${errorData.error}`);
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
        <div className="hms-sidebar-title">Nurse Portal</div>
        <div className="hms-sidebar-section-title">Pending Triage ({patientsToTriage.length})</div>
        {patientsToTriage.map(p => (
          <button 
            key={p.appointment_id}
            className={`hms-nav-item ${selectedPatient?.appointment_id === p.appointment_id ? 'active' : ''}`}
            onClick={() => setSelectedPatient(p)}
          >
            <span>{p.first_name} {p.last_name}</span>
            <small>#P-{p.patient_id}</small>
          </button>
        ))}
        {patientsToTriage.length === 0 && (
          <div className="hms-nav-item" style={{ opacity: 0.6 }}>No waiting patients</div>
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
              Vitals Check: {selectedPatient.first_name} {selectedPatient.last_name} (#P-{selectedPatient.patient_id})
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
                    type="number" 
                    step="0.1"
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
                    type="number" 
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
                    type="number" 
                    step="0.1"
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

              <button type="submit" className="hms-btn hms-btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Vitals & Send to Doctor'}
              </button>
            </form>
          </div>
        ) : (
          <div className="hms-card">
            <p className="nurse-no-selection" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
              No patients waiting in queue. New registrations from Reception will appear here automatically.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default NurseDashboard;