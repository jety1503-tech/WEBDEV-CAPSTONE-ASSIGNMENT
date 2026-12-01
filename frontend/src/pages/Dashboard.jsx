import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Alert, Badge, Bar, Card, Empty, Stat, fmtDate, roomLabel, useFetch } from '../components/UI';

export default function Dashboard() {
  const { user } = useAuth();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hello, {user.name.split(' ')[0]} 👋</h1>
          <p className="muted">{user.role === 'student' ? 'Here is your hostel summary.' : 'Here is what needs your attention today.'}</p>
        </div>
      </div>
      {user.role === 'student' ? <StudentHome /> : <StaffHome />}
    </>
  );
}

function StudentHome() {
  const alloc = useFetch(() => api('/allocations/my'));
  const comp = useFetch(() => api('/complaints'));

  const list = alloc.data?.allocations || [];
  const current = list.find((a) => a.status === 'allotted');
  const pending = list.find((a) => a.status === 'requested');
  const complaints = comp.data?.complaints || [];
  const openCount = complaints.filter((c) => ['open', 'in-progress'].includes(c.status)).length;

  return (
    <>
      <Alert>{alloc.error || comp.error}</Alert>
      <div className="grid-3">
        <Stat label="Room status" value={current ? 'Allotted' : pending ? 'Pending' : 'No room'} tone={current ? 'good' : pending ? 'warn' : ''} />
        <Stat label="Open complaints" value={openCount} tone={openCount ? 'warn' : 'good'} />
        <Stat label="Total complaints" value={complaints.length} />
      </div>

      <div className="grid-2">
        <Card title="Your room" action={<Link to="/my-room">Manage</Link>}>
          {current ? (
            <>
              <p className="big">{roomLabel(current.room)}</p>
              <p className="muted">
                Floor {current.room?.floor} · allotted on {fmtDate(current.allottedAt)}
              </p>
            </>
          ) : pending ? (
            <p>
              Your request is <Badge value="requested" /> since {fmtDate(pending.createdAt)}. The warden will review it soon.
            </p>
          ) : (
            <Empty>
              You do not have a room yet. <Link to="/my-room">Request one</Link>.
            </Empty>
          )}
        </Card>

        <Card title="Recent complaints" action={<Link to="/my-complaints">View all</Link>}>
          {complaints.length === 0 ? (
            <Empty>No complaints raised.</Empty>
          ) : (
            <ul className="plain-list">
              {complaints.slice(0, 4).map((c) => (
                <li key={c._id}>
                  <span>{c.title}</span>
                  <Badge value={c.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function StaffHome() {
  const { data, error, loading } = useFetch(() => api('/stats/dashboard'));
  if (loading) return <p className="muted">Loading dashboard…</p>;
  if (error) return <Alert>{error}</Alert>;
  const s = data.summary;

  return (
    <>
      <div className="grid-4">
        <Stat label="Occupancy" value={`${s.occupancyPercent}%`} hint={`${s.totalOccupied} / ${s.totalCapacity} beds`} />
        <Stat label="Vacant rooms" value={s.vacantRooms} hint={`${s.freeBeds} free beds`} tone="good" />
        <Stat label="Pending room requests" value={s.pendingRequests} tone={s.pendingRequests ? 'warn' : ''} />
        <Stat label="Open complaints" value={s.openComplaints + s.inProgressComplaints} hint={`${s.urgentPending} high / urgent`} tone={s.urgentPending ? 'bad' : ''} />
      </div>

      <div className="grid-2">
        <Card title="Occupancy by hostel">
          {data.occupancyByHostel.length === 0 ? (
            <Empty>No rooms added yet.</Empty>
          ) : (
            data.occupancyByHostel.map((h) => (
              <div key={h.hostel} className="occ">
                <div className="occ-top">
                  <strong>{h.hostel}</strong>
                  <span>
                    {h.totalOccupied}/{h.totalCapacity} · {h.occupancyPercent}%
                  </span>
                </div>
                <Bar percent={h.occupancyPercent} />
                <small className="muted">
                  {h.totalRooms} rooms · {h.vacantRooms} with vacancy · {h.fullRooms} full
                </small>
              </div>
            ))
          )}
        </Card>

        <Card title="Vacant rooms" action={<Link to="/rooms">All rooms</Link>}>
          {data.vacantRooms.length === 0 ? (
            <Empty>Every room is full.</Empty>
          ) : (
            <ul className="plain-list">
              {data.vacantRooms.map((r) => (
                <li key={r._id}>
                  <span>{roomLabel(r)}</span>
                  <span className="muted">{r.vacancies} free</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Open complaints" action={<Link to="/complaints">Manage</Link>}>
        {data.openComplaints.length === 0 ? (
          <Empty>No open complaints 🎉</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Student</th>
                  <th>Room</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Raised</th>
                </tr>
              </thead>
              <tbody>
                {data.openComplaints.map((c) => (
                  <tr key={c._id}>
                    <td>{c.title}</td>
                    <td>{c.student?.name}</td>
                    <td>{roomLabel(c.room)}</td>
                    <td>
                      <Badge value={c.priority} />
                    </td>
                    <td>
                      <Badge value={c.status} />
                    </td>
                    <td>{fmtDate(c.createdAt)}</td>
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
