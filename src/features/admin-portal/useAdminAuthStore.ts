import { useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Toggle visibility of the admin light/dark mode switcher.
 * Dark-mode styles and store state remain intact so both modes can be re-enabled easily.
 */
export const SHOW_ADMIN_THEME_TOGGLE = false;

export interface AdminSession {
  token: string;
  adminId: string;
  email: string;
  name: string;
  roleId: string;
  issuedAt: number;
  expiresAt: number;
  rememberMe: boolean;
}

interface AdminAuthState {
  session: AdminSession | null;
  sessionExpiredFlag: boolean;
  pendingTwoFactor: {
    adminId: string;
    email: string;
    rememberMe: boolean;
    requestedAt: number;
  } | null;
  pendingResetEmail: string | null;
  adminTheme: 'light' | 'dark';
  sidebarCollapsed: boolean;
  setSession: (session: AdminSession | null) => void;
  setSessionExpiredFlag: (expired: boolean) => void;
  setPendingTwoFactor: (
    challenge: AdminAuthState['pendingTwoFactor'],
  ) => void;
  setPendingResetEmail: (email: string | null) => void;
  setAdminTheme: (theme: 'light' | 'dark') => void;
  toggleAdminTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  logoutAdmin: (reason?: 'manual' | 'expired') => void;
}

export const useAdminAuthStore = create<AdminAuthState>()(
  persist(
    (set, get) => ({
      session: null,
      sessionExpiredFlag: false,
      pendingTwoFactor: null,
      pendingResetEmail: null,
      adminTheme: 'light',
      sidebarCollapsed: false,
      setSession: (session) =>
        set({
          session,
          sessionExpiredFlag: false,
          pendingTwoFactor: null,
        }),
      setSessionExpiredFlag: (sessionExpiredFlag) => set({ sessionExpiredFlag }),
      setPendingTwoFactor: (pendingTwoFactor) => set({ pendingTwoFactor }),
      setPendingResetEmail: (pendingResetEmail) => set({ pendingResetEmail }),
      setAdminTheme: (adminTheme) => set({ adminTheme }),
      toggleAdminTheme: () =>
        set({ adminTheme: get().adminTheme === 'dark' ? 'light' : 'dark' }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () =>
        set({ sidebarCollapsed: !get().sidebarCollapsed }),
      logoutAdmin: (reason = 'manual') =>
        set({
          session: null,
          pendingTwoFactor: null,
          sessionExpiredFlag: reason === 'expired',
        }),
    }),
    {
      name: 'rahi-admin-portal-session-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        session: state.session,
        adminTheme: state.adminTheme,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    },
  ),
);

/**
 * Persists selected tab per admin route/entity in sessionStorage so navigating
 * to a related detail page and returning restores the exact tab selection.
 */
export function usePersistedAdminTab<T extends string>(
  persistKey: string,
  defaultTab: T,
  explicitTab?: T | null,
): [T, (next: T) => void] {
  const storageKey = `rahi-admin-tab-v1:${persistKey}`;
  const [tab, setTabState] = useState<T>(() => {
    if (explicitTab) return explicitTab;
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) return saved as T;
    } catch {
      // sessionStorage unavailable
    }
    return defaultTab;
  });

  const setTab = (next: T) => {
    setTabState(next);
    try {
      sessionStorage.setItem(storageKey, next);
    } catch {
      // Ignore storage failures
    }
  };

  return [tab, setTab];
}
