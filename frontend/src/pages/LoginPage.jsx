import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../utils/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (token) {
    const redirectPath =
      role === 'admin' ? '/admin' : role === 'agent' ? '/agent' : '/my-parcels';
    return <Navigate to={redirectPath} replace />;
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    try {
      if (mode === 'register') {
        const res = await fetch(`${API_URL}/api/v1/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, phone }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || 'Registration failed. Please check your details.');
          return;
        }
        setMode('login');
        setPassword('');
        setNotice('Customer account created. Sign in with your registered credentials.');
        return;
      }

      const res = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'Invalid email or password.');
        return;
      }

      login(data.customer, data.token);
      const nextRoute =
        data.customer.role === 'admin'
          ? '/admin'
          : data.customer.role === 'agent'
            ? '/agent'
            : '/my-parcels';
      navigate(nextRoute, { replace: true });
    } catch {
      setError('Network error while contacting SwiftParcel server.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <span className="eyebrow">SwiftParcel Dispatch Network</span>
        <h1>Fast, transparent parcel booking and hub tracking.</h1>
        <p className="lead-text">
          Book standard or express shipments across operational dispatch hubs, compute fares
          instantly, and track delivery milestones in real time.
        </p>

        <div className="info-grid">
          <div className="info-tile glass-card">
            <span className="info-label">Standard Tariff</span>
            <strong className="mono">₹50 + ₹20/kg</strong>
            <span className="info-sub">0.1 kg – 30 kg per shipment</span>
          </div>
          <div className="info-tile glass-card">
            <span className="info-label">Express Priority</span>
            <strong className="mono">1.5× Standard</strong>
            <span className="info-sub">Rounded to nearest rupee</span>
          </div>
        </div>
      </div>

      <div className="auth-card glass-card">
        <div className="tab-row" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Register
          </button>
        </div>

        <h2 className="card-title">
          {mode === 'login' ? 'Sign in to your account' : 'Create customer account'}
        </h2>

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

        <form onSubmit={handleSubmit} className="stack-form">
          {mode === 'register' && (
            <div className="field">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priyansh Kakkad"
                required
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@swiftparcel.in"
              required
            />
          </div>

          {mode === 'register' && (
            <div className="field">
              <label htmlFor="auth-phone">Phone Number</label>
              <input
                id="auth-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting
              ? mode === 'login'
                ? 'Signing in…'
                : 'Creating account…'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Customer Account'}
          </button>
        </form>
      </div>
    </section>
  );
}
