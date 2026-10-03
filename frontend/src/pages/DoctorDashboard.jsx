import React, { useState, useEffect } from 'react';
import './Dashboard.css';

const DoctorDashboard = () => {
  const [activeQueue, setActiveQueue] = useState([]);
  const [pendingLabQueue, setPendingLabQueue] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isLabReturned, setIsLabReturned] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [consultation, setConsultation] = useState({
    symptoms: '',
    diagnosis: '',
    notes: '',
    labOrder: '',
    prescription: '',
    labResults: ''
  });

  // Fetch Consultation Queue and Completed Lab Results Queue
  const fetchDoctorData = async () => {
    try {
      const queueRes = await fetch('http://localhost:8000/api/doctor/queue');
      const queueData = await queueRes.json();
      if (Array.isArray(queueData)) {
        setActiveQueue(queueData);
      }

      const labRes = await fetch('http://localhost:8000/api/doctor/lab-results-queue');
      const labData = await labRes.json();
      if (Array.isArray(labData)) {
        setPendingLabQueue(labData);
      }
    } catch (err) {
      console.error('Error fetching doctor dashboard data:', err);
    }
  };

  useEffect(() => {
    fetchDoctorData();
    const interval = setInterval(fetchDoctorData, 4000); // Poll every 4 seconds
    return () => clearInterval(interval);
  }, []);

  const selectPatientFromQueue = (patient) => {
    setSelectedPatient(patient);
    setIsLabReturned(false);
    setConsultation({
      symptoms: '',
      diagnosis: '',
      notes: '',
      labOrder: '',
      prescription: '',
      labResults: ''
    });
  };

  const selectPatientFromLabQueue = (patient) => {
    setSelectedPatient(patient);
    setIsLabReturned(true);
    setConsultation({
      symptoms: patient.symptoms || '',
      diagnosis: '',
      notes: '',
      labOrder: patient.test_name || '',
      prescription: '',
      labResults: patient.lab_results || ''
    });
  };

  // 1. Submit Lab Request Only
  const handleRequestLabOnly = async () => {
    if (!selectedPatient) return;
    if (!consultation.labOrder || consultation.labOrder.trim() === '') {
      alert('Please enter a lab test request before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('http://localhost:8000/api/doctor/request-lab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment_id: selectedPatient.appointment_id,
          doctor_id: 1,
          symptoms: consultation.symptoms || 'Symptoms Recorded',
          lab_tests: consultation.labOrder
        })
      });

      if (res.ok) {
        alert(`Lab request submitted for ${selectedPatient.first_name} ${selectedPatient.last_name}! Sent to Laboratory.`);
        setConsultation({ symptoms: '', diagnosis: '', notes: '', labOrder: '', prescription: '', labResults: '' });
        setSelectedPatient(null);
        fetchDoctorData();
      } else {
        const errorData = await res.json();
        alert(`Failed to send lab request: ${errorData.error}`);
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // 2. Submit Final Consultation & Prescriptions
  const handleFinalizeConsultation = async (e) => {
    e.preventDefault();
    if (!selectedPatient) return;

    setSubmitting(true);
    try {
      const res = await fetch('http://localhost:8000/api/doctor/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointment_id: selectedPatient.appointment_id,
          consultation_id: selectedPatient.consultation_id || null,
          patient_id: selectedPatient.patient_id,
          doctor_id: 1,
          symptoms: consultation.symptoms || 'General Checkup',
          diagnosis: consultation.diagnosis,
          notes: consultation.notes,
          lab_tests: consultation.labOrder,
          prescriptions: consultation.prescription ? {
            medication: consultation.prescription,
            dosage: 'As directed',
            instructions: consultation.notes || 'Take after meals'
          } : null,
          total_fee: 1500.00
        })
      });

      if (res.ok) {
        alert(`Consultation finalized and saved for ${selectedPatient.first_name} ${selectedPatient.last_name}! Sent to Cashier & Pharmacy.`);
        setConsultation({ symptoms: '', diagnosis: '', notes: '', labOrder: '', prescription: '', labResults: '' });
        setSelectedPatient(null);
        fetchDoctorData();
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
        
        {/* Main Consultation Queue */}
        <div className="hms-sidebar-section-title">Consultation Queue ({activeQueue.length})</div>
        {activeQueue.map((p) => (
          <button 
            key={p.appointment_id}
            className={`hms-nav-item ${selectedPatient?.appointment_id === p.appointment_id && !isLabReturned ? 'active' : ''}`}
            onClick={() => selectPatientFromQueue(p)}
          >
            <span>{p.first_name} {p.last_name}</span>
            {p.urgency_level === 'Urgent' || p.urgency_level === 'Emergency' ? (
              <span className="doctor-urgent-dot">●</span>
            ) : null}
          </button>
        ))}
        {activeQueue.length === 0 && (
          <div className="hms-nav-item" style={{ opacity: 0.6 }}>No pending queue</div>
        )}

        {/* Pending Lab Results Queue */}
        <div className="hms-sidebar-section-title" style={{ marginTop: '20px', borderTop: '1px solid #444', paddingTop: '10px' }}>
          Lab Results Ready ({pendingLabQueue.length})
        </div>
        {pendingLabQueue.map((p) => (
          <button 
            key={`lab-${p.consultation_id}`}
            className={`hms-nav-item ${selectedPatient?.consultation_id === p.consultation_id && isLabReturned ? 'active' : ''}`}
            style={{ backgroundColor: isLabReturned && selectedPatient?.consultation_id === p.consultation_id ? '#2c3e50' : '#1e293b' }}
            onClick={() => selectPatientFromLabQueue(p)}
          >
            <div>
              <strong>{p.first_name} {p.last_name}</strong>
              <small style={{ display: 'block', color: '#10b981', fontSize: '11px' }}>✓ Lab Findings Returned</small>
            </div>
          </button>
        ))}
        {pendingLabQueue.length === 0 && (
          <div className="hms-nav-item" style={{ opacity: 0.6 }}>No returned lab tests</div>
        )}
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Outpatient Clinical Consultation</h1>
          <p className="hms-page-subtitle">Review patient vitals, send lab requisitions, analyze findings, and prescribe medications.</p>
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

              {/* Lab Findings Display (When Returning from Lab Tech) */}
              {isLabReturned && (
                <div style={{ marginTop: '20px', padding: '12px', background: '#ecfdf5', borderRadius: '6px', border: '1px solid #10b981' }}>
                  <h3 style={{ margin: '0 0 8px 0', color: '#065f46', fontSize: '14px' }}>🔬 Lab Test Findings ({selectedPatient.test_name}):</h3>
                  <p style={{ margin: 0, color: '#047857', whiteSpace: 'pre-wrap', fontWeight: 'bold' }}>{consultation.labResults}</p>
                </div>
              )}
            </div>

            {/* Assessment & Orders Panel */}
            <div className="hms-card">
              <h2 className="hms-card-header">Clinical Record & Requisitions</h2>
              <form onSubmit={handleFinalizeConsultation}>
                
                {/* 1. Signs & Symptoms */}
                <div className="hms-form-group">
                  <label htmlFor="doc-symp">Signs & Symptoms Presented</label>
                  <input 
                    id="doc-symp"
                    type="text"
                    className="hms-form-control" 
                    placeholder="e.g. Fever, Headache, Joint Pain"
                    value={consultation.symptoms}
                    onChange={(e) => setConsultation({...consultation, symptoms: e.target.value})}
                  />
                </div>

                {/* 2. Lab Test Request */}
                <div className="hms-form-group" style={{ background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px dashed #cbd5e1' }}>
                  <label htmlFor="doc-lab" style={{ fontWeight: 'bold' }}>Lab Investigation Request</label>
                  <input 
                    id="doc-lab"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. Full Blood Count, Malaria Antigen Test, Urinalysis" 
                    value={consultation.labOrder}
                    onChange={(e) => setConsultation({...consultation, labOrder: e.target.value})}
                  />

                  {!isLabReturned && (
                    <button 
                      type="button" 
                      className="hms-btn hms-btn-amber" 
                      style={{ marginTop: '8px' }}
                      disabled={submitting || !consultation.labOrder}
                      onClick={handleRequestLabOnly}
                    >
                      {submitting ? 'Sending...' : 'Request Lab Test Only (Send to Lab Tech)'}
                    </button>
                  )}
                </div>

                {/* 3. Diagnosis */}
                <div className="hms-form-group" style={{ marginTop: '15px' }}>
                  <label htmlFor="doc-diag">Diagnosis & Diagnostic Findings</label>
                  <textarea 
                    id="doc-diag"
                    className="hms-form-control" 
                    rows="2" 
                    placeholder="Enter final diagnosis post lab findings..."
                    required={isLabReturned}
                    value={consultation.diagnosis}
                    onChange={(e) => setConsultation({...consultation, diagnosis: e.target.value})}
                  />
                </div>

                {/* 4. Prescription */}
                <div className="hms-form-group">
                  <label htmlFor="doc-rx">Prescription & Dosage</label>
                  <textarea 
                    id="doc-rx"
                    className="hms-form-control" 
                    rows="2" 
                    placeholder="e.g. Paracetamol 500mg TDS for 5 days" 
                    value={consultation.prescription}
                    onChange={(e) => setConsultation({...consultation, prescription: e.target.value})}
                  />
                </div>

                {/* 5. Additional Doctor Notes */}
                <div className="hms-form-group">
                  <label htmlFor="doc-notes">Additional Notes</label>
                  <input 
                    id="doc-notes"
                    type="text" 
                    className="hms-form-control" 
                    placeholder="e.g. Bed rest and adequate fluids recommended" 
                    value={consultation.notes}
                    onChange={(e) => setConsultation({...consultation, notes: e.target.value})}
                  />
                </div>

                <div className="doctor-actions-row">
                  <button type="submit" className="hms-btn hms-btn-primary" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Finalize & Send to Cashier/Pharmacy'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          <div className="hms-card">
            <p style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
              Select a patient from the consultation queue or from returned lab results.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default DoctorDashboard;