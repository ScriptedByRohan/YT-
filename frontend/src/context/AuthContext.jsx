import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi } from '../api/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState(null);

  const refreshUser = useCallback(async () => {
    try {
      const u = await authApi.me();
      setUser(u);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshMeta = useCallback(async () => {
    try {
      setMeta(await authApi.meta());
    } catch {
      setMeta(null);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    refreshMeta();
  }, [refreshUser, refreshMeta]);

  const login = useCallback(async () => {
    await authApi.beginLogin();
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, meta, login, logout, refreshUser, refreshMeta }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
