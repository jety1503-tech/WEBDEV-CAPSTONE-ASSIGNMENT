import { useState } from 'react';
import { api, qs } from '../api';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, Card, Empty, fmtDate, roomLabel, useFetch } from '../components/UI';

const STATUSES = ['open', 'in-progress', 'resolved', 'closed'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const CATEGORIES = ['electrical', 'plumbing', 'furniture', 'cleaning', 'internet', 'other'];

export default function Complaints() {
  const { user } = useAuth();
  const [f, setF] = useState({ status: '', priority: '', category: '' });
  const list = useFetch(() => api(`/complaints${qs({ ...f, limit: 100 })}`), [f]);
  const stats = useFetch(() => api('/stats/complaints'));
  const [msg, setMsg] = useState({ type: 'error', text: '' });

  const rows = list.data?.complaints || [];

  const update = async (c, status) => {
    let resolutionNote;
    if (status === 'resolved') {
      resolutionNote = window.prompt('Resolution note (shown to the student):', c.resolutionNote || '');
      if (resolutionNote === null) return;
    }
    try {
      await api(`/complaints/${c._id}/status`, { method: 'PUT', body: { status, resolutionNote } });
      setMsg({ type: 'success', text: `Marked "${c.title}" as ${status}.` });
      list.reload();
      stats.reload();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  const remove = async (c) => {
    if (!window.confirm('Delete this complaint permanently?')) return;
    try {
      await api(`/complaints/${c._id}`, { method: 'DELETE' });
      list.reload();
      stats.reload();
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  const st = stats.data;
  const count = (arr, key, val) => arr?.find((x) => x[key] === val)?.count || 0;

  return (
    <>
      <div className="page-head">
        <h1>Complaints</h1>
      </div>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>
        {msg.text || list.error}
      </Alert>

      {st && (
        <div className="grid-4">
          {STATUSES.map((s) => (
            <div key={s} className="stat">
              <div className="stat-value">{count(st.byStatus, 'status', s)}</div>
              <div className="stat-label">{s}</div>
            </div>
          ))}
          <div className="stat wide">
            <div className="stat-value">{st.resolution.avgResolutionHours}h</div>
            <div className="stat-label">avg. resolution time ({st.resolution.resolvedCount} resolved)</div>
          </div>
          {st.byCategory.slice(0, 3).map((c) => (
            <div key={c.category} className="stat">
              <div className="stat-value">{c.count}</div>
              <div className="stat-label">{c.category}</div>
            </div>
          ))}
        </div>
      )}

      <div className="filters">
        <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>
          <option value="">All priorities</option>
          {PRIORITIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
          <option value="">All categories</option>
          {CATEGORIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <Card title={`Tickets (${list.data?.total ?? 0})`}>
        {rows.length === 0 ? (
          <Empty>No complaints match.</Empty>
        ) : (
          <div className="tickets">
            {rows.map((c) => (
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
                  {c.category} · {c.student?.name} ({c.student?.rollNo || c.student?.email}) · {roomLabel(c.room)} · {fmtDate(c.createdAt)}
                  {c.assignedTo && <> · handled by {c.assignedTo.name}</>}
                </small>
                {c.resolutionNote && <p className="note">Note: {c.resolutionNote}</p>}
                <div className="actions">
                  {STATUSES.filter((s) => s !== c.status).map((s) => (
                    <button key={s} className="btn btn-ghost btn-sm" onClick={() => update(c, s)}>
                      → {s}
                    </button>
                  ))}
                  {user.role === 'admin' && (
                    <button className="btn btn-danger btn-sm" onClick={() => remove(c)}>
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
