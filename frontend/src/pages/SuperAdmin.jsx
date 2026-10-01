import React, { useState } from 'react';
import './Dashboard.css';

const SuperAdmin = () => {
  const [users, setUsers] = useState([
    { id: 'USR-01', name: 'Kelvin Kibet', email: 'kelvinlangat640@gmail.com', role: 'Super Admin', status: 'Active' },
    { id: 'USR-02', name: 'Jane Doe', email: 'jane.doe@hms.com', role: 'Doctor/Clinician', status: 'Active' },
    { id: 'USR-03', name: 'Peter Mwangi', email: 'peter.m@hms.com', role: 'Nurse', status: 'Active' }
  ]);

  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'Doctor/Clinician' });

  const handleAddUser = (e) => {
    e.preventDefault();
    const created = {
      id: `USR-0${users.length + 1}`,
      ...newUser,
      status: 'Active'
    };
    setUsers([...users, created]);
    setNewUser({ name: '', email: '', role: 'Doctor/Clinician' });
    alert(`User Account for ${created.name} successfully created with role ${created.role}!`);
  };

  return (
    <div className="hms-dashboard-container">
      <aside className="hms-sidebar">
        <div className="hms-sidebar-title">Super Admin</div>
        <div className="hms-sidebar-section-title">System Control</div>
        <button className="hms-nav-item active">User Authorization</button>
      </aside>

      <main className="hms-main-content">
        <div className="hms-page-header">
          <h1 className="hms-page-title">Super Administrator Security Panel</h1>
          <p className="hms-page-subtitle">Provision user credentials, assign role privileges, and oversee system security.</p>
        </div>

        <div className="hms-card superadmin-form-card">
          <h2 className="hms-card-header">Provision New System Account</h2>
          <form onSubmit={handleAddUser}>
            <div className="hms-form-group">
              <label htmlFor="sa-name">Full Name</label>
              <input 
                id="sa-name"
                type="text" 
                className="hms-form-control" 
                placeholder="e.g. Dr. John Kiprop" 
                required 
                value={newUser.name}
                onChange={(e) => setNewUser({...newUser, name: e.target.value})}
              />
            </div>

            <div className="hms-form-group">
              <label htmlFor="sa-email">Email Address</label>
              <input 
                id="sa-email"
                type="email" 
                className="hms-form-control" 
                placeholder="e.g. j.kiprop@hms.org" 
                required 
                value={newUser.email}
                onChange={(e) => setNewUser({...newUser, email: e.target.value})}
              />
            </div>

            <div className="hms-form-group">
              <label htmlFor="sa-role">Assign Role Permissions</label>
              <select 
                id="sa-role"
                className="hms-form-control"
                value={newUser.role}
                onChange={(e) => setNewUser({...newUser, role: e.target.value})}
              >
                <option value="Super Admin">Super Admin</option>
                <option value="Hospital Administrator">Hospital Administrator</option>
                <option value="Receptionist">Receptionist</option>
                <option value="Nurse">Nurse</option>
                <option value="Doctor/Clinician">Doctor/Clinician</option>
                <option value="Laboratory Technician">Laboratory Technician</option>
                <option value="Pharmacist">Pharmacist</option>
                <option value="Cashier/Accountant">Cashier/Accountant</option>
                <option value="Patient">Patient</option>
              </select>
            </div>

            <button type="submit" className="hms-btn hms-btn-primary">Provision Account</button>
          </form>
        </div>

        <div className="hms-card">
          <h2 className="hms-card-header">System Registered Accounts</h2>
          <div className="hms-table-responsive">
            <table className="hms-table">
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Account Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.id}</strong></td>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td><strong>{u.role}</strong></td>
                    <td>
                      <span className="hms-badge hms-badge-success">{u.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SuperAdmin;