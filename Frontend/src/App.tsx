import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './layouts/Layout';
import Dashboard from './pages/Dashboard';
import EmployeeRegistration from './pages/EmployeeRegistration';
import Attendance from './pages/Attendance';
import LeaveManagement from './pages/LeaveManagement';
import PerformanceEvaluation from './pages/PerformanceEvaluation';
import UserManagement from './pages/UserManagement';
import Analytics from './pages/Analytics';
import InstitutionalLibrary from './pages/InstitutionalLibrary';

import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Employees from './pages/Employees';
import Profile from './pages/Profile';
import Coordination from './pages/Coordination';

import { useAuth } from './hooks/useAuth';

const DashboardRoute = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  if (user?.role === 'IT_ASSISTANCE') {
    return <Navigate to="/settings" replace />;
  }
  return <>{children}</>;
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const AuthRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

/** Performance management — accessible to all for their own goals/evals, managed by ADMIN | HR | SUPERVISOR */
const PerformanceRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

/** ADMIN | HR | SUPERVISOR — Analytics. IT Assistance restricted. */
const AnalyticsRoute = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const allowed = ['ADMIN', 'HR', 'SUPERVISOR'].includes(user?.role || '');
  if (!allowed) return <Navigate to="/" replace />;
  return <>{children}</>;
};



/** ADMIN | IT_ASSISTANCE — user accounts management */
const UserMgmtRoute = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const allowed = ['ADMIN', 'IT_ASSISTANCE'].includes(user?.role || '');
  if (!allowed) return <Navigate to="/" replace />;
  return <>{children}</>;
};

/** ADMIN | HR | IT_ASSISTANCE — employee registration */
const RegistrationRoute = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const allowed = ['ADMIN', 'HR'].includes(user?.role || '');
  if (!allowed) return <Navigate to="/" replace />;
  return <>{children}</>;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
        <Route path="/register" element={<AuthRoute><Register /></AuthRoute>} />
        <Route path="/forgot-password" element={<AuthRoute><ForgotPassword /></AuthRoute>} />

        {/* Protected Routes wrapped in Layout */}
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/" element={<DashboardRoute><Dashboard /></DashboardRoute>} />
          <Route path="/employees" element={<ProtectedRoute><Employees /></ProtectedRoute>} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/leave" element={<LeaveManagement />} />

          {/* Performance — Admin, HR, Supervisor */}
          <Route path="/performance" element={<PerformanceRoute><PerformanceEvaluation /></PerformanceRoute>} />

          {/* Institutional Library — all authenticated users */}
          <Route path="/institutional" element={<InstitutionalLibrary />} />

          <Route path="/profile" element={<Profile />} />

          {/* Coordination — All users */}
          <Route path="/coordination" element={<Coordination />} />

          {/* Admin/HR/IT Specific Routes */}
          <Route path="/register-employee" element={<RegistrationRoute><EmployeeRegistration /></RegistrationRoute>} />
          <Route path="/analytics" element={<AnalyticsRoute><Analytics /></AnalyticsRoute>} />

          {/* User Accounts — Admin & IT_ASSISTANCE */}
          <Route path="/settings" element={<UserMgmtRoute><UserManagement /></UserMgmtRoute>} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
