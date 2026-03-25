import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../axios';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  const fetchUserData = async () => {
    try {
      const userId = localStorage.getItem('user_id');
      if (!userId) {
        setUser(null);
        return null;
      }

      const userData = {
        id: userId,
        login: localStorage.getItem('user_login') || 'Пользователь',
        email: localStorage.getItem('user_email'),
      };
      setUser(userData);
      return userData;
    } catch (error) {
      console.error('Ошибка при загрузке данных пользователя:', error);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const login = (tokenData) => {
    localStorage.setItem('token', tokenData.access_token);
    localStorage.setItem('user_id', tokenData.user_id);
    if (tokenData.login) {
      localStorage.setItem('user_login', tokenData.login);
    }
    if (tokenData.email) {
      localStorage.setItem('user_email', tokenData.email);
    }
    setToken(tokenData.access_token);
    fetchUserData();
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_id');
    localStorage.removeItem('user_login');
    localStorage.removeItem('user_email');
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!token,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
