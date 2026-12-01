import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Alert, Badge, Card, Empty, fmtDate, roomLabel, useFetch } from '../components/UI';

const CATEGORIES = ['electrical', 'plumbing', 'furniture', 'cleaning', 'internet', 'other'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const blank = { title: '', description: '', category: 'electrical', priority: 'medium' };

export default function MyComplaints() {
  const comp = useFetch(() => api('/complaints'));
  const alloc = useFetch(() => api('/allocations/my'));
  const [form, setForm] = useState(blank);
  const [msg, setMsg] = useState({ type: 'error', text: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const hasRoom = (alloc.data?.allocations || []).some((a) => a.status === 'allotted');
  const complaints = comp.data?.complaints || [];

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ type: 'error', text: '' });
    try {
      await api('/complaints', { method: 'POST', body: form });
      setForm(blank);
      setMsg({ type: 'success', text: 'Complaint submitted. You can track its status below.' });
      comp.reload();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async (id) => {
    if (!window.confirm('Withdraw this complaint?')) return;
    try {
      await api(`/complaints/${id}`, { method: 'DELETE' });
      comp.reload();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>My Complaints</h1>
      </div>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>
        {msg.text || comp.error}
      </Alert>

      <Card title="Raise a complaint">
        {!alloc.loading && !hasRoom ? (
          <Empty>
            You need an allotted room before raising a complaint. <Link to="/my-room">Request a room</Link>.
          </Empty>
        ) : (
          <form onSubmit={submit} className="form">
            <label>
              Title
              <input required maxLength={100} value={form.title} onChange={set('title')} placeholder="e.g. Ceiling fan not working" />
            </label>
            <label>
              Description
              <textarea required rows={3} maxLength={1000} value={form.description} onChange={set('description')} />
            </label>
            <div className="row">
              <label>
                Category
                <select value={form.category} onChange={set('category')}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Priority
                <select value={form.priority} onChange={set('priority')}>
                  {PRIORITIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Submitting…' : 'Submit complaint'}
            </button>
          </form>
        )}
      </Card>

      <Card title={`Your tickets (${complaints.length})`}>
        {complaints.length === 0 ? (
          <Empty>No complaints raised yet.</Empty>
        ) : (
          <div className="tickets">
            {complaints.map((c) => (
              <article key={c._id} className="ticket">
                <div className="ticket-top">
                  <strong>{c.title}</strong>
                  <span className="ticket-badges">
                    <Badge value={c.priority} />
                    <Badge value={c.status} />
                  </span>
                </div>
                <p>{c.description}</p>
                <small className="muted">
                  {c.category} · {roomLabel(c.room)} · raised {fmtDate(c.createdAt)}
                  {c.assignedTo && <> · handled by {c.assignedTo.name}</>}
                </small>
                {c.resolutionNote && <p className="note">Warden: {c.resolutionNote}</p>}
                {c.status === 'open' && (
                  <button className="btn btn-ghost btn-sm" onClick={() => withdraw(c._id)}>
                    Withdraw
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
