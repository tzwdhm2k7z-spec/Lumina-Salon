
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/auth/Login';
import Dashboard from './pages/customer/Dashboard';
import Services from './pages/customer/Services';
import Booking from './pages/customer/Booking';
import MyAppointments from './pages/customer/MyAppointments';
import Profile from './pages/customer/Profile';
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import Location from "./pages/customer/Location";
import AdminDashboard from './pages/admin/Dashboard';
import ManageCustomers from './pages/admin/ManageCustomers';
import ManageStaff from './pages/admin/ManageStaff';
import ManageServices from './pages/admin/ManageServices';
import LoyaltyRewards from "./pages/customer/LoyaltyRewards";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/services" element={<Services />} />
        <Route path="/booking" element={<Booking />} />
        <Route path="/appointments" element={<MyAppointments />} />
        <Route path="/loyalty" element={<LoyaltyRewards />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ForgotPassword />} />
        <Route path="/location" element={<Location />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route
  path="/admin/customers"
  element={<ManageCustomers />}
/>
<Route
  path="/admin/staff"
  element={<ManageStaff />}
/>
<Route path="/admin/services" element={<ManageServices />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
