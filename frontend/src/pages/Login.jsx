import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Alert } from '../components/UI';

const DEMO = [
  { role: 'Student', email: 'student1@hostelease.com', password: 'student123' },
  { role: 'Warden', email: 'warden@hostelease.com', password: 'warden123' },
  { role: 'Admin', email: 'admin@hostelease.com', password: 'admin123' },
];

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email, form.password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <h1>🏠 HostelEase</h1>
        <p>Room allocation and maintenance complaints, handled in one place.</p>
        <ul>
          <li>Students request rooms and track complaints</li>
          <li>Wardens allot rooms with live capacity checks</li>
          <li>Admins see occupancy and complaint statistics</li>
        </ul>
      </div>
      <form className="auth-card" onSubmit={submit}>
        <h2>Welcome back</h2>
        <Alert onClose={() => setError('')}>{error}</Alert>
        <label>
          Email
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label>
          Password
          <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="muted center">
          New student? <Link to="/register">Create an account</Link>
        </p>
        <div className="demo">
          <span>Demo accounts (after running the seed script)</span>
          {DEMO.map((d) => (
            <button type="button" key={d.role} className="chip" onClick={() => setForm({ email: d.email, password: d.password })}>
              {d.role}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
