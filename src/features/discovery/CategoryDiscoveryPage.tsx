import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpDown,
  Bell,
  Calendar,
  Map as MapIcon,
  MoreVertical,
  Navigation,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import {
  BellRinging,
  Funnel,
  ListBullets,
  MapTrifold,
  Rows,
  SquaresFour,
} from '@phosphor-icons/react';
import type { ServiceCategory, StayListing } from '@/types/domain';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { formatDateTime } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { GradientIcon } from '@/components/ui/GradientIcon';
import { SearchInput, TextField } from '@/components/ui/Input';
import { CheckboxField, FilterChip, SelectField } from '@/components/ui/Controls';
import { BottomSheet } from '@/components/ui/Overlay';
import { EmptyState, ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { AppHeader } from '@/components/navigation/AppHeader';
import { ListingCard } from '@/components/shared/ListingCard';
import { TaxiServiceCard } from '@/components/shared/TaxiServiceCard';
import { DiscoveryMap } from './DiscoveryMap';
import { TaxiRequestSheet } from './TaxiRequestSheet';
import { useTaxiPrototypeStore, type TaxiServiceItem } from '@/stores/useTaxiPrototypeStore';
import {
  buildLocationAutocompleteSuggestions,
  getSearchPlaceholder,
  hasExplicitSearchTarget,
} from './searchEngine';
import { SERVICE_THEMES } from './serviceTheme';
import { cn } from '@/utils/cn';

const RIDE_SORT_OPTIONS = [
  { value: 'distance', label: 'Nearest' },
  { value: 'earliest_departure', label: 'Earliest' },
  { value: 'price_asc', label: 'Lowest price' },
  { value: 'price_desc', label: 'Highest price' },
  { value: 'newest', label: 'Newest' },
] as const;

export function CategoryDiscoveryPage({ category }: { category?: ServiceCategory }) {
  const [searchParams] = useSearchParams();
  const queryCategory = searchParams.get('category');
  const activeCategory: ServiceCategory | undefined =
    category ??
    (queryCategory === 'food' || queryCategory === 'ride' || queryCategory === 'stay'
      ? queryCategory
      : undefined);

  const isRideSearch = activeCategory === 'ride';

  const currentUser = useAuthStore((s) => s.currentUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const language = usePreferencesStore((s) => s.language);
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
  const [editSearchOpen, setEditSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [cardLayout, setCardLayout] = useState<'double' | 'single'>('double');
  const [selectedTaxiForRequest, setSelectedTaxiForRequest] = useState<TaxiServiceItem | null>(null);
  const taxiServices = useTaxiPrototypeStore((s) => s.taxiServices);

  // Draft values inside Ride Edit Search BottomSheet
  const [draftOrigin, setDraftOrigin] = useState(filters.rideOrigin ?? currentLocation.city);
  const [draftDestination, setDraftDestination] = useState(
    filters.rideDestination ?? filters.query ?? '',
  );
  const [draftDate, setDraftDate] = useState(filters.rideDate ?? '');
  const [draftSeats, setDraftSeats] = useState(filters.minSeats ?? 1);

  useEffect(() => {
    if (editSearchOpen) {
      setDraftOrigin(filters.rideOrigin ?? currentLocation.city);
      setDraftDestination(filters.rideDestination ?? filters.query ?? '');
      setDraftDate(filters.rideDate ?? '');
      setDraftSeats(filters.minSeats ?? 1);
    }
  }, [
    editSearchOpen,
    filters.rideOrigin,
    filters.rideDestination,
    filters.query,
    filters.rideDate,
    filters.minSeats,
    currentLocation.city,
  ]);

  const effectiveFilters = {
    ...filters,
    category: activeCategory,
    maxDistanceKm: hasExplicitSearchTarget(filters) ? 500 : searchRadiusKm,
  };

  const query = useQuery({
    queryKey: [
      'category-discovery',
      activeCategory ?? 'search',
      currentLocation.id,
      effectiveFilters,
      currentUser?.id,
    ],
    queryFn: () =>
      rahiService.discoverListings({
        userLocation: currentLocation,
        filters: effectiveFilters,
        userId: currentUser?.id,
      }),
  });

  // Available departure dates for Ride Edit Search date picker
  const rideDatesQuery = useQuery({
    queryKey: ['ride-available-dates', currentLocation.id, currentUser?.id],
    queryFn: () =>
      rahiService.discoverListings({
        userLocation: currentLocation,
        filters: {
          category: 'ride',
          query: '',
          maxDistanceKm: 250,
          sortBy: 'distance',
          verifiedOnly: false,
        },
        userId: currentUser?.id,
      }),
    enabled: isRideSearch,
  });

  const availableRideDates = useMemo(
    () =>
      Array.from(
        new Set(
          (rideDatesQuery.data ?? [])
            .filter((item) => item.listing.category === 'ride')
            .map((item) =>
              item.listing.category === 'ride' ? item.listing.departureAt.slice(0, 10) : '',
            ),
        ),
      ).filter(Boolean),
    [rideDatesQuery.data],
  );

  const categoryTheme = activeCategory ? SERVICE_THEMES[activeCategory] : null;
  const items = useMemo(() => query.data ?? [], [query.data]);

  const suggestions = useMemo(
    () =>
      buildLocationAutocompleteSuggestions(
        filters.query,
        PRESET_INDIAN_LOCATIONS,
        items.map((i) => i.listing),
        activeCategory === 'stay' ? 'stay' : activeCategory === 'ride' ? 'ride_destination' : 'all',
      ),
    [filters.query, items, activeCategory],
  );

  const title =
    activeCategory === 'food'
      ? 'Homemade Food Nearby'
      : activeCategory === 'ride'
        ? 'Available rides'
        : activeCategory === 'stay'
          ? 'Rooms & Stays Nearby'
          : 'All Nearby Services';

  const subtitle =
    activeCategory === 'food'
      ? 'Fresh meals and tiffins from local cooks. Check allergens before ordering.'
      : activeCategory === 'ride'
        ? undefined
        : activeCategory === 'stay'
          ? 'Approximate neighbourhoods shown until you confirm a booking.'
          : `Showing results within ${searchRadiusKm} km of ${currentLocation.area}.`;

  const originSummary = filters.rideOrigin?.trim() || currentLocation.city;
  const destinationSummary =
    filters.rideDestination?.trim() || filters.query?.trim() || 'Any destination';
  const rideDateSummary = filters.rideDate?.trim()
    ? formatDateTime(`${filters.rideDate.trim()}T00:00:00`, 'dd MMM', language)
    : 'Any date';
  const seatsCount = filters.minSeats && filters.minSeats > 0 ? filters.minSeats : 1;
  const rideActiveFilterCount =
    (filters.verifiedOnly ? 1 : 0) +
    (filters.maxPriceMinor ? 1 : 0) +
    (seatsCount > 1 ? 1 : 0) +
    (searchRadiusKm !== 10 ? 1 : 0);

  const handleSaveAlert = () => {
    setMenuOpen(false);
    if (!isAuthenticated || !currentUser) {
      openAuthSheet('/app/saved');
      return;
    }
    const summaryLabel = isRideSearch
      ? `${originSummary} → ${destinationSummary}`
      : filters.query || title;
    addSavedSearch({
      id: `ss-${Date.now()}`,
      userId: currentUser?.id ?? 'guest',
      category: activeCategory,
      query: summaryLabel,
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

  const foodSourceLabel =
    filters.foodSourceTag === 'homemade'
      ? 'Homemade Food'
      : filters.foodSourceTag === 'restaurant'
        ? 'Restaurants'
        : filters.foodSourceTag === 'tiffin'
          ? 'Tiffin Services'
          : filters.foodSourceTag === 'hotel_kitchen'
            ? 'Hotel Kitchens'
            : filters.foodSourceTag === 'cloud_kitchen'
              ? 'Cloud Kitchens'
              : undefined;

  return (
    <div className="space-y-4 px-4 pb-6 md:px-5 md:pt-4" onClickCapture={handleGuestClickCapture}>
      {isRideSearch ? (
        <AppHeader
          variant="internal"
          title="Available rides"
          backTo="/app/ride"
          backLabel="Back to Ride home"
          className="-mx-4 mb-1 md:-mx-5 md:-mt-4"
          rightSlot={
            <div className="relative">
              <button
                type="button"
                aria-label="More options"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer"
              >
                <MoreVertical size={20} strokeWidth={2} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-11 z-40 w-48 overflow-hidden rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] py-1 shadow-lg"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSaveAlert}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[14px] font-medium text-[var(--rahi-fg)] hover:bg-[#F5F3FF] hover:text-[#4C1D95] dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Bell size={16} className="text-[#7C3AED]" />
                    <span>Save alert</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      resetFilters();
                      setSearchRadiusKm(10);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[14px] font-medium text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer"
                  >
                    <RotateCcw size={16} className="text-[var(--rahi-fg-muted)]" />
                    <span>Reset filters</span>
                  </button>
                </div>
              )}
            </div>
          }
        />
      ) : (
        <>
          <AppHeader variant="internal" title={title} className="md:hidden -mx-4 mb-2" />
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="hidden md:block">
              <h1 className="type-h1 text-[var(--rahi-fg)]">{title}</h1>
              {subtitle && <p className="mt-1 type-body text-[var(--rahi-fg-muted)]">{subtitle}</p>}
            </div>
            {subtitle && <p className="md:hidden type-body text-[var(--rahi-fg-muted)]">{subtitle}</p>}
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
        </>
      )}

      {isRideSearch ? (
        <>
          {/* Compact Search Summary Bar with Origin -> Destination, Date, Seats & Edit */}
          <section
            aria-label="Selected ride search summary"
            className="rounded-[16px] border border-[#DDD6FE] bg-[#F5F3FF]/85 p-3.5 dark:border-[#4C1D95]/60 dark:bg-[#2E1065]/40"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white shadow-2xs dark:bg-slate-900">
                  <GradientIcon icon={Navigation} variant="ride" size={18} strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[15.5px] font-semibold leading-[21px] text-[#111827] dark:text-slate-100">
                    <span>{originSummary}</span>
                    <ArrowRight size={15} className="shrink-0 text-[#7C3AED] dark:text-[#C4B5FD]" />
                    <span>{destinationSummary}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] font-medium text-[#475569] dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={13.5} className="text-[#7C3AED] dark:text-[#C4B5FD]" />
                      {rideDateSummary}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users size={13.5} className="text-[#7C3AED] dark:text-[#C4B5FD]" />
                      {seatsCount} {seatsCount === 1 ? 'seat' : 'seats'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditSearchOpen(true)}
                aria-label="Edit search"
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-[10px] border border-[#DDD6FE] bg-white px-3 text-[13px] font-semibold text-[#4C1D95] transition-colors hover:bg-[#F5F3FF] dark:border-[#7C3AED]/40 dark:bg-slate-900 dark:text-[#DDD6FE] cursor-pointer"
              >
                <Pencil size={13.5} />
                <span>Edit</span>
              </button>
            </div>
          </section>

          {/* Combined Compact Toolbar: Result Count + Sort + Filters + Map */}
          <div
            aria-label="Ride results toolbar"
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <p className="text-[13.5px] font-semibold text-[var(--rahi-fg-muted)]">
              {query.isLoading
                ? 'Searching rides...'
                : `${items.length} ${items.length === 1 ? 'ride available' : 'rides available'}`}
            </p>

            <div className="flex items-center gap-1.5">
              {/* Compact Sort Selector */}
              <div className="relative inline-flex items-center">
                <ArrowUpDown
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 text-[#4C1D95] dark:text-[#DDD6FE]"
                />
                <select
                  aria-label="Sort rides"
                  value={filters.sortBy}
                  onChange={(e) =>
                    updateFilters({ sortBy: e.target.value as typeof filters.sortBy })
                  }
                  className="h-9 appearance-none rounded-[10px] border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] pl-7 pr-3 text-[13px] font-semibold text-[var(--rahi-fg)] focus:border-[#7C3AED] focus:outline-none cursor-pointer"
                >
                  {RIDE_SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Compact Filters Button */}
              <button
                type="button"
                onClick={() => setFilterOpen(true)}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-semibold transition-colors cursor-pointer',
                  rideActiveFilterCount > 0
                    ? 'border-[#DDD6FE] bg-[#F5F3FF] text-[#4C1D95] dark:border-[#7C3AED]/45 dark:bg-[#4C1D95]/30 dark:text-[#DDD6FE]'
                    : 'border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)]',
                )}
              >
                <SlidersHorizontal size={14} />
                <span>Filters</span>
                {rideActiveFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#4C1D95] px-1 text-[10.5px] font-bold text-white">
                    {rideActiveFilterCount}
                  </span>
                )}
              </button>

              {/* Map / List Toggle */}
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
                style={
                  viewMode === 'map'
                    ? { backgroundImage: 'var(--raahi-ride-gradient)' }
                    : undefined
                }
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-semibold transition-colors cursor-pointer',
                  viewMode === 'map'
                    ? 'border-transparent bg-[#4C1D95] text-white'
                    : 'border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)]',
                )}
              >
                {viewMode === 'list' ? <MapIcon size={14} /> : <ListBullets className="h-4 w-4" />}
                <span>{viewMode === 'list' ? 'Map' : 'List'}</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <SearchInput
                placeholder={getSearchPlaceholder(activeCategory)}
                value={filters.query}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
                onChange={(e) => updateFilters({ query: e.target.value })}
                onClear={() =>
                  updateFilters({
                    query: '',
                    stayArea: '',
                    rideOrigin: '',
                    rideDestination: '',
                    foodSource: undefined,
                    foodSourceTag: undefined,
                    propertyTypes: undefined,
                  })
                }
              />
              {searchFocused && suggestions.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="Search suggestions"
                  className="absolute left-0 right-0 top-12 z-40 max-h-48 overflow-y-auto rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] py-1 shadow-lg"
                >
                  {suggestions.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          updateFilters({ query: s });
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13.5px] font-medium text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer"
                      >
                        <span>{s}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Button variant="secondary" onClick={() => setFilterOpen(true)}>
              <Funnel className="h-4 w-4" />
              Filters
            </Button>
          </div>

          {/* Quick Category Filter Chips (Food & Stay) */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <FilterChip
              label="Verified only"
              selected={filters.verifiedOnly}
              activeClassName={categoryTheme?.tintPillClass}
              onClick={() => updateFilters({ verifiedOnly: !filters.verifiedOnly })}
            />
            {activeCategory === 'food' && (
              <>
                {foodSourceLabel && (
                  <button
                    type="button"
                    onClick={() =>
                      updateFilters({ foodSourceTag: undefined, foodSource: undefined })
                    }
                    className={cn(
                      'inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-3 text-[13px] font-semibold cursor-pointer',
                      categoryTheme?.tintPillClass,
                    )}
                  >
                    <span>{foodSourceLabel}</span>
                    <X size={13} />
                  </button>
                )}
                <FilterChip
                  label="Vegetarian"
                  selected={filters.dietary === 'veg'}
                  activeClassName={categoryTheme?.tintPillClass}
                  onClick={() =>
                    updateFilters({ dietary: filters.dietary === 'veg' ? undefined : 'veg' })
                  }
                />
                <FilterChip
                  label="Local Delivery"
                  selected={filters.fulfillment === 'local_delivery'}
                  activeClassName={categoryTheme?.tintPillClass}
                  onClick={() =>
                    updateFilters({
                      fulfillment:
                        filters.fulfillment === 'local_delivery' ? undefined : 'local_delivery',
                    })
                  }
                />
                <FilterChip
                  label="Under ₹100"
                  selected={filters.maxPriceMinor === 10000}
                  activeClassName={categoryTheme?.tintPillClass}
                  onClick={() =>
                    updateFilters({
                      maxPriceMinor: filters.maxPriceMinor === 10000 ? undefined : 10000,
                    })
                  }
                />
              </>
            )}
            {activeCategory === 'stay' && (
              <>
                {(filters.propertyType || (filters.propertyTypes && filters.propertyTypes.length > 0)) && (
                  <button
                    type="button"
                    onClick={() =>
                      updateFilters({ propertyType: undefined, propertyTypes: undefined })
                    }
                    className={cn(
                      'inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-3 text-[13px] font-semibold cursor-pointer capitalize',
                      categoryTheme?.tintPillClass,
                    )}
                  >
                    <span>
                      {(filters.propertyType || filters.propertyTypes?.[0] || '').replace('_', ' ')}
                    </span>
                    <X size={13} />
                  </button>
                )}
                {filters.stayArea && (
                  <button
                    type="button"
                    onClick={() => updateFilters({ stayArea: '' })}
                    className={cn(
                      'inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-3 text-[13px] font-semibold cursor-pointer',
                      categoryTheme?.tintPillClass,
                    )}
                  >
                    <span>In {filters.stayArea}</span>
                    <X size={13} />
                  </button>
                )}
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
                  onClick={() =>
                    updateFilters({ amenity: filters.amenity === 'Wi-Fi' ? undefined : 'Wi-Fi' })
                  }
                />
              </>
            )}
          </div>
        </>
      )}

      {query.isLoading ? (
        <div
          className={
            isRideSearch || isPhoneFrame
              ? 'grid gap-3 grid-cols-1'
              : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
          }
        >
          <SkeletonLoader className="h-44 rounded-[16px]" />
          <SkeletonLoader className="h-44 rounded-[16px]" />
        </div>
      ) : query.isError ? (
        <ErrorState
          description={query.error instanceof Error ? query.error.message : 'Unable to fetch listings.'}
          onRetry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        isRideSearch ? (
          <div className="space-y-3">
            <EmptyState
              title="No matching rides found"
              description="Try editing your destination, date, or widening your search radius."
              actionLabel="Reset Filters"
              onAction={() => {
                resetFilters();
                setSearchRadiusKm(25);
              }}
            />
            <div className="flex justify-center">
              <Button variant="secondary" category="ride" onClick={handleSaveAlert}>
                <BellRinging className="h-4 w-4 text-[#7C3AED]" />
                Save Alert for This Route
              </Button>
            </div>
          </div>
        ) : (
          <EmptyState
            title="No matching listings found"
            description="Try widening your radius to 25 km or clearing active filters."
            actionLabel="Reset Filters"
            onAction={() => {
              resetFilters();
              setSearchRadiusKm(25);
            }}
          />
        )
      ) : viewMode === 'map' ? (
        <DiscoveryMap items={items} radiusKm={searchRadiusKm} />
      ) : (
        <div
          className={
            isRideSearch
              ? 'grid grid-cols-1 gap-3 pb-4'
              : cardLayout === 'single'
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
              layout={
                isRideSearch
                  ? 'rideHorizontal'
                  : cardLayout === 'double'
                    ? 'grid2'
                    : item.listing.category === 'ride'
                      ? 'rideFull'
                      : 'vertical'
              }
            />
          ))}

          {isRideSearch &&
            taxiServices
              .filter((t) => t.isAvailable)
              .map((taxi) => (
                <TaxiServiceCard
                  key={taxi.id}
                  taxi={taxi}
                  onRequestRide={(item) => setSelectedTaxiForRequest(item)}
                />
              ))}
        </div>
      )}

      {/* Ride Edit Search BottomSheet */}
      <BottomSheet
        open={editSearchOpen}
        onOpenChange={setEditSearchOpen}
        title="Edit ride search"
        description="Update route, travel date, and required seats."
      >
        <div className="space-y-4">
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <TextField
                label="From"
                placeholder="e.g. Indore, Vijay Nagar"
                value={draftOrigin}
                onChange={(e) => setDraftOrigin(e.target.value)}
              />
            </div>
            <button
              type="button"
              aria-label="Swap pickup and destination"
              onClick={() => {
                const nextFrom = draftDestination || 'Bhopal';
                const nextTo = draftOrigin;
                setDraftOrigin(nextFrom);
                setDraftDestination(nextTo);
              }}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] text-[#4C1D95] hover:bg-[#F5F3FF] dark:text-[#DDD6FE] cursor-pointer"
            >
              <ArrowLeftRight size={18} />
            </button>
          </div>

          <TextField
            label="To"
            placeholder="e.g. Bhopal, Ujjain"
            value={draftDestination}
            onChange={(e) => setDraftDestination(e.target.value)}
          />

          <div className="space-y-1.5">
            <label className="block text-[14px] font-medium text-[var(--rahi-fg)]">
              Travel date
            </label>
            <DatePicker
              value={draftDate}
              onChange={(nextDate) => setDraftDate(nextDate)}
              category="ride"
              title="Select travel date"
              ariaLabel="Travel date"
              placeholder="Any date"
              availableDates={availableRideDates}
              allowClear
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-[14px] font-medium text-[var(--rahi-fg)]">
              Seats needed
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((seatOption) => {
                const active = draftSeats === seatOption;
                return (
                  <button
                    key={seatOption}
                    type="button"
                    onClick={() => setDraftSeats(seatOption)}
                    style={
                      active ? { backgroundImage: 'var(--raahi-ride-gradient)' } : undefined
                    }
                    className={cn(
                      'h-10 rounded-[10px] border text-[13.5px] font-semibold transition-colors cursor-pointer',
                      active
                        ? 'border-transparent bg-[#4C1D95] text-white'
                        : 'border-[var(--rahi-border)] bg-[var(--rahi-surface)] text-[var(--rahi-fg)] hover:bg-[#F5F3FF]',
                    )}
                  >
                    {seatOption}
                    {seatOption === 4 ? '+' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                updateFilters({
                  rideOrigin: '',
                  rideDestination: '',
                  rideDate: '',
                  minSeats: 1,
                  query: '',
                });
                setEditSearchOpen(false);
              }}
            >
              Clear
            </Button>
            <Button
              fullWidth
              category="ride"
              onClick={() => {
                updateFilters({
                  rideOrigin: draftOrigin.trim(),
                  rideDestination: draftDestination.trim(),
                  rideDate: draftDate.trim(),
                  minSeats: draftSeats,
                  query: '',
                });
                setEditSearchOpen(false);
              }}
            >
              Update Search
            </Button>
          </div>
        </div>
      </BottomSheet>

      {/* Refine Filters BottomSheet */}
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
            options={
              isRideSearch
                ? [...RIDE_SORT_OPTIONS]
                : [
                    { value: 'distance', label: 'Nearest first' },
                    { value: 'top_rated', label: 'Best rating' },
                    { value: 'price_asc', label: 'Price: Low to High' },
                    { value: 'price_desc', label: 'Price: High to Low' },
                    { value: 'newest', label: 'Newest added' },
                  ]
            }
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

          {isRideSearch && (
            <>
              <SelectField
                label="Minimum seats available"
                value={String(seatsCount)}
                onValueChange={(v) => updateFilters({ minSeats: Number(v) })}
                options={[1, 2, 3, 4].map((n) => ({
                  value: String(n),
                  label: `${n}+ ${n === 1 ? 'seat' : 'seats'}`,
                }))}
              />
              <SelectField
                label="Maximum price per seat"
                value={filters.maxPriceMinor ? String(filters.maxPriceMinor) : 'any'}
                onValueChange={(v) =>
                  updateFilters({ maxPriceMinor: v === 'any' ? undefined : Number(v) })
                }
                options={[
                  { value: 'any', label: 'Any price' },
                  { value: '15000', label: 'Up to ₹150' },
                  { value: '30000', label: 'Up to ₹300' },
                  { value: '50000', label: 'Up to ₹500' },
                ]}
              />
            </>
          )}

          {activeCategory === 'stay' && (
            <SelectField
              label="Property Type"
              value={filters.propertyType ?? 'any'}
              onValueChange={(v) =>
                updateFilters({
                  propertyType: v === 'any' ? undefined : (v as StayListing['propertyType']),
                  propertyTypes: undefined,
                })
              }
              options={[
                { value: 'any', label: 'All property types' },
                { value: 'private_room', label: 'Private Room' },
                { value: 'homestay', label: 'Homestay' },
                { value: 'guest_house', label: 'Guest House' },
                { value: 'shared_room', label: 'Shared Room' },
                { value: 'studio', label: 'Studio / 1BHK' },
              ]}
            />
          )}

          <CheckboxField
            label={isRideSearch ? 'Verified drivers only' : 'Show verified providers only'}
            checked={filters.verifiedOnly}
            onCheckedChange={(v) => updateFilters({ verifiedOnly: v })}
          />

          <div className="flex gap-2 pt-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                resetFilters();
                setSearchRadiusKm(10);
                setFilterOpen(false);
              }}
            >
              Clear all
            </Button>
            <Button
              fullWidth
              category={activeCategory}
              onClick={() => setFilterOpen(false)}
            >
              Apply
            </Button>
          </div>
        </div>
      </BottomSheet>

      <TaxiRequestSheet
        open={Boolean(selectedTaxiForRequest)}
        onOpenChange={(open) => {
          if (!open) setSelectedTaxiForRequest(null);
        }}
        taxi={selectedTaxiForRequest}
      />
    </div>
  );
}
