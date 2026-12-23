import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BellRinging,
  Funnel,
  ListBullets,
  MapTrifold,
  Rows,
  SquaresFour,
} from '@phosphor-icons/react';
import type { ServiceCategory, StayListing } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { Button } from '@/components/ui/Button';
import { SearchInput, TextField } from '@/components/ui/Input';
import { CheckboxField, FilterChip, SelectField } from '@/components/ui/Controls';
import { BottomSheet } from '@/components/ui/Overlay';
import { EmptyState, ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { AppHeader } from '@/components/navigation/AppHeader';
import { ListingCard } from '@/components/shared/ListingCard';
import { DiscoveryMap } from './DiscoveryMap';
import { SERVICE_THEMES } from './serviceTheme';

export function CategoryDiscoveryPage({ category }: { category?: ServiceCategory }) {
  const [searchParams] = useSearchParams();
  const queryCategory = searchParams.get('category');
  const activeCategory: ServiceCategory | undefined =
    category ??
    (queryCategory === 'food' || queryCategory === 'ride' || queryCategory === 'stay'
      ? queryCategory
      : undefined);

  const currentUser = useAuthStore((s) => s.currentUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { currentLocation, searchRadiusKm, setSearchRadiusKm } = useLocationStore();
  const {
    filters,
    updateFilters,
    resetFilters,
    viewMode,
    setViewMode,
    savedListingIds,
    toggleSavedListing,
    addSavedSearch,
  } = useDiscoveryStore();
  const addToast = useUIStore((s) => s.addToast);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const { isPhoneFrame } = useMobileFrame();
  const [filterOpen, setFilterOpen] = useState(false);
  const [cardLayout, setCardLayout] = useState<'double' | 'single'>('double');

  const effectiveFilters = {
    ...filters,
    category: activeCategory,
    maxDistanceKm: searchRadiusKm,
  };

  const query = useQuery({
    queryKey: ['category-discovery', activeCategory ?? 'search', currentLocation.id, effectiveFilters, currentUser?.id],
    queryFn: () =>
      rahiService.discoverListings({
        userLocation: currentLocation,
        filters: effectiveFilters,
        userId: currentUser?.id,
      }),
  });

  const categoryTheme = activeCategory ? SERVICE_THEMES[activeCategory] : null;
  const items = query.data ?? [];

  const title =
    activeCategory === 'food'
      ? 'Homemade Food Nearby'
      : activeCategory === 'ride'
        ? 'Shared Rides & Routes'
        : activeCategory === 'stay'
          ? 'Rooms & Stays Nearby'
          : 'All Nearby Services';

  const subtitle =
    activeCategory === 'food'
      ? 'Fresh meals and tiffins from local cooks. Check allergens before ordering.'
      : activeCategory === 'ride'
        ? 'People travelling your way. Contact unlock connects you directly; not a confirmed ticket.'
        : activeCategory === 'stay'
          ? 'Approximate neighbourhoods shown until you unlock contact details.'
          : `Showing results within ${searchRadiusKm} km of ${currentLocation.area}.`;

  const handleSaveAlert = () => {
    if (!isAuthenticated || !currentUser) {
      openAuthSheet('/app/saved');
      return;
    }
    addSavedSearch({
      id: `ss-${Date.now()}`,
      userId: currentUser?.id ?? 'guest',
      category: activeCategory,
      query: filters.query || title,
      locationLabel: currentLocation.area,
      radiusKm: searchRadiusKm,
      maxPriceMinor: filters.maxPriceMinor,
      alertsEnabled: true,
      createdAt: new Date().toISOString(),
    });
    addToast({
      title: 'Search alert saved',
      description: 'You will receive in-app notifications for matching nearby listings.',
      variant: 'success',
    });
  };

  const handleToggleSaveListing = (id: string) => {
    if (!isAuthenticated || !currentUser) {
      openAuthSheet('/app/saved');
      return;
    }
    const added = toggleSavedListing(id);
    addToast({
      title: added ? 'Saved to your list' : 'Removed from saved',
      variant: 'default',
    });
  };

  const handleGuestClickCapture: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (isAuthenticated && currentUser) return;
    const anchor = (e.target as HTMLElement | null)?.closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href) return;
    const isPublicRoute =
      href === '/app' ||
      href === '/app/food' ||
      href === '/app/ride' ||
      href === '/app/stay' ||
      href.startsWith('/app/search') ||
      href.startsWith('/app/listings/');
    if (!isPublicRoute) {
      e.preventDefault();
      e.stopPropagation();
      openAuthSheet(href);
    }
  };

  return (
    <div className="space-y-5" onClickCapture={handleGuestClickCapture}>
      <AppHeader variant="internal" title={title} className="md:hidden -mx-5 -mt-6 mb-2" />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="hidden md:block">
          <h1 className="type-h1 text-[var(--rahi-fg)]">{title}</h1>
          <p className="mt-1 type-body text-[var(--rahi-fg-muted)]">{subtitle}</p>
        </div>
        <p className="md:hidden type-body text-[var(--rahi-fg-muted)]">{subtitle}</p>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Card view layout"
            className="inline-flex rounded-[10px] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-0.5"
          >
            <button
              type="button"
              aria-label="2 cards per row"
              aria-pressed={cardLayout === 'double'}
              onClick={() => {
                setViewMode('list');
                setCardLayout('double');
              }}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition-colors cursor-pointer ${
                cardLayout === 'double' && viewMode === 'list'
                  ? 'bg-[var(--rahi-canvas)] text-[var(--rahi-action-primary)] shadow-xs'
                  : 'text-[var(--rahi-fg-muted)]'
              }`}
            >
              <SquaresFour className="h-4 w-4" weight="bold" />
            </button>
            <button
              type="button"
              aria-label="Single card view"
              aria-pressed={cardLayout === 'single'}
              onClick={() => {
                setViewMode('list');
                setCardLayout('single');
              }}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition-colors cursor-pointer ${
                cardLayout === 'single' && viewMode === 'list'
                  ? 'bg-[var(--rahi-canvas)] text-[var(--rahi-action-primary)] shadow-xs'
                  : 'text-[var(--rahi-fg-muted)]'
              }`}
            >
              <Rows className="h-4 w-4" weight="bold" />
            </button>
          </div>
          <Button variant="secondary" size="sm" onClick={handleSaveAlert}>
            <BellRinging className="h-4 w-4 text-[var(--rahi-action-primary)]" />
            Save Alert
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
          >
            {viewMode === 'list' ? <MapTrifold className="h-4 w-4" /> : <ListBullets className="h-4 w-4" />}
            {viewMode === 'list' ? 'Map' : 'List'}
          </Button>
        </div>
      </header>

      <div className="flex gap-2">
        <div className="flex-1">
          <SearchInput
            placeholder={
              activeCategory === 'ride'
                ? 'Search destination (e.g. Bhopal, Vijay Nagar)…'
                : activeCategory === 'food'
                  ? 'Search dal thali, idli, poha…'
                  : 'Search studio, private room, Bhawarkua…'
            }
            value={filters.query}
            onChange={(e) => updateFilters({ query: e.target.value })}
            onClear={() => updateFilters({ query: '' })}
          />
        </div>
        <Button variant="secondary" onClick={() => setFilterOpen(true)}>
          <Funnel className="h-4 w-4" />
          Filters
        </Button>
      </div>

      {/* Quick Category Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <FilterChip
          label="Verified only"
          selected={filters.verifiedOnly}
          activeClassName={categoryTheme?.tintPillClass}
          onClick={() => updateFilters({ verifiedOnly: !filters.verifiedOnly })}
        />
        {activeCategory === 'food' && (
          <>
            <FilterChip
              label="Vegetarian"
              selected={filters.dietary === 'veg'}
              activeClassName={categoryTheme?.tintPillClass}
              onClick={() => updateFilters({ dietary: filters.dietary === 'veg' ? undefined : 'veg' })}
            />
            <FilterChip
              label="Local Delivery"
              selected={filters.fulfillment === 'local_delivery'}
              activeClassName={categoryTheme?.tintPillClass}
              onClick={() =>
                updateFilters({
                  fulfillment: filters.fulfillment === 'local_delivery' ? undefined : 'local_delivery',
                })
              }
            />
            <FilterChip
              label="Under ₹100"
              selected={filters.maxPriceMinor === 10000}
              activeClassName={categoryTheme?.tintPillClass}
              onClick={() =>
                updateFilters({ maxPriceMinor: filters.maxPriceMinor === 10000 ? undefined : 10000 })
              }
            />
          </>
        )}
        {activeCategory === 'ride' && (
          <>
            <FilterChip
              label="To Bhopal"
              selected={filters.rideDestination === 'Bhopal'}
              activeClassName={categoryTheme?.tintPillClass}
              onClick={() =>
                updateFilters({
                  rideDestination: filters.rideDestination === 'Bhopal' ? undefined : 'Bhopal',
                })
              }
            />
            <FilterChip
              label="2+ Seats"
              selected={filters.minSeats === 2}
              activeClassName={categoryTheme?.tintPillClass}
              onClick={() => updateFilters({ minSeats: filters.minSeats === 2 ? undefined : 2 })}
            />
          </>
        )}
        {activeCategory === 'stay' && (
          <>
            <FilterChip
              label="Furnished"
              selected={filters.furnishing === 'furnished'}
              activeClassName={categoryTheme?.tintPillClass}
              onClick={() =>
                updateFilters({
                  furnishing: filters.furnishing === 'furnished' ? undefined : 'furnished',
                })
              }
            />
            <FilterChip
              label="Under ₹5,000/mo"
              selected={filters.maxPriceMinor === 500000}
              activeClassName={categoryTheme?.tintPillClass}
              onClick={() =>
                updateFilters({
                  maxPriceMinor: filters.maxPriceMinor === 500000 ? undefined : 500000,
                })
              }
            />
            <FilterChip
              label="Wi-Fi"
              selected={filters.amenity === 'Wi-Fi'}
              activeClassName={categoryTheme?.tintPillClass}
              onClick={() => updateFilters({ amenity: filters.amenity === 'Wi-Fi' ? undefined : 'Wi-Fi' })}
            />
          </>
        )}
      </div>

      {query.isLoading ? (
        <div
          className={
            isPhoneFrame
              ? 'grid gap-4 grid-cols-1'
              : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
          }
        >
          <SkeletonLoader className="h-64" />
          <SkeletonLoader className="h-64" />
        </div>
      ) : query.isError ? (
        <ErrorState
          description={query.error instanceof Error ? query.error.message : 'Unable to fetch listings.'}
          onRetry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching listings found"
          description="Try widening your radius to 25 km or clearing active filters."
          actionLabel="Reset Filters"
          onAction={() => {
            resetFilters();
            setSearchRadiusKm(25);
          }}
        />
      ) : viewMode === 'map' ? (
        <DiscoveryMap items={items} radiusKm={searchRadiusKm} />
      ) : (
        <div
          className={
            cardLayout === 'single'
              ? 'grid grid-cols-1 gap-4'
              : isPhoneFrame
                ? 'grid grid-cols-2 gap-3'
                : 'grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3'
          }
        >
          {items.map((item) => (
              <ListingCard
              key={item.listing.id}
              item={item}
              isSaved={savedListingIds.includes(item.listing.id)}
              onToggleSave={handleToggleSaveListing}
              layout={cardLayout === 'double' ? 'grid2' : item.listing.category === 'ride' ? 'rideFull' : 'vertical'}
            />
          ))}
        </div>
      )}

      <BottomSheet
        open={filterOpen}
        onOpenChange={setFilterOpen}
        title="Refine results"
        description="Adjust sorting, distance, and category preferences."
      >
        <div className="space-y-4">
          <SelectField
            label="Sort by"
            value={filters.sortBy}
            onValueChange={(v) => updateFilters({ sortBy: v as typeof filters.sortBy })}
            options={[
              { value: 'distance', label: 'Nearest first' },
              { value: 'price_asc', label: 'Price: Low to High' },
              { value: 'price_desc', label: 'Price: High to Low' },
              { value: 'newest', label: 'Newest added' },
            ]}
          />

          <SelectField
            label="Maximum Distance"
            value={String(searchRadiusKm)}
            onValueChange={(v) => setSearchRadiusKm(Number(v) as 1 | 3 | 5 | 10 | 25)}
            options={[1, 3, 5, 10, 25].map((km) => ({
              value: String(km),
              label: `Within ${km} km`,
            }))}
          />

          {category === 'ride' && (
            <TextField
              label="Destination city or stop"
              placeholder="e.g. Bhopal"
              value={filters.rideDestination ?? ''}
              onChange={(e) => updateFilters({ rideDestination: e.target.value || undefined })}
            />
          )}

          {category === 'stay' && (
            <SelectField
              label="Property Type"
              value={filters.propertyType ?? 'any'}
              onValueChange={(v) =>
                updateFilters({
                  propertyType: v === 'any' ? undefined : (v as StayListing['propertyType']),
                })
              }
              options={[
                { value: 'any', label: 'All property types' },
                { value: 'private_room', label: 'Private Room' },
                { value: 'shared_room', label: 'Shared Room' },
                { value: 'studio', label: 'Studio / 1BHK' },
              ]}
            />
          )}

          <CheckboxField
            label="Show verified providers only"
            checked={filters.verifiedOnly}
            onCheckedChange={(v) => updateFilters({ verifiedOnly: v })}
          />

          <div className="flex gap-2 pt-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                resetFilters();
                setFilterOpen(false);
              }}
            >
              Clear all
            </Button>
            <Button fullWidth onClick={() => setFilterOpen(false)}>
              Apply
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
