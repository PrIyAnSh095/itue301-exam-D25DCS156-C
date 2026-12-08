import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../utils/api';

const EMPTY_STATS = {
  total: 0,
  byStatus: {
    booked: 0,
    'in-transit': 0,
    'out-for-delivery': 0,
    delivered: 0,
    cancelled: 0,
  },
};

export default function AdminPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(EMPTY_STATS);
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [togglingHubId, setTogglingHubId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadAdminDashboard() {
      setLoading(true);
      setError('');

      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [statsRes, parcelsRes, hubsRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/admin/stats`, { headers }),
          fetch(`${API_URL}/api/v1/admin/parcels`, { headers }),
          fetch(`${API_URL}/api/v1/admin/hubs`, { headers }),
        ]);

        if ([statsRes.status, parcelsRes.status, hubsRes.status].includes(401)) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        const [statsData, parcelsData, hubsData] = await Promise.all([
          statsRes.json(),
          parcelsRes.json(),
          hubsRes.json(),
        ]);

        if (!statsRes.ok || !parcelsRes.ok || !hubsRes.ok) {
          throw new Error(
            statsData.message ||
              parcelsData.message ||
              hubsData.message ||
              'Unable to load admin dashboard.'
          );
        }

        if (active) {
          setStats(statsData.stats || EMPTY_STATS);
          setParcels(parcelsData.parcels || []);
          setHubs(hubsData.hubs || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load admin dashboard. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAdminDashboard();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function handleToggleHub(hubId) {
    setError('');
    setNotice('');
    setTogglingHubId(hubId);

    try {
      const res = await fetch(`${API_URL}/api/v1/admin/hubs/${hubId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to update hub operational status.');
        return;
      }

      setHubs((prev) => prev.map((hub) => (hub._id === hubId ? data.hub : hub)));
      setNotice(data.message);
    } catch {
      setError('Network error while updating hub status.');
    } finally {
      setTogglingHubId(null);
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">System Administration · Admin Role</span>
          <h1>Admin Operations &amp; Analytics Panel</h1>
        </div>
      </div>

      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="glass-card state-box" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading admin dashboard…</p>
        </div>
      ) : (
        <>
          <div className="stats-grid" aria-label="Parcel summary metrics">
            <div className="glass-card stat-card">
              <span className="stat-label">Total Parcels</span>
              <strong className="stat-value mono">{stats.total}</strong>
            </div>
            <div className="glass-card stat-card">
              <span className="stat-label">Booked</span>
              <strong className="stat-value mono stat-blue">
                {stats.byStatus?.booked ?? 0}
              </strong>
            </div>
            <div className="glass-card stat-card">
              <span className="stat-label">In-Transit</span>
              <strong className="stat-value mono stat-orange">
                {stats.byStatus?.['in-transit'] ?? 0}
              </strong>
            </div>
            <div className="glass-card stat-card">
              <span className="stat-label">Delivered</span>
              <strong className="stat-value mono stat-green">
                {stats.byStatus?.delivered ?? 0}
              </strong>
            </div>
            <div className="glass-card stat-card">
              <span className="stat-label">Cancelled</span>
              <strong className="stat-value mono stat-grey">
                {stats.byStatus?.cancelled ?? 0}
              </strong>
            </div>
          </div>

          <div className="admin-grid">
            <div className="glass-card panel-section">
              <div className="section-head">
                <h2>All Parcels</h2>
                <span className="mono count-pill">{parcels.length} records</span>
              </div>

              {parcels.length === 0 ? (
                <div className="empty-state-inline">
                  <p className="empty-muted">No parcels found in the system yet.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Tracking ID</th>
                        <th>Customer</th>
                        <th>Origin Hub</th>
                        <th>Destination</th>
                        <th>Weight</th>
                        <th>Service</th>
                        <th>Charge</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parcels.map((parcel) => (
                        <tr key={parcel.trackingId}>
                          <td className="mono">{parcel.trackingId}</td>
                          <td>
                            <div className="cell-primary">
                              {parcel.customerId?.name || 'Unknown'}
                            </div>
                            <div className="cell-sub">
                              {parcel.customerId?.email || '—'}
                            </div>
                          </td>
                          <td>
                            <div className="cell-primary">
                              {parcel.originHubId?.name || 'Unknown'}
                            </div>
                            <div className="cell-sub">
                              {parcel.originHubId?.city || '—'}
                            </div>
                          </td>
                          <td>{parcel.destinationCity}</td>
                          <td className="mono">{parcel.weightKg} kg</td>
                          <td className="capitalize">{parcel.serviceType}</td>
                          <td className="mono">₹{parcel.charge}</td>
                          <td>
                            <span className={`badge status-${parcel.status}`}>
                              {parcel.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="glass-card panel-section">
              <div className="section-head">
                <h2>Hub Management</h2>
                <span className="mono count-pill">{hubs.length} hubs</span>
              </div>

              {hubs.length === 0 ? (
                <div className="empty-state-inline">
                  <p className="empty-muted">No dispatch hubs configured.</p>
                </div>
              ) : (
                <div className="hub-list">
                  {hubs.map((hub) => (
                    <div key={hub._id} className="hub-row">
                      <div>
                        <strong>{hub.name}</strong>
                        <div className="hub-meta">
                          {hub.city} · <span className="mono">{hub.pincode}</span>
                        </div>
                        <div className="hub-status-wrap">
                          <span
                            className={`badge ${
                              hub.isOperational ? 'status-delivered' : 'status-cancelled'
                            }`}
                          >
                            {hub.isOperational ? 'Operational' : 'Non-Operational'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`btn btn-xs ${
                          hub.isOperational ? 'btn-outline' : 'btn-primary'
                        }`}
                        disabled={togglingHubId === hub._id}
                        onClick={() => handleToggleHub(hub._id)}
                      >
                        {togglingHubId === hub._id
                          ? 'Updating…'
                          : hub.isOperational
                            ? 'Set Offline'
                            : 'Set Operational'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
