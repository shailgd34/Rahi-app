import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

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
