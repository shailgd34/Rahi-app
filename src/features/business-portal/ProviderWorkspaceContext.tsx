import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Booking,
  FoodEstablishment,
  Listing,
  ProviderProfile,
  ProviderReview,
  ProviderSettlement,
  ProviderWalletSummary,
  ServiceCategory,
  StayProperty,
} from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useProviderStore } from '@/stores/useProviderStore';
import {
  BUSINESS_WORKSPACES,
  getWorkspaceCssVars,
  resolveEnabledCategories,
  type BusinessWorkspaceConfig,
} from './businessWorkspaceConfig';

export interface ProviderWorkspaceContextValue {
  provider: ProviderProfile | null;
  enabledCategories: ServiceCategory[];
  activeCategory: ServiceCategory;
  hasMultipleWorkspaces: boolean;
  workspace: BusinessWorkspaceConfig;
  workspaceCssVars: React.CSSProperties;
  switchWorkspace: (category: ServiceCategory) => void;
  selectedEntityId: string | 'all';
  setSelectedEntityId: (entityId: string | 'all') => void;
  allListings: Listing[];
  categoryListings: Listing[];
  allBookings: Booking[];
  categoryBookings: Booking[];
  allReviews: ProviderReview[];
  categoryReviews: ProviderReview[];
  foodEstablishments: FoodEstablishment[];
  stayProperties: StayProperty[];
  walletSummary: ProviderWalletSummary | null;
  categorySettlements: ProviderSettlement[];
  categoryEarningsMinor: number;
  categoryPendingSettlementMinor: number;
  categorySettledMinor: number;
  isLoading: boolean;
  refreshWorkspace: () => Promise<void>;
}

const ProviderWorkspaceContext = createContext<ProviderWorkspaceContextValue | null>(null);

export function ProviderWorkspaceProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.currentUser);
  const selectedWorkspacesByUser = useProviderStore((s) => s.selectedWorkspacesByUser);
  const setSelectedWorkspace = useProviderStore((s) => s.setSelectedWorkspace);

  const [selectedEntityByCategory, setSelectedEntityByCategory] = useState<
    Partial<Record<ServiceCategory, string | 'all'>>
  >({});

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data ?? null;

  const listingsQuery = useQuery({
    queryKey: ['provider-listings', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderListings(provider.id) : []),
    enabled: Boolean(provider),
  });

  const estsQuery = useQuery({
    queryKey: ['provider-food-establishments', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderFoodEstablishments(provider.id) : []),
    enabled: Boolean(provider),
  });

  const propsQuery = useQuery({
    queryKey: ['provider-stay-properties', provider?.id],
    queryFn: async () => {
      if (!provider) return [] as StayProperty[];
      const svc = rahiService as unknown as {
        listProviderStayProperties?: (providerId: string) => Promise<StayProperty[]>;
      };
      return svc.listProviderStayProperties ? svc.listProviderStayProperties(provider.id) : [];
    },
    enabled: Boolean(provider),
  });

  const bookingsQuery = useQuery({
    queryKey: ['provider-bookings', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderBookings(provider.id) : []),
    enabled: Boolean(provider),
  });

  const walletQuery = useQuery({
    queryKey: ['provider-wallet', provider?.id],
    queryFn: () => (provider ? rahiService.getProviderWalletSummary(provider.id) : null),
    enabled: Boolean(provider),
  });

  const reviewsQuery = useQuery({
    queryKey: ['provider-reviews', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderReviews(provider.id) : []),
    enabled: Boolean(provider),
  });

  const allListings = useMemo(() => listingsQuery.data ?? [], [listingsQuery.data]);
  const foodEstablishments = useMemo(() => estsQuery.data ?? [], [estsQuery.data]);
  const stayProperties = useMemo(() => propsQuery.data ?? [], [propsQuery.data]);
  const allBookings = useMemo(() => bookingsQuery.data ?? [], [bookingsQuery.data]);
  const allReviews = useMemo(() => reviewsQuery.data ?? [], [reviewsQuery.data]);
  const walletSummary = walletQuery.data ?? null;

  const enabledCategories = useMemo(
    () =>
      resolveEnabledCategories({
        provider,
        listings: allListings,
        foodEstablishments,
        stayProperties,
      }),
    [provider, allListings, foodEstablishments, stayProperties],
  );

  const activeCategory = useMemo<ServiceCategory>(() => {
    if (enabledCategories.length === 1) {
      return enabledCategories[0]!;
    }
    const stored = currentUser ? selectedWorkspacesByUser[currentUser.id] : undefined;
    if (stored && enabledCategories.includes(stored)) {
      return stored;
    }
    return enabledCategories[0] ?? 'food';
  }, [enabledCategories, currentUser, selectedWorkspacesByUser]);

  const workspace = BUSINESS_WORKSPACES[activeCategory];
  const workspaceCssVars = useMemo(() => getWorkspaceCssVars(workspace), [workspace]);

  const switchWorkspace = (category: ServiceCategory) => {
    if (!enabledCategories.includes(category)) return;
    if (currentUser) {
      setSelectedWorkspace(currentUser.id, category);
    }
  };

  const selectedEntityId = selectedEntityByCategory[activeCategory] ?? 'all';
  const setSelectedEntityId = (entityId: string | 'all') => {
    setSelectedEntityByCategory((prev) => ({
      ...prev,
      [activeCategory]: entityId,
    }));
  };

  const categoryListings = useMemo(() => {
    const byCat = allListings.filter((l) => l.category === activeCategory);
    if (selectedEntityId === 'all') return byCat;
    if (activeCategory === 'food') {
      return byCat.filter((l) => l.category === 'food' && l.establishmentId === selectedEntityId);
    }
    if (activeCategory === 'stay') {
      return byCat.filter(
        (l) => l.category === 'stay' && (l.propertyId === selectedEntityId || l.id === selectedEntityId),
      );
    }
    return byCat;
  }, [allListings, activeCategory, selectedEntityId]);

  const categoryBookings = useMemo(() => {
    const byCat = allBookings.filter((b) => b.category === activeCategory);
    if (selectedEntityId === 'all') return byCat;
    if (activeCategory === 'food') {
      return byCat.filter((b) => b.establishmentId === selectedEntityId);
    }
    if (activeCategory === 'stay') {
      return byCat.filter(
        (b) => b.propertyId === selectedEntityId || b.listingId === selectedEntityId,
      );
    }
    return byCat;
  }, [allBookings, activeCategory, selectedEntityId]);

  const categoryReviews = useMemo(
    () => allReviews.filter((r) => r.category === activeCategory),
    [allReviews, activeCategory],
  );

  const categoryBookingIds = useMemo(
    () => new Set(categoryBookings.map((b) => b.id)),
    [categoryBookings],
  );

  const categorySettlements = useMemo(
    () =>
      (walletSummary?.settlements ?? []).filter((s) =>
        categoryBookingIds.has(s.bookingId),
      ),
    [walletSummary?.settlements, categoryBookingIds],
  );

  const {
    categoryEarningsMinor,
    categoryPendingSettlementMinor,
    categorySettledMinor,
  } = useMemo(() => {
    let earnings = 0;
    let pending = 0;
    let settled = 0;
    for (const b of categoryBookings) {
      if (b.paymentStatus === 'paid' && b.bookingStatus !== 'cancelled') {
        earnings += b.providerEarningMinor;
        if (b.settlementStatus === 'pending') pending += b.providerEarningMinor;
        if (b.settlementStatus === 'settled') settled += b.providerEarningMinor;
      }
    }
    return {
      categoryEarningsMinor: earnings,
      categoryPendingSettlementMinor: pending,
      categorySettledMinor: settled,
    };
  }, [categoryBookings]);

  const refreshWorkspace = async () => {
    if (!provider) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] }),
      queryClient.invalidateQueries({ queryKey: ['provider-listings', provider.id] }),
      queryClient.invalidateQueries({ queryKey: ['provider-food-establishments', provider.id] }),
      queryClient.invalidateQueries({ queryKey: ['provider-stay-properties', provider.id] }),
      queryClient.invalidateQueries({ queryKey: ['provider-bookings', provider.id] }),
      queryClient.invalidateQueries({ queryKey: ['provider-wallet', provider.id] }),
      queryClient.invalidateQueries({ queryKey: ['provider-reviews', provider.id] }),
    ]);
  };

  const value: ProviderWorkspaceContextValue = {
    provider,
    enabledCategories,
    activeCategory,
    hasMultipleWorkspaces: enabledCategories.length > 1,
    workspace,
    workspaceCssVars,
    switchWorkspace,
    selectedEntityId,
    setSelectedEntityId,
    allListings,
    categoryListings,
    allBookings,
    categoryBookings,
    allReviews,
    categoryReviews,
    foodEstablishments,
    stayProperties,
    walletSummary,
    categorySettlements,
    categoryEarningsMinor,
    categoryPendingSettlementMinor,
    categorySettledMinor,
    isLoading:
      providerQuery.isLoading ||
      listingsQuery.isLoading ||
      bookingsQuery.isLoading,
    refreshWorkspace,
  };

  return (
    <ProviderWorkspaceContext.Provider value={value}>
      {children}
    </ProviderWorkspaceContext.Provider>
  );
}

export function useProviderWorkspace(): ProviderWorkspaceContextValue | null {
  return useContext(ProviderWorkspaceContext);
}
