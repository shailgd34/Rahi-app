import { create, type StateCreator } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ListingFilterState, SavedSearch, ServiceCategory } from '@/types/domain';
import { withExportScope } from './exportSupport';

interface DiscoveryState {
  activeCategory: ServiceCategory | 'all';
  viewMode: 'list' | 'map';
  filters: ListingFilterState;
  savedListingIds: string[];
  savedSearches: SavedSearch[];
  setActiveCategory: (category: ServiceCategory | 'all') => void;
  setViewMode: (mode: 'list' | 'map') => void;
  updateFilters: (patch: Partial<ListingFilterState>) => void;
  resetFilters: () => void;
  toggleSavedListing: (listingId: string) => boolean;
  setSavedListingIds: (ids: string[]) => void;
  addSavedSearch: (search: SavedSearch) => void;
  removeSavedSearch: (id: string) => void;
}

const DEFAULT_FILTERS: ListingFilterState = {
  query: '',
  maxDistanceKm: 10,
  sortBy: 'distance',
  verifiedOnly: false,
  rideDestination: '',
  rideDate: '',
  minSeats: 1,
  stayArea: '',
  stayCheckIn: '',
  stayCheckOut: '',
  stayGuests: 1,
};

const createDiscoverySlice: StateCreator<DiscoveryState> = (set, get) => ({
  activeCategory: 'all',
  viewMode: 'list',
  filters: DEFAULT_FILTERS,
  savedListingIds: ['lst-food-1', 'lst-stay-1'],
  savedSearches: [],
  setActiveCategory: (activeCategory) => {
    const prevCategory = get().activeCategory;
    const isCrossCategorySwitch =
      prevCategory !== 'all' &&
      activeCategory !== 'all' &&
      prevCategory !== activeCategory;
    set({
      activeCategory,
      filters: {
        ...get().filters,
        category: activeCategory === 'all' ? undefined : activeCategory,
        ...(isCrossCategorySwitch ? { query: '' } : {}),
      },
    });
  },
  setViewMode: (viewMode) => set({ viewMode }),
  updateFilters: (patch) =>
    set({
      filters: {
        ...get().filters,
        ...patch,
      },
    }),
  resetFilters: () => {
    const currentCategory = get().activeCategory;
    set({
      filters: {
        ...DEFAULT_FILTERS,
        category: currentCategory === 'all' ? undefined : currentCategory,
      },
    });
  },
  toggleSavedListing: (listingId) => {
    const exists = get().savedListingIds.includes(listingId);
    const next = exists
      ? get().savedListingIds.filter((id) => id !== listingId)
      : [...get().savedListingIds, listingId];
    set({ savedListingIds: next });
    return !exists;
  },
  setSavedListingIds: (savedListingIds) => set({ savedListingIds }),
  addSavedSearch: (search) =>
    set({ savedSearches: [search, ...get().savedSearches].slice(0, 10) }),
  removeSavedSearch: (id) =>
    set({ savedSearches: get().savedSearches.filter((s) => s.id !== id) }),
});

const useRawDiscoveryStore = create<DiscoveryState>()(
  persist(createDiscoverySlice, {
    name: 'rahi-discovery-store',
    version: 1,
    storage: createJSONStorage(() => localStorage),
  }),
);

export const useDiscoveryStore = withExportScope(useRawDiscoveryStore, 'discovery');

export function createIsolatedDiscoveryStore(patch?: Partial<DiscoveryState>) {
  const store = createStore<DiscoveryState>()(createDiscoverySlice);
  if (patch) store.setState(patch);
  return store;
}
