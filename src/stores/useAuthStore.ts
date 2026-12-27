import { create, type StateCreator } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ServiceCategory, User, UserRole } from '@/types/domain';
import { withExportScope } from './exportSupport';

interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
  isAdminAuthenticated: boolean;
  onboardingCompleted: boolean;
  languageSelected: boolean;
  locationSelected: boolean;
  intendedRole: UserRole | null;
  selectedCategories: ServiceCategory[];
  intendedDestination: string | null;
  sessionRestored: boolean;
  setUser: (user: User | null) => void;
  updateUser: (patch: Partial<User>) => void;
  switchRole: (role: UserRole) => void;
  completeOnboarding: () => void;
  setLanguageSelected: (done: boolean) => void;
  setLocationSelected: (done: boolean) => void;
  setIntendedRole: (role: UserRole | null) => void;
  setSelectedCategories: (categories: ServiceCategory[]) => void;
  setIntendedDestination: (path: string | null) => void;
  setAdminAuthenticated: (authed: boolean) => void;
  markSessionRestored: () => void;
  logout: () => void;
}

const createAuthSlice: StateCreator<AuthState> = (set, get) => ({
  currentUser: null,
  isAuthenticated: false,
  isAdminAuthenticated: false,
  onboardingCompleted: false,
  languageSelected: false,
  locationSelected: false,
  intendedRole: null,
  selectedCategories: [],
  intendedDestination: null,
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
    if (!current) {
      set({ intendedRole: role });
      return;
    }
    const roles = current.roles.includes(role) ? current.roles : [...current.roles, role];
    set({
      intendedRole: role,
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
  setLocationSelected: (done) => set({ locationSelected: done }),
  setIntendedRole: (role) => set({ intendedRole: role }),
  setSelectedCategories: (categories) => set({ selectedCategories: categories }),
  setIntendedDestination: (path) => set({ intendedDestination: path }),
  setAdminAuthenticated: (authed) => set({ isAdminAuthenticated: authed }),
  markSessionRestored: () => set({ sessionRestored: true }),
  logout: () =>
    set({
      currentUser: null,
      isAuthenticated: false,
      isAdminAuthenticated: false,
      intendedRole: null,
      intendedDestination: null,
    }),
});

const useRawAuthStore = create<AuthState>()(
  persist(createAuthSlice, {
    name: 'rahi-auth-store',
    version: 2,
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => ({
      currentUser: state.currentUser,
      isAuthenticated: state.isAuthenticated,
      isAdminAuthenticated: state.isAdminAuthenticated,
      onboardingCompleted: state.onboardingCompleted,
      languageSelected: state.languageSelected,
      locationSelected: state.locationSelected,
      intendedRole: state.intendedRole,
      selectedCategories: state.selectedCategories,
      intendedDestination: state.intendedDestination,
    }),
  }),
);

export const useAuthStore = withExportScope(useRawAuthStore, 'auth');

export function createIsolatedAuthStore(patch?: Partial<AuthState>) {
  const store = createStore<AuthState>()(createAuthSlice);
  if (patch) store.setState(patch);
  return store;
}
