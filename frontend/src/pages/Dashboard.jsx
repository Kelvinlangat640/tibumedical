import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import './Theme.css';
import './Dashboard.css';

import ReceptionistDashboard from './ReceptionistDashboard';
import NurseDashboard from './NurseDashboard';
import DoctorDashboard from './DoctorDashboard';
import LabTechDashboard from './LabTechDashboard';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);

  const renderRoleSection = () => {
    switch (user?.role) {
      case 'Super Admin':
      case 'Hospital Administrator':
        return (
          <div className="hms-card">
            <h2 className="hms-card-header">System Administration & Overview</h2>
            <p>Manage users, departments, and overall hospital system configurations.</p>
          </div>
        );

      case 'Receptionist':
        return <ReceptionistDashboard />;

      case 'Nurse':
        return <NurseDashboard />;

      case 'Doctor/Clinician':
      case 'Doctor':
        return <DoctorDashboard />;

      case 'Laboratory Technician':
      case 'Lab Tech':
        return <LabTechDashboard />;

      case 'Pharmacist':
        return (
          <div className="hms-card">
            <h2 className="hms-card-header">Pharmacy Management</h2>
            <p>Prescription fulfillments and inventory management.</p>
          </div>
        );

      case 'Cashier/Accountant':
        return (
          <div className="hms-card">
            <h2 className="hms-card-header">Billing & Payments</h2>
            <p>Invoicing, payment processing, and receipts management.</p>
          </div>
        );

      case 'Patient':
        return (
          <div className="hms-card">
            <h2 className="hms-card-header">Patient Portal</h2>
            <p>View medical records, appointments, and invoices.</p>
          </div>
        );

      default:
        return (
          <div className="hms-card">
            <h2 className="hms-card-header">Unauthorized Role View</h2>
            <p>Your current user role is not authorized or recognized by the system.</p>
          </div>
        );
    }
  };

  return (
    <div className="hms-app-wrapper">
      <header className="hms-role-toolbar">
        <span className="hms-app-title">Hospital Management System</span>
        
        <div className="hms-role-selector-box">
          <span className="hms-role-label">
            Welcome, <strong>{user?.name || 'User'}</strong> (<strong>{user?.role || 'Guest'}</strong>)
          </span>
          <button onClick={logout} className="hms-btn hms-btn-danger" style={{ marginLeft: '15px' }}>
            Logout
          </button>
        </div>
      </header>

      <div className="hms-portal-view">
        {renderRoleSection()}
      </div>
    </div>
  );
};

export default Dashboard;