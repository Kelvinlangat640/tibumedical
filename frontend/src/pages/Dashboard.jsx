import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);

  const renderRoleSection = () => {
    switch (user?.role) {
      case 'Super Admin':
      case 'Hospital Administrator': // Role views matching specified workflow[span_3](start_span)[span_3](end_span)
        return <div><h3>System Administration & Overview</h3><p>Manage users, departments, and system settings.</p></div>;
      case 'Receptionist': // Role views matching specified workflow[span_4](start_span)[span_4](end_span)
        return <div><h3>Reception & Queue Management</h3><p>Patient Registration and Appointment Queueing.</p></div>;
      case 'Doctor/Clinician': // Role views matching specified workflow[span_5](start_span)[span_5](end_span)
        return <div><h3>Clinical Workstation</h3><p>Consultations, Diagnoses, and Treatment Plans.</p></div>;
      case 'Nurse': // Role views matching specified workflow[span_6](start_span)[span_6](end_span)
        return <div><h3>Nursing Station</h3><p>Patient Vitals and Triage.</p></div>;
      case 'Laboratory Technician': // Role views matching specified workflow[span_7](start_span)[span_7](end_span)
        return <div><h3>Laboratory Portal</h3><p>Lab Tests, Sample Processing, and Results.</p></div>;
      case 'Pharmacist': // Role views matching specified workflow[span_8](start_span)[span_8](end_span)
        return <div><h3>Pharmacy Management</h3><p>Prescription Fulfillments and Inventory.</p></div>;
      case 'Cashier/Accountant': // Role views matching specified workflow[span_9](start_span)[span_9](end_span)
        return <div><h3>Billing & Payments</h3><p>Invoicing, Payment Processing, and Receipts.</p></div>;
      case 'Patient': // Role views matching specified workflow[span_10](start_span)[span_10](end_span)
        return <div><h3>Patient Portal</h3><p>View Medical Records, Appointments, and Invoices.</p></div>;
      default:
        return <p>Unauthorized Role View.</p>;
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #ccc', paddingBottom: '10px' }}>
        <h2>Tibu Medical Center</h2>
        <div>
          <span>Welcome, {user?.name} (<strong>{user?.role}</strong>)</span>
          <button onClick={logout} style={{ marginLeft: '15px' }}>Logout</button>
        </div>
      </header>
      <main style={{ marginTop: '20px' }}>
        {renderRoleSection()}
      </main>
    </div>
  );
};

export default Dashboard;