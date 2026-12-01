import { useState } from 'react';
import { api } from '../api';
import { Alert, Badge, Card, Empty, fmtDate, roomLabel, useFetch } from '../components/UI';

export default function MyRoom() {
  const alloc = useFetch(() => api('/allocations/my'));
  const hostels = useFetch(() => api('/rooms/hostels'));
  const [form, setForm] = useState({ preferredHostel: '', note: '' });
  const [msg, setMsg] = useState({ type: 'error', text: '' });
  const [busy, setBusy] = useState(false);

  const list = alloc.data?.allocations || [];
  const current = list.find((a) => a.status === 'allotted');
  const pending = list.find((a) => a.status === 'requested');

  const run = async (fn, ok) => {
    setBusy(true);
    setMsg({ type: 'error', text: '' });
    try {
      await fn();
      setMsg({ type: 'success', text: ok });
      await alloc.reload();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const request = (e) => {
    e.preventDefault();
    run(() => api('/allocations/request', { method: 'POST', body: form }), 'Room request submitted.').then(() =>
      setForm({ preferredHostel: '', note: '' })
    );
  };
  const cancel = (id) => run(() => api(`/allocations/${id}/cancel`, { method: 'PUT' }), 'Request cancelled.');
  const vacate = (id) => {
    if (window.confirm('Are you sure you want to vacate your room?')) run(() => api(`/allocations/${id}/vacate`, { method: 'PUT', body: {} }), 'Room vacated.');
  };

  return (
    <>
      <div className="page-head">
        <h1>My Room</h1>
      </div>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>
        {msg.text || alloc.error}
      </Alert>

      {current && (
        <Card title="Current room" className="highlight">
          <p className="big">{roomLabel(current.room)}</p>
          <p className="muted">
            Floor {current.room?.floor} · capacity {current.room?.capacity} · allotted {fmtDate(current.allottedAt)} by {current.allottedBy?.name || 'warden'}
          </p>
          <button className="btn btn-danger" disabled={busy} onClick={() => vacate(current._id)}>
            Vacate room
          </button>
        </Card>
      )}

      {pending && (
        <Card title="Pending request">
          <p>
            Submitted on {fmtDate(pending.createdAt)}
            {pending.preferredHostel && <> · preferred: <strong>{pending.preferredHostel}</strong></>}
          </p>
          {pending.note && <p className="muted">“{pending.note}”</p>}
          <button className="btn btn-ghost" disabled={busy} onClick={() => cancel(pending._id)}>
            Cancel request
          </button>
        </Card>
      )}

      {!current && !pending && (
        <Card title="Request a room">
          <form onSubmit={request} className="form">
            <label>
              Preferred hostel (optional)
              <select value={form.preferredHostel} onChange={(e) => setForm({ ...form, preferredHostel: e.target.value })}>
                <option value="">No preference</option>
                {(hostels.data?.hostels || []).map((h) => (
                  <option key={h}>{h}</option>
                ))}
              </select>
            </label>
            <label>
              Note for the warden (optional)
              <textarea rows={3} maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </label>
            <button className="btn btn-primary" disabled={busy}>
              Submit request
            </button>
          </form>
        </Card>
      )}

      <Card title="History">
        {list.length === 0 ? (
          <Empty>No requests yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Requested</th>
                  <th>Room</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a._id}>
                    <td>{fmtDate(a.createdAt)}</td>
                    <td>{roomLabel(a.room)}</td>
                    <td>
                      <Badge value={a.status} />
                    </td>
                    <td>{a.remarks || '-'}</td>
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
