import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getAdminToken, setAdminToken } from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .getAdminMe()
      .then((user) => {
        setAdminUser(user);
      })
      .catch(() => {
        setAdminToken(null);
        setAdminUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.adminLogin(email, password);
    setAdminToken(res.access_token);
    setAdminUser(res.user);
    return res;
  };

  const logout = () => {
    setAdminToken(null);
    setAdminUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        adminUser,
        isAuthenticated: !!adminUser,
        login,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
