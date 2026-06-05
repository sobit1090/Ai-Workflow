import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize session on mount
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('workflow_token');
      const cachedUser = localStorage.getItem('workflow_user');
      
      if (token && cachedUser) {
        try {
          setUser(JSON.parse(cachedUser));
          
          // Verify token validity with backend
          const response = await api.get('/auth/me');
          if (response.data.success) {
            setUser(response.data.data);
            localStorage.setItem('workflow_user', JSON.stringify(response.data.data));
          }
        } catch (error) {
          console.error('Session validation failed:', error.message);
          // Token expired or server database disconnected
          localStorage.removeItem('workflow_token');
          localStorage.removeItem('workflow_user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  // Login handler
  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password });
      const { data } = response.data;
      
      localStorage.setItem('workflow_token', data.token);
      localStorage.setItem('workflow_user', JSON.stringify({ _id: data._id, username: data.username, role: data.role }));
      
      setUser({ _id: data._id, username: data.username, role: data.role });
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed. Please check credentials.';
      return { success: false, error: message };
    }
  };

  // Register handler
  const register = async (username, password) => {
    try {
      const response = await api.post('/auth/register', { username, password });
      const { data } = response.data;
      
      localStorage.setItem('workflow_token', data.token);
      localStorage.setItem('workflow_user', JSON.stringify({ _id: data._id, username: data.username, role: data.role }));
      
      setUser({ _id: data._id, username: data.username, role: data.role });
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed.';
      return { success: false, error: message };
    }
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('workflow_token');
    localStorage.removeItem('workflow_user');
    setUser(null);
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    isAuthenticated: !!user
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
