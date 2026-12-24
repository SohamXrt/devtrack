import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('devtrack_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api.get('/auth/me')
      .then(({ data }) => setUser(data.data.user))
      .catch(() => {
        localStorage.removeItem('devtrack_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    async signIn(credentials) {
      const { data } = await api.post('/auth/login', credentials);
      localStorage.setItem('devtrack_token', data.data.token);
      setUser(data.data.user);
      return data.data.user;
    },
    async signUp(details) {
      const { data } = await api.post('/auth/register', details);
      localStorage.setItem('devtrack_token', data.data.token);
      setUser(data.data.user);
      return data.data.user;
    },
    signOut() {
      localStorage.removeItem('devtrack_token');
      setUser(null);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
