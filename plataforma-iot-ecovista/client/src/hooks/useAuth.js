import { useState, useEffect, useCallback } from 'react';
import apiClient from '../services/apiClient';

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
    }
  }, []);

  const refreshUser = useCallback(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    apiClient
      .get('/api/user/me')
      .then((res) => {
        const { user: meUser, role, modules } = res.data;
        const next = { ...meUser, role, modules };
        setUser(next);
        localStorage.setItem('user', JSON.stringify(next));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    refreshUser();
  }, [isAuthenticated, refreshUser]);

  const handleLogin = useCallback((userData) => {
    setUser(userData);
    setIsAuthenticated(true);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    try {
      sessionStorage.removeItem('ecovista_sidebar_open_session');
    } catch {
      /* ignore */
    }
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  return { isAuthenticated, user, handleLogin, handleLogout, refreshUser };
}
