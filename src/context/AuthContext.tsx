import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginWithFacebook: (code?: string, facebookId?: string, facebookName?: string, email?: string) => Promise<User>;
  verifyAlternative: (facebookName: string, facebookProfileUrl?: string, pageFollowConfirmed?: boolean) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const loginWithFacebook = async (code?: string, facebookId?: string, facebookName?: string, email?: string): Promise<User> => {
    const res = await fetch('/api/auth/facebook/callback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, facebookId, facebookName, email }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Facebook login failed.');
    }

    setUser(data.user);
    return data.user;
  };

  const verifyAlternative = async (
    facebookName: string,
    facebookProfileUrl?: string,
    pageFollowConfirmed: boolean = true
  ): Promise<User> => {
    const res = await fetch('/api/auth/verify-alternative', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ facebookName, facebookProfileUrl, pageFollowConfirmed }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Verification failed.');
    }

    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginWithFacebook, verifyAlternative, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
