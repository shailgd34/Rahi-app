import { create } from 'zustand';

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
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  setOfflineSimulated: (val: boolean) => void;
  setSlowNetworkSimulated: (val: boolean) => void;
  setServerErrorSimulated: (val: boolean) => void;
  announce: (message: string) => void;
  setLocationModalOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set, get) => ({
  toasts: [],
  isOfflineSimulated: false,
  isSlowNetworkSimulated: false,
  isServerErrorSimulated: false,
  liveAnnouncement: '',
  locationModalOpen: false,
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
}));
