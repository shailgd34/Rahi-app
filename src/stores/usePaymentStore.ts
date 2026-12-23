import { create, type StateCreator } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PaymentAttempt } from '@/types/domain';
import { withExportScope } from './exportSupport';

export type QaPaymentOutcome = 'success' | 'failed' | 'pending';

interface PaymentState {
  currentAttempt: PaymentAttempt | null;
  unlockedListingIds: string[];
  recentTransactionIds: string[];
  walletBalanceMinor: number;
  qaSimulatedOutcome: QaPaymentOutcome;
  setCurrentAttempt: (attempt: PaymentAttempt | null) => void;
  addUnlockedListing: (listingId: string) => void;
  setUnlockedListings: (listingIds: string[]) => void;
  addTransactionRef: (txId: string) => void;
  addWalletFunds: (amountMinor: number) => void;
  setWalletBalanceMinor: (amountMinor: number) => void;
  deductWalletBalance: (amountMinor: number) => boolean;
  setQaSimulatedOutcome: (outcome: QaPaymentOutcome) => void;
}

const createPaymentSlice: StateCreator<PaymentState> = (set, get) => ({
  currentAttempt: null,
  unlockedListingIds: ['lst-food-1'],
  recentTransactionIds: [],
  walletBalanceMinor: 200, // ₹2 starting low balance to demonstrate wallet top-up flow
  qaSimulatedOutcome: 'success',
  setCurrentAttempt: (currentAttempt) => set({ currentAttempt }),
  addUnlockedListing: (listingId) => {
    if (get().unlockedListingIds.includes(listingId)) return;
    set({ unlockedListingIds: [...get().unlockedListingIds, listingId] });
  },
  setUnlockedListings: (unlockedListingIds) => set({ unlockedListingIds }),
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
      unlockedListingIds: state.unlockedListingIds,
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
