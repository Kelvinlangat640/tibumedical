import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import './Theme.css';
import './Dashboard.css';

import ReceptionistDashboard from './ReceptionistDashboard';
import NurseDashboard from './NurseDashboard';
import DoctorDashboard from './DoctorDashboard';
import LabTechDashboard from './LabTechDashboard';
import PharmacyManagement from './PharmacyManagement';
import CashierAccountant from './CashierAccountant';
import PatientPortal from './PatientPortal';
import HospitalAdministrator from './HospitalAdministrator';
import SuperAdmin from './SuperAdmin';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);

  const renderRoleSection = () => {
    switch (user?.role) {
      case 'Super Admin':
        return <SuperAdmin />;

      case 'Hospital Administrator':
        return <HospitalAdministrator />;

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
        return <PharmacyManagement />;

      case 'Cashier/Accountant':
        return <CashierAccountant />;

      case 'Patient':
        return <PatientPortal />;

      default:
        return (
          <div className="hms-card" style={{ margin: '28px' }}>
            <h2 className="hms-card-header">Unauthorized Role View</h2>
            <p>Your current user role ({user?.role || 'None'}) is not authorized or recognized by the system.</p>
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