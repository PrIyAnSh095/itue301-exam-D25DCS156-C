import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  const homePath = token
    ? role === 'admin'
      ? '/admin'
      : role === 'agent'
        ? '/agent'
        : '/my-parcels'
    : '/';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={homePath} className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 64 64" fill="none">
              <path
                d="M32 10L52 21V43L32 54L12 43V21L32 10Z"
                stroke="#FFFFFF"
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              <path
                d="M12 21L32 32L52 21"
                stroke="#FFFFFF"
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              <path
                d="M32 32V54"
                stroke="#FFFFFF"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <path
                d="M22 15.5L42 26.5"
                stroke="#BFDBFE"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="brand-text">
            SwiftParcel
            <span className="brand-sub">Logistics Console</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {!token && (
            <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Sign In
            </NavLink>
          )}

          {token && role === 'customer' && (
            <>
              <NavLink
                to="/my-parcels"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                My Parcels
              </NavLink>
              <NavLink
                to="/book"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Book Parcel
              </NavLink>
            </>
          )}

          {token && role === 'agent' && (
            <NavLink
              to="/agent"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Agent Panel
            </NavLink>
          )}

          {token && role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Admin
            </NavLink>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <div className="user-pill">
              <span className="user-name">{customer?.name || 'User'}</span>
              <span className="role-tag">{role}</span>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
