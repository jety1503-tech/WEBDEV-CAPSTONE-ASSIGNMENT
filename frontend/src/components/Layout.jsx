import { NavLink, Outlet, Navigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const NAV = {
  student: [
    { to: '/', label: 'Dashboard', icon: '📊', end: true },
    { to: '/my-room', label: 'My Room', icon: '🛏️' },
    { to: '/my-complaints', label: 'My Complaints', icon: '🛠️' },
  ],
  warden: [
    { to: '/', label: 'Dashboard', icon: '📊', end: true },
    { to: '/allocations', label: 'Room Requests', icon: '📝' },
    { to: '/rooms', label: 'Rooms', icon: '🏢' },
    { to: '/complaints', label: 'Complaints', icon: '🛠️' },
  ],
};
NAV.admin = [...NAV.warden, { to: '/users', label: 'Users', icon: '👥' }];

export function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="splash">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <span className="brand-logo">🏠</span> HostelEase
        </div>
        <nav onClick={() => setOpen(false)}>
          {NAV[user.role].map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>
              <span>{n.icon}</span> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="side-user">
          <div className="avatar">{user.name[0]}</div>
          <div className="side-user-info">
            <strong>{user.name}</strong>
            <span className={`role role-${user.role}`}>{user.role}</span>
          </div>
        </div>
        <button className="btn btn-ghost btn-block" onClick={logout}>
          Log out
        </button>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">
            ☰
          </button>
          <span className="topbar-title">HostelEase</span>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
