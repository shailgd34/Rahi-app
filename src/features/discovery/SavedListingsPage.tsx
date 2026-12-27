import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, Bookmark, Trash2 } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import type { ServiceCategory } from '@/types/domain';
import { AccountPageHeader } from '@/features/account/AccountPageHeader';
import { EmptyState, SkeletonLoader } from '@/components/ui/Feedback';
import { ListingCard } from '@/components/shared/ListingCard';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

type SavedFilter = 'all' | ServiceCategory;

export function SavedListingsPage() {
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const { savedListingIds, toggleSavedListing, savedSearches, removeSavedSearch } =
    useDiscoveryStore();
  const { isPhoneFrame } = useMobileFrame();

  const [categoryFilter, setCategoryFilter] = useState<SavedFilter>('all');

  const listingsQuery = useQuery({
    queryKey: ['saved-listings', currentLocation.id, currentUser?.id],
    queryFn: () =>
      rahiService.discoverListings({
        userLocation: currentLocation,
        filters: { query: '', maxDistanceKm: 500, sortBy: 'distance', verifiedOnly: false },
        userId: currentUser?.id,
      }),
  });

  const savedItems = useMemo(() => {
    const base = (listingsQuery.data ?? []).filter((item) =>
      savedListingIds.includes(item.listing.id),
    );
    if (categoryFilter === 'all') return base;
    return base.filter((item) => item.listing.category === categoryFilter);
  }, [listingsQuery.data, savedListingIds, categoryFilter]);

  const filterTabs: Array<{ id: SavedFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'food', label: 'Food' },
    { id: 'ride', label: 'Travel' },
    { id: 'stay', label: 'Stay' },
  ];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AccountPageHeader title="Saved" />

      <div role="tablist" aria-label="Filter saved listings" className="flex border-b border-[#E5E7EB] bg-white px-4">
        {filterTabs.map((tab) => {
          const selected = categoryFilter === tab.id;
          const accent = tab.id === 'all' ? '#1E3A8A' : SERVICE_THEMES[tab.id].primaryHex;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setCategoryFilter(tab.id)}
              style={selected ? { color: accent } : undefined}
              className={cn(
                'relative min-h-[44px] px-4 text-[14px] transition-colors cursor-pointer',
                selected ? 'font-semibold' : 'font-medium text-[#475569] hover:text-[#111827]',
              )}
            >
              {tab.label}
              {selected && (
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: accent }}
                  className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mx-auto max-w-5xl space-y-6 px-4 pt-5">
        {listingsQuery.isLoading ? (
          <div className={cn('grid grid-cols-2 gap-3', !isPhoneFrame && 'sm:grid-cols-3')}>
            <SkeletonLoader className="h-56 rounded-[16px]" />
            <SkeletonLoader className="h-56 rounded-[16px]" />
          </div>
        ) : savedItems.length === 0 ? (
          <EmptyState
            icon={<Bookmark size={28} />}
            title="No saved listings yet"
            description="Tap the bookmark icon on any Food, Travel, or Stay listing to save it here."
            actionLabel="Explore Nearby"
            onAction={() => navigate(categoryFilter === 'all' ? '/app/food' : `/app/${categoryFilter}`)}
          />
        ) : (
          <div className={cn('grid grid-cols-2 gap-3', !isPhoneFrame && 'sm:grid-cols-3')}>
            {savedItems.map((item) => (
              <ListingCard
                key={item.listing.id}
                item={item}
                layout="grid2"
                isSaved={true}
                onToggleSave={toggleSavedListing}
              />
            ))}
          </div>
        )}

        {savedSearches.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="px-1 text-[17px] font-bold text-[#111827]">Saved Search Alerts</h2>
            <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {savedSearches.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Bell size={18} className="shrink-0 text-[#1E3A8A]" />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#111827]">{s.query}</p>
                      <p className="text-[14px] text-[#475569]">
                        {s.locationLabel} · within {s.radiusKm} km
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Link to={s.category ? `/app/${s.category}` : '/app/search'}>
                      <Button size="sm" variant="secondary">
                        Open
                      </Button>
                    </Link>
                    <button
                      type="button"
                      aria-label="Delete saved search"
                      onClick={() => removeSavedSearch(s.id)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
