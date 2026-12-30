import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }, []);

  const updateUser = useCallback((nextUser, nextToken) => {
    if (nextUser) {
      setUser(nextUser);
      localStorage.setItem('user', JSON.stringify(nextUser));
    }
    if (nextToken) {
      setToken(nextToken);
      localStorage.setItem('token', nextToken);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrateAuth() {
      try {
        const savedToken = localStorage.getItem('token');
        const savedUser = localStorage.getItem('user');

        if (!savedToken || !savedUser) {
          if (active) setLoading(false);
          return;
        }

        const parsedUser = JSON.parse(savedUser);
        if (active) {
          setToken(savedToken);
          setUser(parsedUser);
        }

        try {
          const response = await authApi.getProfile();
          const freshUser = response.data?.user;
          const freshToken = response.data?.token;
          if (active && freshUser) {
            setUser(freshUser);
            localStorage.setItem('user', JSON.stringify(freshUser));
            if (freshToken) {
              setToken(freshToken);
              localStorage.setItem('token', freshToken);
            }
          }
        } catch (err) {
          const status = err?.response?.status;
          if (active && (status === 401 || status === 403)) {
            logout();
          }
        }
      } catch (error) {
        console.error('Failed to restore auth state:', error);
        logout();
      } finally {
        if (active) setLoading(false);
      }
    }

    hydrateAuth();
    return () => {
      active = false;
    };
  }, [logout]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('wornora:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('wornora:unauthorized', handleUnauthorized);
  }, [logout]);

  const requestOtp = async (email, name) => {
    const trimmedEmail = (email || '').trim().toLowerCase();
    const trimmedName = (name || '').trim();
    const payload = trimmedName
      ? { email: trimmedEmail, name: trimmedName }
      : { email: trimmedEmail };
    const response = await authApi.requestOtp(payload);
    return response.data;
  };

  const verifyOtp = async (email, code) => {
    const response = await authApi.verifyOtp({
      email: (email || '').trim().toLowerCase(),
      code: (code || '').trim(),
    });
    return applySession(response.data);
  };

  const signInWithGoogle = async (credential) => applySession((await authApi.signInWithGoogle(credential)).data);
  const startSignup = async (details) => (await authApi.startSignup(details)).data;
  const resendSignup = async (challengeId) => (await authApi.resendSignup(challengeId)).data;
  const verifySignup = async (data) => applySession((await authApi.verifySignup(data)).data);
  const signInWithPassword = async (data) => applySession((await authApi.signInWithPassword(data)).data);

  const applySession = (data) => {
    const { user: userData, token: authToken } = data;
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    return data;
  };

  const isAdmin = user?.role === 'ADMIN';

  return (
    <AuthContext.Provider value={{
      user, token, loading, isAdmin, logout, updateUser,
      requestOtp, verifyOtp, signInWithGoogle, startSignup, resendSignup, verifySignup, signInWithPassword,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
