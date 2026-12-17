import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ListingFilterState, SavedSearch, ServiceCategory } from '@/types/domain';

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
};

export const useDiscoveryStore = create<DiscoveryState>()(
  persist(
    (set, get) => ({
      activeCategory: 'all',
      viewMode: 'list',
      filters: DEFAULT_FILTERS,
      savedListingIds: ['lst-food-1', 'lst-stay-1'],
      savedSearches: [],
      setActiveCategory: (activeCategory) =>
        set({
          activeCategory,
          filters: {
            ...get().filters,
            category: activeCategory === 'all' ? undefined : activeCategory,
          },
        }),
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
    }),
    {
      name: 'rahi-discovery-store',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
