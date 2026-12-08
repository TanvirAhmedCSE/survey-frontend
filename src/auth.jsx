import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api';
import { invalidateOverview } from './utils/overview';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api
      .get('/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const h = () => {
      invalidateOverview();
      setUser(null);
    };
    window.addEventListener('auth:logout', h);
    return () => window.removeEventListener('auth:logout', h);
  }, []);

  const login = (token, u) => {
    invalidateOverview();
    setToken(token);
    setUser(u);
  };
  const logout = () => {
    invalidateOverview();
    setToken(null);
    setUser(null);
  };
  const updateUser = (patch) => setUser((u) => ({ ...u, ...patch }));

  return (
    <AuthCtx.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthCtx.Provider>
  );
}