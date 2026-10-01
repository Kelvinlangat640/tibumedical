import React, { useState } from 'react';
import './Dashboard.css';

const PatientPortal = () => {
  const [activeTab, setActiveTab] = useState('records');

  const appointments = [
    { id: 'APT-10', doctor: 'Dr. Smith', dept: 'General Medicine', date: '2026-10-15', time: '10:00 AM', status: 'Confirmed' }
  ];

  const medicalHistory = [
    { date: '2026-09-12', diagnosis: 'Acute Bacterial Tonsillitis', doctor: 'Dr. Omondi', prescription: 'Amoxicillin 500mg' }
  ];

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Patient Portal</div>
        <button 
          className={`hms-nav-item ${activeTab === 'records' ? 'active' : ''}`}
          onClick={() => setActiveTab('records')}
        >
          Medical Records
        </button>
        <button 
          className={`hms-nav-item ${activeTab === 'appointments' ? 'active' : ''}`}
          onClick={() => setActiveTab('appointments')}
        >
          Appointments
        </button>
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Personal Health Records & Consultations</h1>
          <p className="hms-page-subtitle">Access your clinical history, prescriptions, and upcoming appointments.</p>
        </div>

        {activeTab === 'records' && (
          <div className="hms-card">
            <h2 className="hms-card-header">Past Consultation History</h2>
            <div className="hms-table-responsive">
              <table className="hms-table">
                <thead>
                  <tr>
                    <th>Visit Date</th>
                    <th>Attending Doctor</th>
                    <th>Diagnosis / Notes</th>
                    <th>Prescribed Medication</th>
                  </tr>
                </thead>
                <tbody>
                  {medicalHistory.map((rec, idx) => (
                    <tr key={idx}>
                      <td><strong>{rec.date}</strong></td>
                      <td>{rec.doctor}</td>
                      <td>{rec.diagnosis}</td>
                      <td>{rec.prescription}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="hms-card">
            <h2 className="hms-card-header">Scheduled Appointments</h2>
            <div className="hms-table-responsive">
              <table className="hms-table">
                <thead>
                  <tr>
                    <th>Appt ID</th>
                    <th>Doctor</th>
                    <th>Department</th>
                    <th>Date & Time</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((apt) => (
                    <tr key={apt.id}>
                      <td><strong>{apt.id}</strong></td>
                      <td>{apt.doctor}</td>
                      <td>{apt.dept}</td>
                      <td>{apt.date} at {apt.time}</td>
                      <td>
                        <span className="hms-badge hms-badge-success">{apt.status}</span>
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

export default PatientPortal;