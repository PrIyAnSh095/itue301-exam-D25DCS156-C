import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../utils/api';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1.0');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchHubs() {
      try {
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load hubs.');
        }
        if (active) {
          const hubList = data.hubs || [];
          setHubs(hubList);
          const firstOperational = hubList.find((hub) => hub.isOperational);
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch {
        if (active) {
          setError('Unable to load dispatch hubs. Please refresh and try again.');
        }
      } finally {
        if (active) {
          setHubsLoading(false);
        }
      }
    }

    fetchHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived value computed on render — intentionally not stored in React state
  const numericWeight = Number(weightKg);
  const isValidWeight =
    weightKg !== '' && !Number.isNaN(numericWeight) && numericWeight >= 0.1 && numericWeight <= 30;
  const baseFare = isValidWeight ? 50 + 20 * numericWeight : null;
  const estimatedCharge =
    baseFare !== null
      ? Math.round(serviceType === 'express' ? baseFare * 1.5 : baseFare)
      : null;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not book parcel.');
        return;
      }

      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('1.0');
      setServiceType('standard');
    } catch {
      setError('Network error while submitting parcel booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">New Shipment</span>
          <h1>Book a Parcel</h1>
        </div>
        <Link to="/my-parcels" className="btn btn-outline btn-sm">
          View My Parcels
        </Link>
      </div>

      <div className="book-grid">
        <form onSubmit={handleSubmit} className="glass-card form-panel stack-form">
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {bookedParcel && (
            <div className="alert alert-success booking-confirmation" role="status">
              <div>
                <strong>Parcel Booked Successfully</strong>
                <p>
                  Tracking ID:{' '}
                  <span className="mono tracking-highlight">{bookedParcel.trackingId}</span>
                </p>
                <p className="confirm-meta">
                  Confirmed Charge: <strong className="mono">₹{bookedParcel.charge}</strong> ·
                  Status: <span className="mono">{bookedParcel.status}</span>
                </p>
              </div>
              <Link to="/my-parcels" className="btn btn-outline btn-sm">
                Track in My Parcels
              </Link>
            </div>
          )}

          <div className="field">
            <label htmlFor="origin-hub">Origin Dispatch Hub</label>
            <select
              id="origin-hub"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading}
              required
            >
              <option value="" disabled>
                {hubsLoading ? 'Loading hubs…' : 'Select an operational hub'}
              </option>
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                  {hub.name} — {hub.city} ({hub.pincode})
                  {hub.isOperational ? '' : ' [Unavailable]'}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="destination-city">Destination City</label>
            <input
              id="destination-city"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Bengaluru"
              required
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="weight-kg">Parcel Weight (kg)</label>
              <input
                id="weight-kg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
              <span className="field-hint">Allowed range: 0.1 kg to 30 kg</span>
            </div>

            <div className="field">
              <label htmlFor="service-type">Service Type</label>
              <select
                id="service-type"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard</option>
                <option value="express">Express (1.5× priority)</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting || hubsLoading}>
            {submitting ? 'Booking Parcel…' : 'Confirm & Book Parcel'}
          </button>
        </form>

        <aside className="glass-card summary-panel" aria-label="Live Fare Estimate">
          <span className="eyebrow">Live Tariff Preview</span>
          <h2>Estimated Charge</h2>
          <div className="fare-display mono">
            {estimatedCharge !== null ? `₹${estimatedCharge}` : '—'}
          </div>
          <p className="summary-note">
            Final charge is verified server-side on booking using the SwiftParcel tariff rule.
          </p>

          <dl className="fare-breakdown">
            <div>
              <dt>Base Handling</dt>
              <dd className="mono">₹50</dd>
            </div>
            <div>
              <dt>Weight Rate</dt>
              <dd className="mono">
                {isValidWeight ? `₹20 × ${numericWeight} kg = ₹${(20 * numericWeight).toFixed(0)}` : '—'}
              </dd>
            </div>
            <div>
              <dt>Service Multiplier</dt>
              <dd className="mono">{serviceType === 'express' ? '1.5× (Express)' : '1.0× (Standard)'}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>
  );
}
