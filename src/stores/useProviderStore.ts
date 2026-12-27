import { create, type StateCreator } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ServiceCategory } from '@/types/domain';
import { withExportScope } from './exportSupport';

interface ListingDraft {
  id?: string;
  category: ServiceCategory;
  step: number;
  data: Record<string, unknown>;
  updatedAt: string;
}

interface ProviderOnboardingDraft {
  step: number;
  providerType: 'individual' | 'business';
  categories: ServiceCategory[];
  applicantName: string;
  businessName: string;
  city: string;
  addressSummary: string;
  contactPhone: string;
  documents: Array<{
    documentType: string;
    label: string;
    fileName: string;
    fileSizeBytes: number;
    mimeType: string;
  }>;
  declarationsAccepted: boolean;
}

interface ProviderState {
  onboardingDraft: ProviderOnboardingDraft;
  listingDrafts: Partial<Record<ServiceCategory, ListingDraft>>;
  selectedWorkspacesByUser: Record<string, ServiceCategory>;
  updateOnboardingDraft: (patch: Partial<ProviderOnboardingDraft>) => void;
  resetOnboardingDraft: () => void;
  saveListingDraft: (category: ServiceCategory, step: number, data: Record<string, unknown>, id?: string) => void;
  clearListingDraft: (category: ServiceCategory) => void;
  setSelectedWorkspace: (userId: string, category: ServiceCategory) => void;
}

const DEFAULT_ONBOARDING: ProviderOnboardingDraft = {
  step: 0,
  providerType: 'individual',
  categories: ['food'],
  applicantName: '',
  businessName: '',
  city: 'Indore',
  addressSummary: '',
  contactPhone: '',
  documents: [],
  declarationsAccepted: false,
};

const createProviderSlice: StateCreator<ProviderState> = (set, get) => ({
  onboardingDraft: DEFAULT_ONBOARDING,
  listingDrafts: {},
  selectedWorkspacesByUser: {},
  updateOnboardingDraft: (patch) =>
    set({
      onboardingDraft: {
        ...get().onboardingDraft,
        ...patch,
      },
    }),
  resetOnboardingDraft: () => set({ onboardingDraft: DEFAULT_ONBOARDING }),
  saveListingDraft: (category, step, data, id) =>
    set({
      listingDrafts: {
        ...get().listingDrafts,
        [category]: {
          id,
          category,
          step,
          data,
          updatedAt: new Date().toISOString(),
        },
      },
    }),
  clearListingDraft: (category) => {
    const next = { ...get().listingDrafts };
    delete next[category];
    set({ listingDrafts: next });
  },
  setSelectedWorkspace: (userId, category) =>
    set({
      selectedWorkspacesByUser: {
        ...get().selectedWorkspacesByUser,
        [userId]: category,
      },
    }),
});

const useRawProviderStore = create<ProviderState>()(
  persist(createProviderSlice, {
    name: 'rahi-provider-store',
    version: 1,
    storage: createJSONStorage(() => localStorage),
  }),
);

export const useProviderStore = withExportScope(useRawProviderStore, 'provider');

export function createIsolatedProviderStore(patch?: Partial<ProviderState>) {
  const store = createStore<ProviderState>()(createProviderSlice);
  if (patch) store.setState(patch);
  return store;
}
