import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../utils/api';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadParcels() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!res.ok) {
          throw new Error('Failed to fetch parcels');
        }

        const data = await res.json();
        if (active) {
          setParcels(data.parcels || []);
        }
      } catch {
        if (active) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function handleCancel(trackingId) {
    setActionError('');

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${trackingId}/cancel`, {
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
        setActionError(data.message || 'Could not cancel parcel booking.');
        return;
      }

      setParcels((prev) =>
        prev.map((parcel) =>
          parcel.trackingId === trackingId
            ? { ...parcel, status: data.parcel.status }
            : parcel
        )
      );
    } catch {
      setActionError('Network error while cancelling parcel.');
    }
  }

  const visibleParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">Customer Shipments</span>
          <h1>My Parcels</h1>
        </div>

        <div className="header-controls">
          <div className="filter-control">
            <label htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <Link to="/book" className="btn btn-primary btn-sm">
            + Book Parcel
          </Link>
        </div>
      </div>

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      {loading && (
        <div className="glass-card state-box" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading your parcels…</p>
        </div>
      )}

      {!loading && error && (
        <div className="glass-card state-box alert-error" role="alert">
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && visibleParcels.length === 0 && (
        <div className="glass-card state-box">
          <p>
            {parcels.length === 0
              ? 'You have not booked any parcels yet.'
              : `No parcels match the '${statusFilter}' status filter.`}
          </p>
          {parcels.length === 0 && (
            <Link to="/book" className="btn btn-primary btn-sm">
              Book Your First Parcel
            </Link>
          )}
        </div>
      )}

      {!loading && !error && visibleParcels.length > 0 && (
        <div className="parcel-grid">
          {visibleParcels.map((parcel) => (
            <ParcelCard
              key={parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
