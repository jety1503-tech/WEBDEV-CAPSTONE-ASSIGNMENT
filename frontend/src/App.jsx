import { Routes, Route, Navigate } from 'react-router-dom';
import Layout, { ProtectedRoute } from './components/Layout';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import MyRoom from './pages/MyRoom';
import MyComplaints from './pages/MyComplaints';
import Allocations from './pages/Allocations';
import Rooms from './pages/Rooms';
import Complaints from './pages/Complaints';
import Users from './pages/Users';

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />

          <Route element={<ProtectedRoute roles={['student']} />}>
            <Route path="my-room" element={<MyRoom />} />
            <Route path="my-complaints" element={<MyComplaints />} />
          </Route>

          <Route element={<ProtectedRoute roles={['warden', 'admin']} />}>
            <Route path="allocations" element={<Allocations />} />
            <Route path="rooms" element={<Rooms />} />
            <Route path="complaints" element={<Complaints />} />
          </Route>

          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="users" element={<Users />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
