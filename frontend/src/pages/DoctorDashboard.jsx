import React, { useState, useEffect } from 'react';
import './Dashboard.css';

const DoctorDashboard = () => {
  const [activeQueue, setActiveQueue] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [consultation, setConsultation] = useState({
    symptoms: '',
    diagnosis: '',
    notes: '',
    labOrder: '',
    prescription: ''
  });

  // Fetch Consultation Queue from Port 8000
  const fetchDoctorQueue = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/doctor/queue');
      const data = await res.json();
      if (Array.isArray(data)) {
        setActiveQueue(data);
        // Retain current selection or select the first patient
        if (data.length > 0 && !selectedPatient) {
          setSelectedPatient(data[0]);
        } else if (data.length === 0) {
          setSelectedPatient(null);
        }
      }
    } catch (err) {
      console.error('Error fetching doctor consultation queue:', err);
    }
  };

  useEffect(() => {
    fetchDoctorQueue();
    const interval = setInterval(fetchDoctorQueue, 5000); // Polling queue every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const handleConsultationSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPatient) return;

    setSubmitting(true);
    try {
      const res = await fetch('http://localhost:8000/api/doctor/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment_id: selectedPatient.appointment_id,
          patient_id: selectedPatient.patient_id,
          doctor_id: 1, // Dynamically replace with logged in doctor ID from Auth Context
          symptoms: consultation.symptoms || 'General Checkup',
          diagnosis: consultation.diagnosis,
          notes: consultation.notes,
          lab_tests: consultation.labOrder,
          prescriptions: consultation.prescription ? {
            medication: consultation.prescription,
            dosage: 'As directed',
            instructions: consultation.notes || 'Take after food'
          } : null,
          total_fee: 1500.00
        })
      });

      if (res.ok) {
        alert(`Consultation completed and medical orders saved for ${selectedPatient.first_name} ${selectedPatient.last_name}!`);
        setConsultation({ symptoms: '', diagnosis: '', notes: '', labOrder: '', prescription: '' });
        setSelectedPatient(null);
        fetchDoctorQueue();
      } else {
        const errorData = await res.json();
        alert(`Failed to save consultation: ${errorData.error}`);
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
        <div className="hms-sidebar-title">Doctor Console</div>
        <div className="hms-sidebar-section-title">Consultation Queue ({activeQueue.length})</div>
        {activeQueue.map((p) => (
          <button 
            key={p.appointment_id}
            className={`hms-nav-item ${selectedPatient?.appointment_id === p.appointment_id ? 'active' : ''}`}
            onClick={() => setSelectedPatient(p)}
          >
            <span>{p.first_name} {p.last_name}</span>
            {p.urgency_level === 'Urgent' || p.urgency_level === 'Emergency' ? (
              <span className="doctor-urgent-dot">●</span>
            ) : null}
          </button>
        ))}
        {activeQueue.length === 0 && (
          <div className="hms-nav-item" style={{ opacity: 0.6 }}>No pending consultations</div>
        )}
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Outpatient Clinical Consultation</h1>
          <p className="hms-page-subtitle">Review patient vitals, enter diagnoses, request lab tests, and prescribe medication.</p>
        </div>

        {selectedPatient ? (
          <div className="doctor-workspace-grid">
            {/* Vitals Summary Panel */}
            <div className="hms-card">
              <h2 className="hms-card-header">Vitals & Patient Info</h2>
              <div className="doctor-vitals-item">
                <span>Name:</span> <strong>{selectedPatient.first_name} {selectedPatient.last_name}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Patient ID:</span> <strong>#P-{selectedPatient.patient_id}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Blood Pressure:</span> <strong>{selectedPatient.bp || 'N/A'}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Temperature:</span> <strong>{selectedPatient.temperature ? `${selectedPatient.temperature} °C` : 'N/A'}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Pulse Rate:</span> <strong>{selectedPatient.pulse ? `${selectedPatient.pulse} bpm` : 'N/A'}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Weight:</span> <strong>{selectedPatient.weight ? `${selectedPatient.weight} kg` : 'N/A'}</strong>
              </div>
              <div className="doctor-vitals-item">
                <span>Triage Urgency:</span>
                <span className={`hms-badge ${selectedPatient.urgency_level === 'Emergency' ? 'hms-badge-danger' : selectedPatient.urgency_level === 'Urgent' ? 'hms-badge-warning' : 'hms-badge-success'}`}>
                  {selectedPatient.urgency_level || 'Normal'}
                </span>
              </div>
            </div>

            {/* Assessment & Orders Panel */}
            <div className="hms-card">
              <h2 className="hms-card-header">Clinical Record</h2>
              <form onSubmit={handleConsultationSubmit}>
                <div className="hms-form-group">
                  <label htmlFor="doc-symp">Symptoms Presented</label>
                  <input 
                    id="doc-symp"
                    type="text"
                    className="hms-form-control" 
                    placeholder="e.g. Fever, Headache, Joint Pain"
                    value={consultation.symptoms}
                    onChange={(e) => setConsultation({...consultation, symptoms: e.target.value})}
                  />
                </div>

                <div className="hms-form-group">
                  <label htmlFor="doc-diag">Diagnosis & Clinical Findings</label>
                  <textarea 
                    id="doc-diag"
                    className="hms-form-control" 
                    rows="2" 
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
                    placeholder="e.g. Full Blood Count, Malaria Antigen Test" 
                    value={consultation.labOrder}
                    onChange={(e) => setConsultation({...consultation, labOrder: e.target.value})}
                  />
                </div>

                <div className="hms-form-group">
                  <label htmlFor="doc-rx">Prescriptions & Dosage</label>
                  <textarea 
                    id="doc-rx"
                    className="hms-form-control" 
                    rows="2" 
                    placeholder="e.g. Paracetamol 500mg TDS for 5 days" 
                    value={consultation.prescription}
                    onChange={(e) => setConsultation({...consultation, prescription: e.target.value})}
                  />
                </div>

                <div className="hms-form-group">
                  <label htmlFor="doc-notes">Additional Doctor Notes</label>
                  <input 
                    id="doc-notes"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. Advised rest and hydration" 
                    value={consultation.notes}
                    onChange={(e) => setConsultation({...consultation, notes: e.target.value})}
                  />
                </div>

                <div className="doctor-actions-row">
                  <button type="submit" className="hms-btn hms-btn-primary" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Save Record & Finalize Consultation'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          <div className="hms-card">
            <p style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
              No patients awaiting consultation. Once nurses submit vitals, patients will appear here automatically.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default DoctorDashboard;