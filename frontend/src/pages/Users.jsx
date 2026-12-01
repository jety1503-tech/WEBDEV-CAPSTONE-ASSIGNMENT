import { useState } from 'react';
import { api, qs } from '../api';
import { Alert, Badge, Card, Empty, fmtDate, useFetch } from '../components/UI';

const blank = { name: '', email: '', password: '', role: 'warden' };

export default function Users() {
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const list = useFetch(() => api(`/users${qs({ role, search })}`), [role, search]);
  const [form, setForm] = useState(blank);
  const [msg, setMsg] = useState({ type: 'error', text: '' });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api('/users', { method: 'POST', body: form });
      setMsg({ type: 'success', text: `${form.role} account created.` });
      setForm(blank);
      list.reload();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name}?`)) return;
    try {
      await api(`/users/${u._id}`, { method: 'DELETE' });
      list.reload();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const rows = list.data?.users || [];

  return (
    <>
      <div className="page-head">
        <h1>Users</h1>
      </div>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>
        {msg.text || list.error}
      </Alert>

      <Card title="Create warden / admin account">
        <form onSubmit={submit} className="form inline-form">
          <label>
            Name
            <input required value={form.name} onChange={set('name')} />
          </label>
          <label>
            Email
            <input type="email" required value={form.email} onChange={set('email')} />
          </label>
          <label>
            Password
            <input type="password" minLength={6} required value={form.password} onChange={set('password')} />
          </label>
          <label>
            Role
            <select value={form.role} onChange={set('role')}>
              <option>warden</option>
              <option>admin</option>
              <option>student</option>
            </select>
          </label>
          <div className="form-actions">
            <button className="btn btn-primary">Create</button>
          </div>
        </form>
      </Card>

      <div className="filters">
        <input placeholder="Search name, email, roll no." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          <option>student</option>
          <option>warden</option>
          <option>admin</option>
        </select>
      </div>

      <Card title={`Accounts (${rows.length})`}>
        {rows.length === 0 ? (
          <Empty>No users found.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Roll no.</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.rollNo || '-'}</td>
                    <td>
                      <Badge value={u.role} />
                    </td>
                    <td>{fmtDate(u.createdAt)}</td>
                    <td className="actions">
                      <button className="btn btn-danger btn-sm" onClick={() => remove(u)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
