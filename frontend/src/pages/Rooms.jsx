import { useState } from 'react';
import { api, qs } from '../api';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, Bar, Card, Empty, useFetch } from '../components/UI';

const blank = { hostel: '', block: '', roomNumber: '', floor: 0, capacity: 2 };

export default function Rooms() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ hostel: '', block: '', vacant: '' });
  const rooms = useFetch(() => api(`/rooms${qs(filters)}`), [filters]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState({ type: 'error', text: '' });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const rows = rooms.data?.rooms || [];

  const submit = async (e) => {
    e.preventDefault();
    setMsg({ type: 'error', text: '' });
    const body = { ...form, floor: Number(form.floor), capacity: Number(form.capacity) };
    try {
      if (editing) await api(`/rooms/${editing}`, { method: 'PUT', body });
      else await api('/rooms', { method: 'POST', body });
      setMsg({ type: 'success', text: editing ? 'Room updated.' : 'Room added.' });
      setForm(blank);
      setEditing(null);
      rooms.reload();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const edit = (r) => {
    setEditing(r._id);
    setForm({ hostel: r.hostel, block: r.block, roomNumber: r.roomNumber, floor: r.floor, capacity: r.capacity });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete room ${r.block}-${r.roomNumber}?`)) return;
    try {
      await api(`/rooms/${r._id}`, { method: 'DELETE' });
      rooms.reload();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Hostels, Blocks &amp; Rooms</h1>
      </div>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>
        {msg.text || rooms.error}
      </Alert>

      <Card title={editing ? 'Edit room' : 'Add a room'}>
        <form onSubmit={submit} className="form inline-form">
          <label>
            Hostel
            <input required value={form.hostel} onChange={set('hostel')} placeholder="Aryabhatta Hostel" />
          </label>
          <label>
            Block
            <input required value={form.block} onChange={set('block')} placeholder="A" />
          </label>
          <label>
            Room no.
            <input required value={form.roomNumber} onChange={set('roomNumber')} placeholder="101" />
          </label>
          <label>
            Floor
            <input type="number" min={0} value={form.floor} onChange={set('floor')} />
          </label>
          <label>
            Capacity
            <input type="number" min={1} max={10} required value={form.capacity} onChange={set('capacity')} />
          </label>
          <div className="form-actions">
            <button className="btn btn-primary">{editing ? 'Save' : 'Add room'}</button>
            {editing && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setEditing(null);
                  setForm(blank);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </Card>

      <div className="filters">
        <input placeholder="Filter by hostel" value={filters.hostel} onChange={(e) => setFilters({ ...filters, hostel: e.target.value })} />
        <input placeholder="Block" value={filters.block} onChange={(e) => setFilters({ ...filters, block: e.target.value })} />
        <select value={filters.vacant} onChange={(e) => setFilters({ ...filters, vacant: e.target.value })}>
          <option value="">All rooms</option>
          <option value="true">Only vacant</option>
        </select>
      </div>

      <Card title={`Rooms (${rows.length})`}>
        {rows.length === 0 ? (
          <Empty>No rooms match.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Hostel</th>
                  <th>Block</th>
                  <th>Room</th>
                  <th>Floor</th>
                  <th>Occupancy</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r._id}>
                    <td>{r.hostel}</td>
                    <td>{r.block}</td>
                    <td>{r.roomNumber}</td>
                    <td>{r.floor}</td>
                    <td style={{ minWidth: 130 }}>
                      {r.occupied}/{r.capacity}
                      <Bar percent={(r.occupied / r.capacity) * 100} />
                    </td>
                    <td>
                      <Badge value={r.status} />
                    </td>
                    <td className="actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => edit(r)}>
                        Edit
                      </button>
                      {user.role === 'admin' && (
                        <button className="btn btn-danger btn-sm" onClick={() => remove(r)}>
                          Delete
                        </button>
                      )}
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
