import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User, UserRole } from '@/types/domain';

interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  isAdminAuthenticated: boolean;
  onboardingCompleted: boolean;
  languageSelected: boolean;
  intendedRole: UserRole | null;
  sessionRestored: boolean;
  setUser: (user: User | null) => void;
  updateUser: (patch: Partial<User>) => void;
  switchRole: (role: UserRole) => void;
  completeOnboarding: () => void;
  setLanguageSelected: (done: boolean) => void;
  setIntendedRole: (role: UserRole | null) => void;
  setAdminAuthenticated: (authed: boolean) => void;
  markSessionRestored: () => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      isAuthenticated: false,
      isAdminAuthenticated: false,
      onboardingCompleted: false,
      languageSelected: false,
      intendedRole: null,
      sessionRestored: true,
      setUser: (user) =>
        set({
          currentUser: user,
          isAuthenticated: Boolean(user),
          onboardingCompleted: user?.onboardingCompleted ?? get().onboardingCompleted,
        }),
      updateUser: (patch) => {
        const current = get().currentUser;
        if (!current) return;
        set({
          currentUser: {
            ...current,
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        });
      },
      switchRole: (role) => {
        const current = get().currentUser;
        if (!current) return;
        const roles = current.roles.includes(role) ? current.roles : [...current.roles, role];
        set({
          currentUser: {
            ...current,
            roles,
            activeRole: role,
            updatedAt: new Date().toISOString(),
          },
        });
      },
      completeOnboarding: () => set({ onboardingCompleted: true }),
      setLanguageSelected: (done) => set({ languageSelected: done }),
      setIntendedRole: (role) => set({ intendedRole: role }),
      setAdminAuthenticated: (authed) => set({ isAdminAuthenticated: authed }),
      markSessionRestored: () => set({ sessionRestored: true }),
      logout: () =>
        set({
          currentUser: null,
          isAuthenticated: false,
          isAdminAuthenticated: false,
        }),
    }),
    {
      name: 'rahi-auth-store',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        currentUser: state.currentUser,
        isAuthenticated: state.isAuthenticated,
        isAdminAuthenticated: state.isAdminAuthenticated,
        onboardingCompleted: state.onboardingCompleted,
        languageSelected: state.languageSelected,
        intendedRole: state.intendedRole,
      }),
    },
  ),
);
