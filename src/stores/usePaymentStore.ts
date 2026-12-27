import { create, type StateCreator } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PaymentAttempt } from '@/types/domain';
import { withExportScope } from './exportSupport';

export type QaPaymentOutcome = 'success' | 'failed' | 'pending';

interface PaymentState {
  currentAttempt: PaymentAttempt | null;
  bookedListingIds: string[];
  recentBookingIds: string[];
  recentTransactionIds: string[];
  walletBalanceMinor: number;
  qaSimulatedOutcome: QaPaymentOutcome;
  setCurrentAttempt: (attempt: PaymentAttempt | null) => void;
  addBookedListing: (listingId: string) => void;
  addBookingRef: (bookingId: string) => void;
  setBookedListings: (listingIds: string[]) => void;
  addTransactionRef: (txId: string) => void;
  addWalletFunds: (amountMinor: number) => void;
  setWalletBalanceMinor: (amountMinor: number) => void;
  deductWalletBalance: (amountMinor: number) => boolean;
  setQaSimulatedOutcome: (outcome: QaPaymentOutcome) => void;
}

const createPaymentSlice: StateCreator<PaymentState> = (set, get) => ({
  currentAttempt: null,
  bookedListingIds: ['lst-food-1', 'lst-ride-1', 'lst-stay-2'],
  recentBookingIds: [],
  recentTransactionIds: [],
  walletBalanceMinor: 200, // ₹2 starting low balance to demonstrate wallet top-up flow
  qaSimulatedOutcome: 'success',
  setCurrentAttempt: (currentAttempt) => set({ currentAttempt }),
  addBookedListing: (listingId) => {
    if (get().bookedListingIds.includes(listingId)) return;
    set({ bookedListingIds: [...get().bookedListingIds, listingId] });
  },
  addBookingRef: (bookingId) =>
    set({ recentBookingIds: [bookingId, ...get().recentBookingIds].slice(0, 30) }),
  setBookedListings: (bookedListingIds) => set({ bookedListingIds }),
  addTransactionRef: (txId) =>
    set({ recentTransactionIds: [txId, ...get().recentTransactionIds].slice(0, 30) }),
  addWalletFunds: (amountMinor) =>
    set({ walletBalanceMinor: get().walletBalanceMinor + Math.max(0, amountMinor) }),
  setWalletBalanceMinor: (amountMinor) =>
    set({ walletBalanceMinor: Math.max(0, amountMinor) }),
  deductWalletBalance: (amountMinor) => {
    const current = get().walletBalanceMinor;
    if (current < amountMinor) return false;
    set({ walletBalanceMinor: current - amountMinor });
    return true;
  },
  setQaSimulatedOutcome: (qaSimulatedOutcome) => set({ qaSimulatedOutcome }),
});

const useRawPaymentStore = create<PaymentState>()(
  persist(createPaymentSlice, {
    name: 'rahi-payment-store',
    version: 3,
    storage: createJSONStorage(() => localStorage),
    migrate: (persistedState: unknown) => {
      const state = (persistedState ?? {}) as Partial<PaymentState>;
      if (state.walletBalanceMinor === 25000 || typeof state.walletBalanceMinor !== 'number') {
        state.walletBalanceMinor = 200;
      }
      return state as PaymentState;
    },
    partialize: (state) => ({
      bookedListingIds: state.bookedListingIds,
      recentBookingIds: state.recentBookingIds,
      recentTransactionIds: state.recentTransactionIds,
      walletBalanceMinor: state.walletBalanceMinor,
      qaSimulatedOutcome: state.qaSimulatedOutcome,
    }),
  }),
);

export const usePaymentStore = withExportScope(useRawPaymentStore, 'payment');

export function createIsolatedPaymentStore(patch?: Partial<PaymentState>) {
  const store = createStore<PaymentState>()(createPaymentSlice);
  if (patch) store.setState(patch);
  return store;
}
