import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { registerTokenRefresher, setAccessToken } from '../../shared/api/http';
import { authApi } from './api';
import { AuthUser, LoginPayload, RegisterPayload } from './types';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<string | null>;
  setUser: (user: AuthUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Shared promise prevents React StrictMode double-mount in dev from triggering token-reuse revocation.
let bootstrapPromise: Promise<AuthUser | null> | null = null;

async function bootstrapSession(): Promise<AuthUser | null> {
  try {
    const session = await authApi.refresh();
    setAccessToken(session.access_token);
    return session.user;
  } catch {
    setAccessToken(null);
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async (): Promise<string | null> => {
    try {
      const session = await authApi.refresh();
      setAccessToken(session.access_token);
      setUser(session.user);
      return session.access_token;
    } catch {
      setAccessToken(null);
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    registerTokenRefresher(refreshSession);
    return () => registerTokenRefresher(null);
  }, [refreshSession]);

  useEffect(() => {
    let active = true;
    if (!bootstrapPromise) {
      bootstrapPromise = bootstrapSession();
    }
    bootstrapPromise.then((restoredUser) => {
      if (active) {
        setUser(restoredUser);
        setIsLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const session = await authApi.login(payload);
    setAccessToken(session.access_token);
    setUser(session.user);
    return session.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthUser> => {
    const session = await authApi.register(payload);
    setAccessToken(session.access_token);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
      bootstrapPromise = null;
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isAdmin: user?.role === 'admin',
      isLoading,
      login,
      register,
      logout,
      refreshSession,
      setUser,
    }),
    [user, isLoading, login, register, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
