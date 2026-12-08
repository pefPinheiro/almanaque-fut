import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { AuthUser, SiteConfig, TeamMold } from '../types';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  user: AuthUser | null;
  config: SiteConfig | null;
  molds: TeamMold[];
  loading: boolean;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  updateCoins: (coins: number) => void;
  refreshMe: () => Promise<void>;
  refreshConfig: () => Promise<void>;
  logout: () => Promise<void>;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [molds, setMolds] = useState<TeamMold[]>([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyThemeVars = (cfg: SiteConfig | null) => {
    if (!cfg) return;
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', cfg.primaryColor || '#0E7C3A');
    root.style.setProperty('--brand-secondary', cfg.secondaryColor || '#F9C80E');
    root.style.setProperty('--brand-accent', cfg.accentColor || '#00B4D8');
  };

  const refreshConfig = useCallback(async () => {
    try {
      const data = await api<{ config: SiteConfig; molds: TeamMold[] }>('/api/config');
      setConfig(data.config);
      setMolds(data.molds);
      applyThemeVars(data.config);
    } catch (err) {
      console.error('Failed loading config:', err);
    }
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const data = await api<{ user: AuthUser }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([refreshConfig(), refreshMe()]);
      setLoading(false);
    })();
  }, [refreshConfig, refreshMe]);

  const updateCoins = useCallback((coins: number) => {
    setUser((prev) => (prev ? { ...prev, coins } : prev));
  }, []);

  const logout = useCallback(async () => {
    await api('/api/auth/logout', { method: 'POST' });
    setUser(null);
    notify('Sessão encerrada com sucesso.', 'info');
  }, [notify]);

  return (
    <AppContext.Provider
      value={{
        user,
        config,
        molds,
        loading,
        setUser,
        updateCoins,
        refreshMe,
        refreshConfig,
        logout,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
