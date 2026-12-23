import { create, type StateCreator } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { withExportScope } from './exportSupport';
import { useAuthStore } from './useAuthStore';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'default' | 'success' | 'warning' | 'error';
}

interface UIState {
  toasts: ToastMessage[];
  isOfflineSimulated: boolean;
  isSlowNetworkSimulated: boolean;
  isServerErrorSimulated: boolean;
  liveAnnouncement: string;
  locationModalOpen: boolean;
  authSheetOpen: boolean;
  authSheetReason: string | null;
  authReturnTo: string | null;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  setOfflineSimulated: (val: boolean) => void;
  setSlowNetworkSimulated: (val: boolean) => void;
  setServerErrorSimulated: (val: boolean) => void;
  announce: (message: string) => void;
  setLocationModalOpen: (open: boolean) => void;
  openAuthSheet: (returnTo?: string, reason?: string) => void;
  closeAuthSheet: () => void;
}

const createUISlice: StateCreator<UIState> = (set, get) => ({
  toasts: [],
  isOfflineSimulated: false,
  isSlowNetworkSimulated: false,
  isServerErrorSimulated: false,
  liveAnnouncement: '',
  locationModalOpen: false,
  authSheetOpen: false,
  authSheetReason: null,
  authReturnTo: null,
  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set({ toasts: [...get().toasts, { ...toast, id }] });
    setTimeout(() => {
      get().dismissToast(id);
    }, 4500);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setOfflineSimulated: (isOfflineSimulated) => set({ isOfflineSimulated }),
  setSlowNetworkSimulated: (isSlowNetworkSimulated) => set({ isSlowNetworkSimulated }),
  setServerErrorSimulated: (isServerErrorSimulated) => set({ isServerErrorSimulated }),
  announce: (liveAnnouncement) => set({ liveAnnouncement }),
  setLocationModalOpen: (locationModalOpen) => set({ locationModalOpen }),
  openAuthSheet: (returnTo, reason) => {
    if (returnTo) {
      useAuthStore.getState().setIntendedDestination(returnTo);
    }
    set({
      authSheetOpen: true,
      authReturnTo: returnTo ?? null,
      authSheetReason: reason ?? null,
    });
  },
  closeAuthSheet: () =>
    set({
      authSheetOpen: false,
      authSheetReason: null,
    }),
});

const useRawUIStore = create<UIState>(createUISlice);

export const useUIStore = withExportScope(useRawUIStore, 'ui');

export function createIsolatedUIStore(patch?: Partial<UIState>) {
  const store = createStore<UIState>()(createUISlice);
  if (patch) store.setState(patch);
  return store;
}
