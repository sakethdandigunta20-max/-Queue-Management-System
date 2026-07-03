import { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [manager, setManager] = useState(() => {
    const raw = localStorage.getItem('qm_manager');
    return raw ? JSON.parse(raw) : null;
  });

  const login = useCallback(async (username, password) => {
    const data = await api.login(username, password);
    localStorage.setItem('qm_token', data.token);
    localStorage.setItem('qm_manager', JSON.stringify(data.manager));
    setManager(data.manager);
  }, []);

  const register = useCallback(async (username, password) => {
    const data = await api.register(username, password);
    localStorage.setItem('qm_token', data.token);
    localStorage.setItem('qm_manager', JSON.stringify(data.manager));
    setManager(data.manager);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('qm_token');
    localStorage.removeItem('qm_manager');
    setManager(null);
  }, []);

  return (
    <AuthContext.Provider value={{ manager, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
