import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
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
    labResults: ''
  });

  const [drugSearchInput, setDrugSearchInput] = useState('');
  const [selectedDrugs, setSelectedDrugs] = useState([]);

  const [drugSuggestions, setDrugSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeoutRef = useRef(null);
  const isLabReturnedRef = useRef(false);

  const totalPrescriptionAmount = selectedDrugs.reduce(
    (sum, drug) => sum + (Number(drug.unit_price) || 0),
    0
  );

  const applySelectedPatient = (patient, fromLabQueue) => {
    isLabReturnedRef.current = fromLabQueue;
    setSelectedPatient(patient);
    setIsLabReturned(fromLabQueue);
    setSelectedDrugs([]);
    setDrugSearchInput('');
    setDrugSuggestions([]);
    setShowSuggestions(false);

    if (!patient) {
      setConsultation({
        symptoms: '',
        diagnosis: '',
        notes: '',
        labOrder: '',
        labResults: ''
      });
      return;
    }

    if (fromLabQueue) {
      setConsultation({
        symptoms: patient.symptoms || '',
        diagnosis: '',
        notes: '',
        labOrder: patient.test_name || '',
        labResults: patient.lab_results || ''
      });
    } else {
      setConsultation({
        symptoms: '',
        diagnosis: '',
        notes: '',
        labOrder: '',
        labResults: ''
      });
    }
  };

  const selectFirstAvailable = (nextActiveQueue, nextLabQueue) => {
    if (nextActiveQueue.length > 0) {
      applySelectedPatient(nextActiveQueue[0], false);
    } else if (nextLabQueue.length > 0) {
      applySelectedPatient(nextLabQueue[0], true);
    } else {
      applySelectedPatient(null, false);
    }
  };

  const fetchDoctorData = async (forceSelectFirst = false) => {
    try {
      const [queueRes, labRes] = await Promise.all([
        api.get('/api/doctor/queue'),
        api.get('/api/doctor/lab-results-queue')
      ]);

      const nextActiveQueue = Array.isArray(queueRes.data) ? queueRes.data : [];
      setActiveQueue(nextActiveQueue);

      const nextLabQueue = Array.isArray(labRes.data) ? labRes.data : [];
      setPendingLabQueue(nextLabQueue);

      if (forceSelectFirst) {
        selectFirstAvailable(nextActiveQueue, nextLabQueue);
        return;
      }

      setSelectedPatient((prevSelected) => {
        if (!prevSelected) {
          if (nextActiveQueue.length > 0) {
            isLabReturnedRef.current = false;
            setIsLabReturned(false);
            setConsultation({
              symptoms: '',
              diagnosis: '',
              notes: '',
              labOrder: '',
              labResults: ''
            });
            return nextActiveQueue[0];
          }
          if (nextLabQueue.length > 0) {
            const firstLab = nextLabQueue[0];
            isLabReturnedRef.current = true;
            setIsLabReturned(true);
            setConsultation({
              symptoms: firstLab.symptoms || '',
              diagnosis: '',
              notes: '',
              labOrder: firstLab.test_name || '',
              labResults: firstLab.lab_results || ''
            });
            return firstLab;
          }
          return null;
        }

        if (isLabReturnedRef.current) {
          const stillInLab = nextLabQueue.some(
            (p) => p.consultation_id === prevSelected.consultation_id
          );
          if (stillInLab) return prevSelected;
        } else {
          const stillInQueue = nextActiveQueue.some(
            (p) => p.appointment_id === prevSelected.appointment_id
          );
          if (stillInQueue) return prevSelected;
        }

        if (nextActiveQueue.length > 0) {
          isLabReturnedRef.current = false;
          setIsLabReturned(false);
          setSelectedDrugs([]);
          setDrugSearchInput('');
          setConsultation({
            symptoms: '',
            diagnosis: '',
            notes: '',
            labOrder: '',
            labResults: ''
          });
          return nextActiveQueue[0];
        }
        if (nextLabQueue.length > 0) {
          const firstLab = nextLabQueue[0];
          isLabReturnedRef.current = true;
          setIsLabReturned(true);
          setSelectedDrugs([]);
          setDrugSearchInput('');
          setConsultation({
            symptoms: firstLab.symptoms || '',
            diagnosis: '',
            notes: '',
            labOrder: firstLab.test_name || '',
            labResults: firstLab.lab_results || ''
          });
          return firstLab;
        }

        isLabReturnedRef.current = false;
        setIsLabReturned(false);
        return null;
      });
    } catch (err) {
      console.error('Error fetching doctor dashboard data:', err);
    }
  };

  useEffect(() => {
    fetchDoctorData(true);
    const interval = setInterval(() => fetchDoctorData(false), 4000);
    return () => clearInterval(interval);
  }, []);

  const selectPatientFromQueue = (patient) => {
    applySelectedPatient(patient, false);
  };

  const selectPatientFromLabQueue = (patient) => {
    applySelectedPatient(patient, true);
  };

  const handleDrugSearchChange = (e) => {
    const value = e.target.value;
    setDrugSearchInput(value);

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    if (!value || value.trim().length === 0) {
      setDrugSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await api.get('/api/doctor/drugs/search', {
          params: { q: value }
        });
        if (Array.isArray(res.data)) {
          setDrugSuggestions(res.data);
          setShowSuggestions(true);
        }
      } catch (err) {
        console.error('Error fetching drug suggestions:', err);
      }
    }, 300);
  };

  const handleSelectDrugSuggestion = (drug) => {
    setSelectedDrugs([
      ...selectedDrugs,
      {
        id: drug.id,
        name: drug.name,
        category: drug.category,
        stock: drug.stock,
        unit_price: drug.unit_price,
        dosage: 'As directed'
      }
    ]);
    setDrugSearchInput('');
    setDrugSuggestions([]);
    setShowSuggestions(false);
  };

  const handleRemoveDrug = (index) => {
    const updated = selectedDrugs.filter((_, i) => i !== index);
    setSelectedDrugs(updated);
  };

  const handleRequestLabOnly = async () => {
    if (!selectedPatient) return;
    if (!consultation.labOrder || consultation.labOrder.trim() === '') {
      alert('Please enter a lab test request before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/doctor/request-lab', {
        appointment_id: selectedPatient.appointment_id,
        doctor_id: 1,
        symptoms: consultation.symptoms || 'Symptoms Recorded',
        lab_tests: consultation.labOrder
      });

      alert(`Lab request submitted for ${selectedPatient.first_name} ${selectedPatient.last_name}! Sent to Laboratory.`);
      await fetchDoctorData(true);
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      alert(`Failed to send lab request: ${errorMsg}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinalizeConsultation = async (e) => {
    e.preventDefault();
    if (!selectedPatient) return;

    setSubmitting(true);
    try {
      const medicationString = selectedDrugs.map(d => `${d.name} (Dosage: ${d.dosage})`).join(', ');
      const calculatedTotal = Number(totalPrescriptionAmount.toFixed(2));

      await api.post('/api/doctor/consultation', {
        appointment_id: selectedPatient.appointment_id,
        consultation_id: selectedPatient.consultation_id || null,
        patient_id: selectedPatient.patient_id,
        doctor_id: 1,
        symptoms: consultation.symptoms || 'General Checkup',
        diagnosis: consultation.diagnosis,
        notes: consultation.notes,
        lab_tests: consultation.labOrder,
        prescriptions: selectedDrugs.length > 0 ? {
          medication: medicationString,
          dosage: 'As directed',
          instructions: consultation.notes || 'Take after meals'
        } : null,
        total_fee: calculatedTotal
      });

      alert(`Consultation finalized and saved for ${selectedPatient.first_name} ${selectedPatient.last_name}! Sent to Cashier & Pharmacy.`);
      await fetchDoctorData(true);
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      alert(`Failed to save consultation: ${errorMsg}`);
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
            <div className="hms-card">
              <h2 className="hms-card-header">Vitals & Patient Info</h2>
              <div className="doctor-vitals-item"><span>Name:</span> <strong>{selectedPatient.first_name} {selectedPatient.last_name}</strong></div>
              <div className="doctor-vitals-item"><span>Patient ID:</span> <strong>#P-{selectedPatient.patient_id}</strong></div>
              <div className="doctor-vitals-item"><span>Blood Pressure:</span> <strong>{selectedPatient.bp || 'N/A'}</strong></div>
              <div className="doctor-vitals-item"><span>Temperature:</span> <strong>{selectedPatient.temperature ? `${selectedPatient.temperature} °C` : 'N/A'}</strong></div>
              <div className="doctor-vitals-item"><span>Pulse Rate:</span> <strong>{selectedPatient.pulse ? `${selectedPatient.pulse} bpm` : 'N/A'}</strong></div>
              <div className="doctor-vitals-item"><span>Weight:</span> <strong>{selectedPatient.weight ? `${selectedPatient.weight} kg` : 'N/A'}</strong></div>
              <div className="doctor-vitals-item">
                <span>Triage Urgency:</span>
                <span className={`hms-badge ${selectedPatient.urgency_level === 'Emergency' ? 'hms-badge-danger' : selectedPatient.urgency_level === 'Urgent' ? 'hms-badge-warning' : 'hms-badge-success'}`}>
                  {selectedPatient.urgency_level || 'Normal'}
                </span>
              </div>

              {isLabReturned && (
                <div style={{ marginTop: '20px', padding: '12px', background: '#ecfdf5', borderRadius: '6px', border: '1px solid #10b981' }}>
                  <h3 style={{ margin: '0 0 8px 0', color: '#065f46', fontSize: '14px' }}>🔬 Lab Test Findings ({selectedPatient.test_name}):</h3>
                  <p style={{ margin: 0, color: '#047857', whiteSpace: 'pre-wrap', fontWeight: 'bold' }}>{consultation.labResults}</p>
                </div>
              )}
            </div>

            <div className="hms-card">
              <h2 className="hms-card-header">Clinical Record & Requisitions</h2>
              <form onSubmit={handleFinalizeConsultation}>

                <div className="hms-form-group">
                  <label htmlFor="doc-symp">Signs & Symptoms Presented</label>
                  <input
                    id="doc-symp"
                    type="text"
                    className="hms-form-control"
                    placeholder="e.g. Fever, Headache, Joint Pain"
                    value={consultation.symptoms}
                    onChange={(e) => setConsultation({ ...consultation, symptoms: e.target.value })}
                  />
                </div>

                <div className="hms-form-group" style={{ background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px dashed #cbd5e1' }}>
                  <label htmlFor="doc-lab" style={{ fontWeight: 'bold' }}>Lab Investigation Request</label>
                  <input
                    id="doc-lab"
                    type="text"
                    className="hms-form-control"
                    placeholder="e.g. Full Blood Count, Malaria Antigen Test, Urinalysis"
                    value={consultation.labOrder}
                    onChange={(e) => setConsultation({ ...consultation, labOrder: e.target.value })}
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

                <div className="hms-form-group" style={{ marginTop: '15px' }}>
                  <label htmlFor="doc-diag">Diagnosis & Diagnostic Findings</label>
                  <textarea
                    id="doc-diag"
                    className="hms-form-control"
                    rows="2"
                    placeholder="Enter final diagnosis post lab findings..."
                    required={isLabReturned}
                    value={consultation.diagnosis}
                    onChange={(e) => setConsultation({ ...consultation, diagnosis: e.target.value })}
                  />
                </div>

                <div className="hms-form-group" style={{ position: 'relative' }}>
                  <label htmlFor="doc-rx">Prescription & Dosage (Live Database Inventory)</label>
                  <input
                    id="doc-rx"
                    type="text"
                    className="hms-form-control"
                    placeholder="Type to search drugs from inventory (e.g. Amoxicillin)..."
                    value={drugSearchInput}
                    onChange={handleDrugSearchChange}
                    onFocus={() => { if (drugSuggestions.length > 0) setShowSuggestions(true); }}
                  />

                  {showSuggestions && drugSuggestions.length > 0 && (
                    <ul style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      backgroundColor: '#fff',
                      border: '1px solid #cbd5e1',
                      borderRadius: '4px',
                      maxHeight: '180px',
                      overflowY: 'auto',
                      listStyle: 'none',
                      padding: 0,
                      margin: '4px 0 0 0',
                      zIndex: 10,
                      boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                    }}>
                      {drugSuggestions.map((drug) => (
                        <li
                          key={drug.id}
                          onClick={() => handleSelectDrugSuggestion(drug)}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            borderBottom: '1px solid #f1f5f9',
                            fontSize: '13px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = '#fff'; }}
                        >
                          <span><strong>{drug.name}</strong> ({drug.category})</span>
                          <span style={{ color: drug.stock > 10 ? '#059669' : '#dc2626', fontWeight: 'bold' }}>
                            Stock: {drug.stock} | KES {drug.unit_price}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {selectedDrugs.length > 0 && (
                    <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {selectedDrugs.map((drug, index) => (
                        <div key={index} style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: '#f0fdf4',
                          border: '1px solid #bbf7d0',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          fontSize: '13px'
                        }}>
                          <div>
                            <strong>{drug.name}</strong> <span style={{ color: '#047857' }}>(Stock: {drug.stock} | KES {drug.unit_price})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveDrug(index)}
                            style={{
                              background: '#ef4444',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '4px',
                              padding: '2px 6px',
                              cursor: 'pointer',
                              fontSize: '12px'
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="hms-form-group">
                  <label htmlFor="doc-notes">Additional Notes</label>
                  <input
                    id="doc-notes"
                    type="text"
                    className="hms-form-control"
                    placeholder="e.g. Bed rest and adequate fluids recommended"
                    value={consultation.notes}
                    onChange={(e) => setConsultation({ ...consultation, notes: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: '12px', fontSize: '14px', fontWeight: 'bold' }}>
                  Total Prescription Amount: KES {totalPrescriptionAmount.toFixed(2)}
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
              No patients available in the queue.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default DoctorDashboard;
