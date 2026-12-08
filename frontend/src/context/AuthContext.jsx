import { createContext, useContext, useState } from 'react';

const STORAGE_KEY = 'swiftparcel_auth';

const AuthContext = createContext(null);

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { customer: null, token: null, role: null };
    }
    const parsed = JSON.parse(raw);
    if (parsed && parsed.token && parsed.customer) {
      return {
        customer: parsed.customer,
        token: parsed.token,
        role: parsed.role || parsed.customer.role || null,
      };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return { customer: null, token: null, role: null };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readStoredAuth());

  function login(customer, token) {
    const nextAuth = {
      customer,
      token,
      role: customer?.role || null,
    };
    setAuth(nextAuth);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
  }

  function logout() {
    const cleared = { customer: null, token: null, role: null };
    setAuth(cleared);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <AuthContext.Provider
      value={{
        customer: auth.customer,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
