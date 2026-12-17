import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, ChevronRight, KeyRound, MapPin, Phone } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import type { ServiceCategory } from '@/types/domain';
import { AccountPageHeader } from './AccountPageHeader';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

type CategoryFilter = 'all' | ServiceCategory;

export function ContactHistoryPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const storeUnlockedIds = usePaymentStore((s) => s.unlockedListingIds);

  const [filter, setFilter] = useState<CategoryFilter>('all');

  const unlockedQuery = useQuery({
    queryKey: ['unlocked-ids', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getUserUnlockedListingIds(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const listingsQuery = useQuery({
    queryKey: ['contact-history-listings', currentLocation.id, currentUser?.id],
    queryFn: () =>
      rahiService.discoverListings({
        userLocation: currentLocation,
        filters: { query: '', maxDistanceKm: 500, sortBy: 'distance', verifiedOnly: false },
        userId: currentUser?.id,
      }),
  });

  const unlockedSet = useMemo(
    () => new Set([...(unlockedQuery.data ?? []), ...storeUnlockedIds]),
    [unlockedQuery.data, storeUnlockedIds],
  );

  const unlockedListings = useMemo(() => {
    const items = (listingsQuery.data ?? []).filter(
      (item) => item.isUnlocked || unlockedSet.has(item.listing.id),
    );
    if (filter === 'all') return items;
    return items.filter((item) => item.listing.category === filter);
  }, [listingsQuery.data, unlockedSet, filter]);

  const tabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'food', label: 'Food' },
    { id: 'ride', label: 'Travel' },
    { id: 'stay', label: 'Stay' },
  ];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AccountPageHeader title="Contact History" />

      <div className="border-b border-[#E5E7EB] bg-white px-4 flex">
        {tabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                'relative min-h-[44px] px-4 text-[14px] transition-colors cursor-pointer',
                active ? 'font-semibold text-[#1E3A8A]' : 'font-medium text-[#475569] hover:text-[#111827]',
              )}
            >
              {tab.label}
              {active && (
                <span className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-[#1E3A8A]" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mx-auto max-w-2xl px-4 pt-5 space-y-4">
        {listingsQuery.isLoading || unlockedQuery.isLoading ? (
          <SkeletonLoader className="h-44 rounded-[16px]" />
        ) : unlockedListings.length === 0 ? (
          <div className="rounded-[16px] bg-white p-8 text-center shadow-[var(--rahi-shadow-card)] space-y-3">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F6F8] text-[#475569]">
              <KeyRound size={22} strokeWidth={1.75} />
            </span>
            <h2 className="text-[17px] font-bold text-[#111827]">No unlocked contacts yet</h2>
            <p className="text-[14px] text-[#475569]">
              Services whose provider contact you unlock appear here for quick access.
            </p>
            <Link
              to="/app/food"
              className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#1E3A8A] px-4 text-[14px] font-semibold text-white"
            >
              Explore services
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {unlockedListings.map(({ listing, provider }) => {
              const categoryColor = SERVICE_THEMES[listing.category].primaryHex;
              return (
                <li key={listing.id}>
                  <Link
                    to={`/app/listings/${listing.id}`}
                    className="flex items-center gap-3.5 rounded-[16px] bg-white p-3.5 shadow-[var(--rahi-shadow-card)] transition-shadow hover:shadow-[var(--rahi-shadow-md)]"
                  >
                    <img
                      src={listing.images[0]}
                      alt={listing.title}
                      className="h-16 w-16 shrink-0 rounded-[12px] object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: categoryColor }}
                          className="h-2 w-2 rounded-full shrink-0"
                        />
                        <p className="truncate text-[16px] font-semibold text-[#111827]">
                          {listing.title}
                        </p>
                      </div>
                      <p className="flex items-center gap-1.5 truncate text-[14px] text-[#475569]">
                        <MapPin size={14} className="shrink-0" />
                        <span className="truncate">{listing.publicLocation.label}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                          <CheckCircle2 size={14} />
                          Unlocked
                        </span>
                        {provider.contactPhone && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#111827] tabular-nums">
                            <Phone size={13} />
                            +91 {provider.contactPhone}
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight size={18} className="shrink-0 text-[#475569]" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
