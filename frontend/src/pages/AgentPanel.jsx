import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../utils/api';

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchAgentData() {
      setLoading(true);
      setError('');

      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/api/v1/hubs`),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        const parcelsData = await parcelsRes.json();
        const hubsData = await hubsRes.json();

        if (!parcelsRes.ok) {
          throw new Error(parcelsData.message || 'Unable to load shipments');
        }

        if (active) {
          setParcels(parcelsData.parcels || []);
          setHubs(hubsData.hubs || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load agent dispatch console.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchAgentData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function handleAdvanceStatus(parcel) {
    const targetStatus = NEXT_STATUS[parcel.status];
    if (!targetStatus) return;

    setError('');
    setMessage('');

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcel.trackingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: targetStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Status update failed.');
        return;
      }

      setParcels((prev) =>
        prev.map((item) =>
          item.trackingId === parcel.trackingId
            ? { ...item, status: data.parcel.status }
            : item
        )
      );
      setMessage(`Updated ${parcel.trackingId} to '${data.parcel.status}'.`);
    } catch {
      setError('Network error while updating parcel status.');
    }
  }

  async function handleToggleHub(hubId) {
    setError('');
    setMessage('');

    try {
      const res = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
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
        setError(data.message || 'Hub toggle failed.');
        return;
      }

      setHubs((prev) =>
        prev.map((hub) => (hub._id === hubId ? data.hub : hub))
      );
      setMessage(data.message);
    } catch {
      setError('Network error while updating hub status.');
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">Restricted Operations · Agent Role</span>
          <h1>Agent Dispatch &amp; Delivery Status Panel</h1>
        </div>
      </div>

      <div className="glass-card agent-placeholder-banner">
        <div>
          <h2>Delivery Status Update Queue</h2>
          <p>
            Advance active consignments strictly along the validated pipeline:{' '}
            <span className="mono">
              booked → in-transit → out-for-delivery → delivered
            </span>
            . Backward or skipped transitions are rejected by the API.
          </p>
        </div>
      </div>

      {message && (
        <div className="alert alert-success" role="status">
          {message}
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
          <p>Loading dispatch queue…</p>
        </div>
      ) : (
        <div className="agent-grid">
          <div className="glass-card panel-section">
            <div className="section-head">
              <h3>Active &amp; Recent Parcels</h3>
              <span className="mono count-pill">{parcels.length} total</span>
            </div>

            {parcels.length === 0 ? (
              <p className="empty-muted">
                No parcels currently queued for delivery status updates.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Destination</th>
                      <th>Service</th>
                      <th>Status</th>
                      <th>Next Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((parcel) => {
                      const nextStatus = NEXT_STATUS[parcel.status];
                      return (
                        <tr key={parcel.trackingId}>
                          <td className="mono">{parcel.trackingId}</td>
                          <td>{parcel.destinationCity}</td>
                          <td className="capitalize">{parcel.serviceType}</td>
                          <td>
                            <span className={`badge status-${parcel.status}`}>
                              {parcel.status}
                            </span>
                          </td>
                          <td>
                            {nextStatus ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-xs"
                                onClick={() => handleAdvanceStatus(parcel)}
                              >
                                Move to {nextStatus}
                              </button>
                            ) : (
                              <span className="muted-dash">Terminal state</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="glass-card panel-section">
            <div className="section-head">
              <h3>Dispatch Hub Controls</h3>
              <span className="mono count-pill">{hubs.length} hubs</span>
            </div>

            <div className="hub-list">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-row">
                  <div>
                    <strong>{hub.name}</strong>
                    <div className="hub-meta">
                      {hub.city} · <span className="mono">{hub.pincode}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-xs ${
                      hub.isOperational ? 'btn-outline' : 'btn-primary'
                    }`}
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    {hub.isOperational ? 'Set Offline' : 'Set Operational'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
