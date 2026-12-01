import { useState } from 'react';
import { api, qs } from '../api';
import { Alert, Badge, Card, Empty, fmtDate, roomLabel, useFetch } from '../components/UI';

const TABS = ['requested', 'allotted', 'rejected', 'vacated', 'all'];

export default function Allocations() {
  const [tab, setTab] = useState('requested');
  const list = useFetch(() => api(`/allocations${qs({ status: tab === 'all' ? '' : tab })}`), [tab]);
  const vacant = useFetch(() => api('/rooms/vacant'));
  const [pick, setPick] = useState({});
  const [msg, setMsg] = useState({ type: 'error', text: '' });
  const [busy, setBusy] = useState('');

  const run = async (id, fn, ok) => {
    setBusy(id);
    setMsg({ type: 'error', text: '' });
    try {
      await fn();
      setMsg({ type: 'success', text: ok });
      await Promise.all([list.reload(), vacant.reload()]);
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy('');
    }
  };

  const allot = (a) => {
    const roomId = pick[a._id];
    if (!roomId) return setMsg({ type: 'error', text: 'Choose a room first.' });
    run(a._id, () => api(`/allocations/${a._id}/allot`, { method: 'PUT', body: { roomId } }), `Room allotted to ${a.student?.name}.`);
  };
  const reject = (a) => {
    const remarks = window.prompt('Reason for rejection (optional):', '');
    if (remarks === null) return;
    run(a._id, () => api(`/allocations/${a._id}/reject`, { method: 'PUT', body: { remarks } }), 'Request rejected.');
  };
  const vacate = (a) => {
    if (window.confirm(`Vacate ${a.student?.name} from ${roomLabel(a.room)}?`))
      run(a._id, () => api(`/allocations/${a._id}/vacate`, { method: 'PUT', body: {} }), 'Room vacated.');
  };

  // rooms that match the student's preferred hostel come first
  const roomsFor = (a) => {
    const all = vacant.data?.rooms || [];
    const pref = all.filter((r) => r.hostel === a.preferredHostel);
    return [...pref, ...all.filter((r) => r.hostel !== a.preferredHostel)];
  };

  const rows = list.data?.allocations || [];

  return (
    <>
      <div className="page-head">
        <h1>Room Requests &amp; Allotments</h1>
      </div>
      <Alert type={msg.type} onClose={() => setMsg({ ...msg, text: '' })}>
        {msg.text || list.error}
      </Alert>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      <Card>
        {list.loading ? (
          <p className="muted">Loading…</p>
        ) : rows.length === 0 ? (
          <Empty>Nothing here.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Requested</th>
                  <th>Preference / note</th>
                  <th>Room</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a._id}>
                    <td>
                      <strong>{a.student?.name}</strong>
                      <br />
                      <small className="muted">{a.student?.rollNo || a.student?.email}</small>
                    </td>
                    <td>{fmtDate(a.createdAt)}</td>
                    <td>
                      {a.preferredHostel || '-'}
                      {a.note && (
                        <>
                          <br />
                          <small className="muted">“{a.note}”</small>
                        </>
                      )}
                    </td>
                    <td>{roomLabel(a.room)}</td>
                    <td>
                      <Badge value={a.status} />
                    </td>
                    <td className="actions">
                      {a.status === 'requested' && (
                        <>
                          <select value={pick[a._id] || ''} onChange={(e) => setPick({ ...pick, [a._id]: e.target.value })}>
                            <option value="">Select room…</option>
                            {roomsFor(a).map((r) => (
                              <option key={r._id} value={r._id}>
                                {r.hostel} · {r.block}-{r.roomNumber} ({r.vacancies} free)
                              </option>
                            ))}
                          </select>
                          <button className="btn btn-primary btn-sm" disabled={busy === a._id} onClick={() => allot(a)}>
                            Allot
                          </button>
                          <button className="btn btn-ghost btn-sm" disabled={busy === a._id} onClick={() => reject(a)}>
                            Reject
                          </button>
                        </>
                      )}
                      {a.status === 'allotted' && (
                        <button className="btn btn-danger btn-sm" disabled={busy === a._id} onClick={() => vacate(a)}>
                          Vacate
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
