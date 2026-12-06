import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadJSON, saveJSON } from '../utils/storage';
import { apiRequest, getToken, setToken } from '../utils/api';

const AuthContext = createContext(null);
const USER_KEY = 'shoekart_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (getToken() ? loadJSON(USER_KEY, null) : null));

  useEffect(() => {
    if (user) saveJSON(USER_KEY, user);
    else localStorage.removeItem(USER_KEY);
  }, [user]);

  useEffect(() => {
    if (!getToken()) {
      setUser(null);
      return;
    }
    apiRequest('/api/auth/me')
      .then((data) => {
        if (data.user) setUser(data.user);
      })
      .catch((err) => {
        if (err.status === 401) {
          setToken(null);
          setUser(null);
        }
      });
  }, []);

  const register = useCallback(async ({ name, email, password, phone }) => {
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: { name, email, password, phone },
      });
      setToken(data.token);
      setUser(data.user);
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, message: err.message, status: err.status };
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setToken(data.token);
      setUser(data.user);
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, message: err.message, status: err.status };
    }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (updates) => {
    try {
      const data = await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: updates,
      });
      setUser(data.user);
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err.message };
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      register,
      login,
      logout,
      updateProfile,
    }),
    [user, register, login, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
