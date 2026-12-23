import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('dsa_journey_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('dsa_journey_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('dsa_journey_token')));

  useEffect(() => {
    const theme = user?.themePreference || localStorage.getItem('dsa_journey_theme') || 'dark';
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }, [user?.themePreference]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((u) => {
        setUser(u);
        localStorage.setItem('dsa_journey_user', JSON.stringify(u));
      })
      .catch(() => {
        localStorage.removeItem('dsa_journey_token');
        localStorage.removeItem('dsa_journey_user');
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const loginSuccess = (authData) => {
    localStorage.setItem('dsa_journey_token', authData.token);
    localStorage.setItem('dsa_journey_user', JSON.stringify(authData.user));
    setToken(authData.token);
    setUser(authData.user);
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('dsa_journey_user', JSON.stringify(updatedUser));
    if (updatedUser?.themePreference) {
      localStorage.setItem('dsa_journey_theme', updatedUser.themePreference);
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem('dsa_journey_token');
    localStorage.removeItem('dsa_journey_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, loginSuccess, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
