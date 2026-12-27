import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BedDouble,
  CalendarCheck,
  Car,
  ChevronRight,
  Eye,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Store,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import type { Listing, ListingStatus, ServiceCategory } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { useBusinessOpsStore } from '@/stores/useBusinessOpsStore';
import { useProviderWorkspace } from '@/features/business-portal/ProviderWorkspaceContext';
import { StayHotelGridAndCalendar } from '@/features/business-portal/StayHotelGridAndCalendar';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { formatCurrencyMinor } from '@/utils/format';
import { getFoodDisplayPriceRange } from '@/utils/pricing';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { SkeletonLoader, StatusIndicator } from '@/components/ui/Feedback';
import { BottomSheet, ModalDialog } from '@/components/ui/Overlay';
import { SAMPLE_PROVIDER_LISTINGS } from './sampleProviderListings';
import { cn } from '@/utils/cn';

type CategoryFilter = ServiceCategory | 'all';

const STATUS_TABS: Array<{ id: ListingStatus | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'pending_review', label: 'Under Review' },
  { id: 'draft', label: 'Drafts' },
  { id: 'paused', label: 'Paused' },
];

const ORDERED_CATEGORIES: ServiceCategory[] = ['food', 'ride', 'stay'];

function formatPriceWithUnit(item: Listing, language: 'en' | 'hi'): string {
  if (item.category === 'food') {
    const range = getFoodDisplayPriceRange(item);
    const formatted = formatCurrencyMinor(range.minMinor, item.currency, language);
    return `${range.hasDifferentPrices ? 'From ' : ''}${formatted}/plate`;
  }
  const formatted = formatCurrencyMinor(item.priceMinor, item.currency, language);
  if (item.category === 'ride') return `${formatted}/seat`;
  if (item.category === 'stay') return `${formatted}/${item.billingPeriod || 'night'}`;
  return formatted;
}

function getBusinessSubtitle(item: Listing): string | null {
  if (item.category === 'food') {
    return item.kitchenOrBusinessName || (item.foodSource === 'homemade' ? 'Homemade Kitchen' : null);
  }
  if (item.category === 'stay') {
    return item.propertyBusinessName || item.propertyType.replace(/_/g, ' ');
  }
  if (item.category === 'ride') {
    return `${item.vehicle.makeModel} · ${item.origin.city} → ${item.destination.city}`;
  }
  return null;
}

function getAvailabilityText(item: Listing, soldOut: boolean): string {
  if (item.category === 'food') {
    if (soldOut || item.availableServings <= 0) return 'Sold out';
    return `${item.availableServings} ${item.availableServings === 1 ? 'plate' : 'plates'} left`;
  }
  if (item.category === 'stay') {
    const total = item.totalRooms ?? 1;
    const avail = item.availableRooms ?? total;
    return `${avail} of ${total} ${total === 1 ? 'room' : 'rooms'} available`;
  }
  return `${item.availableSeats} of ${item.totalSeats} seats left`;
}

export function ProviderListingsPage({
  exportTab = 'all',
  exportViewMode,
  exportMenuOpen = false,
  exportDeleteOpen = false,
}: {
  exportTab?: ListingStatus | 'all';
  exportViewMode?: 'populated' | 'empty';
  exportMenuOpen?: boolean;
  exportDeleteOpen?: boolean;
} = {}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const addToast = useUIStore((s) => s.addToast);
  const { isPhoneFrame } = useMobileFrame();
  const workspaceCtx = useProviderWorkspace();
  const soldOutListingIds = useBusinessOpsStore((s) => s.soldOutListingIds);

  const [tab, setTab] = useState<ListingStatus | 'all'>(exportTab);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>(() =>
    workspaceCtx?.enabledCategories && workspaceCtx.enabledCategories.length === 1
      ? workspaceCtx.enabledCategories[0]!
      : 'all',
  );
  const [roomsSheetOpen, setRoomsSheetOpen] = useState(false);
  const [menuTarget, setMenuTarget] = useState<Listing | null>(() =>
    exportMenuOpen ? SAMPLE_PROVIDER_LISTINGS[0]! : null,
  );
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(() =>
    exportDeleteOpen ? SAMPLE_PROVIDER_LISTINGS[0]! : null,
  );
  const [busy, setBusy] = useState(false);

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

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

  const bookingsQuery = useQuery({
    queryKey: ['provider-bookings', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderBookings(provider.id) : []),
    enabled: Boolean(provider),
  });

  const realListings = useMemo(() => listingsQuery.data ?? [], [listingsQuery.data]);
  const providerEstablishments = estsQuery.data ?? [];

  const bookingCountsByListing = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookingsQuery.data ?? []) {
      if (b.bookingStatus === 'cancelled') continue;
      map.set(b.listingId, (map.get(b.listingId) ?? 0) + 1);
    }
    return map;
  }, [bookingsQuery.data]);

  const baseDataset: Listing[] = useMemo(() => {
    if (exportViewMode === 'empty') return [];
    if (exportViewMode === 'populated') {
      return realListings.length > 0 ? realListings : SAMPLE_PROVIDER_LISTINGS;
    }
    return realListings;
  }, [exportViewMode, realListings]);

  // Registered / relevant categories for this provider ordered Food, Ride, Stay
  const registeredCategories = useMemo<ServiceCategory[]>(() => {
    const found = new Set<ServiceCategory>();
    for (const cat of provider?.categories ?? []) {
      found.add(cat);
    }
    for (const item of baseDataset) {
      found.add(item.category);
    }
    return ORDERED_CATEGORIES.filter((cat) => found.has(cat));
  }, [provider?.categories, baseDataset]);

  const effectiveCategory: CategoryFilter = useMemo(() => {
    if (selectedCategory === 'all') {
      return registeredCategories.length === 1 ? registeredCategories[0]! : 'all';
    }
    if (registeredCategories.length > 0 && !registeredCategories.includes(selectedCategory)) {
      return registeredCategories.length === 1 ? registeredCategories[0]! : 'all';
    }
    return selectedCategory;
  }, [selectedCategory, registeredCategories]);

  // Strict category filtering
  const categoryFiltered = useMemo(() => {
    if (effectiveCategory === 'all') return baseDataset;
    return baseDataset.filter((item) => item.category === effectiveCategory);
  }, [baseDataset, effectiveCategory]);

  // Status filter applied cleanly on categoryFiltered
  const filtered = useMemo(
    () =>
      tab === 'all'
        ? categoryFiltered
        : categoryFiltered.filter((listing) => listing.status === tab),
    [categoryFiltered, tab],
  );

  // Main My Services screen chrome (header CTA, status tabs, empty state) always stays Raahi Primary Blue
  const navTheme = SERVICE_THEMES.food;

  const handleSelectCategory = (cat: CategoryFilter) => {
    setSelectedCategory(cat);
    if (cat !== 'all' && workspaceCtx) {
      workspaceCtx.switchWorkspace(cat);
    }
  };

  const handleTogglePause = async (item: Listing) => {
    const nextStatus: ListingStatus = item.status === 'paused' ? 'active' : 'paused';
    setBusy(true);
    try {
      await rahiService.updateListingStatus(item.id, nextStatus);
      await queryClient.invalidateQueries();
      addToast({
        title: item.status === 'paused' ? 'Service resumed' : 'Service paused',
        variant: 'success',
      });
      setMenuTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await rahiService.deleteListing(deleteTarget.id);
      await queryClient.invalidateQueries();
      addToast({ title: 'Service deleted', variant: 'default' });
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const isLoading = providerQuery.isLoading || (Boolean(provider) && listingsQuery.isLoading);
  const addServiceTo =
    effectiveCategory === 'all'
      ? '/provider/services/new'
      : `/provider/services/new/${effectiveCategory}`;

  return (
    <div className={cn('min-h-full bg-[#F5F6F8] dark:bg-[var(--rahi-canvas)]', isPhoneFrame ? 'pb-28' : 'pb-12')}>
      <AppHeader
        variant="main"
        title="My Services"
        rightSlot={
          <Link
            to="/provider/services/new"
            style={{ backgroundImage: navTheme.gradientCss }}
            className="inline-flex h-9 items-center gap-1 rounded-[10px] px-3 text-[14px] font-semibold text-white"
          >
            <Plus size={16} />
            <span>Add Service</span>
          </Link>
        }
      />

      {/* Simple Category Filters: All first, then registered categories (Food, Ride, Stay) */}
      {registeredCategories.length > 0 && (
        <div className="border-b border-[#E5E7EB] bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
          <div
            role="tablist"
            aria-label="Filter services by category"
            className="mx-auto flex max-w-3xl items-center gap-2 overflow-x-auto no-scrollbar"
          >
            {registeredCategories.length > 1 && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveCategory === 'all'}
                onClick={() => handleSelectCategory('all')}
                style={
                  effectiveCategory === 'all'
                    ? { backgroundImage: SERVICE_THEMES.food.gradientCss }
                    : undefined
                }
                className={cn(
                  'shrink-0 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors cursor-pointer',
                  effectiveCategory === 'all'
                    ? 'text-white'
                    : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] dark:bg-slate-800 dark:text-slate-300',
                )}
              >
                All
              </button>
            )}

            {registeredCategories.map((cat) => {
              const active = effectiveCategory === cat;
              const catTheme = SERVICE_THEMES[cat];
              const label = cat === 'food' ? 'Food' : cat === 'ride' ? 'Ride' : 'Stay';
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectCategory(cat)}
                  style={active ? { backgroundImage: catTheme.gradientCss } : undefined}
                  className={cn(
                    'shrink-0 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors cursor-pointer',
                    active
                      ? 'text-white'
                      : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] dark:bg-slate-800 dark:text-slate-300',
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Horizontal Status Filter Tabs (Counts strictly reflect the selected category) */}
      <div className="border-b border-[#E5E7EB] bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
        <div
          role="tablist"
          aria-label="Filter services by status"
          className="mx-auto flex max-w-3xl gap-2 overflow-x-auto no-scrollbar"
        >
          {STATUS_TABS.map((item) => {
            const selected = tab === item.id;
            const count =
              item.id === 'all'
                ? categoryFiltered.length
                : categoryFiltered.filter((l) => l.status === item.id).length;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(item.id)}
                style={selected ? { backgroundImage: navTheme.gradientCss } : undefined}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors cursor-pointer',
                  selected
                    ? 'text-white'
                    : 'bg-[#F5F6F8] text-[#475569] hover:text-[#0F172A] dark:bg-slate-800 dark:text-slate-300',
                )}
              >
                <span>{item.label}</span>
                <span
                  className={cn(
                    'text-[13px] tabular-nums',
                    selected ? 'text-white/90' : 'text-[#475569] dark:text-slate-400',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 pt-3.5 space-y-3">
        {/* Category-Specific Management Shortcut (NEVER shown for unrelated categories or 'All') */}
        {effectiveCategory === 'food' && (
          <Link
            to="/provider/menu"
            className="flex items-center justify-between gap-3 rounded-[14px] border border-[#BFDBFE] bg-white p-3.5 transition-colors hover:bg-[#EFF6FF]/40 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-200">
                <UtensilsCrossed size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#0F172A] dark:text-[var(--rahi-fg)]">
                  Manage Kitchens &amp; Menus
                </p>
                <p className="truncate text-[13.5px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                  {providerEstablishments.length > 0
                    ? `${providerEstablishments.length} ${providerEstablishments.length === 1 ? 'kitchen' : 'kitchens'} · Edit categories & stock`
                    : 'Manage menu categories, pricing & plate availability'}
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-[#475569]" />
          </Link>
        )}

        {effectiveCategory === 'stay' && (
          <button
            type="button"
            onClick={() => setRoomsSheetOpen(true)}
            className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-[#FECDD3] bg-white p-3.5 text-left transition-colors hover:bg-[#FFF1F2]/40 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)] cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#FFF1F2] text-[#BE185D] dark:bg-rose-950/60 dark:text-rose-200">
                <BedDouble size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#0F172A] dark:text-[var(--rahi-fg)]">
                  Manage Rooms
                </p>
                <p className="truncate text-[13.5px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                  Update room statuses, floor occupancy &amp; reservation calendar
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-[#475569]" />
          </button>
        )}

        {effectiveCategory === 'ride' && (
          <Link
            to="/provider/account/vehicles"
            className="flex items-center justify-between gap-3 rounded-[14px] border border-[#DDD6FE] bg-white p-3.5 transition-colors hover:bg-[#F5F3FF]/40 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F5F3FF] text-[#4C1D95] dark:bg-violet-950/60 dark:text-violet-200">
                <Car size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#0F172A] dark:text-[var(--rahi-fg)]">
                  {(provider?.savedVehicles?.length ?? 0) > 0 ? 'Manage Vehicles' : 'Manage Rides'}
                </p>
                <p className="truncate text-[13.5px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                  Update vehicles, drivers, seat availability &amp; ride requests
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-[#475569]" />
          </Link>
        )}

        {isLoading ? (
          <div className="space-y-3">
            <SkeletonLoader className="h-32 rounded-[16px]" />
            <SkeletonLoader className="h-32 rounded-[16px]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex min-h-[50dvh] flex-col items-center justify-center rounded-[16px] border border-[#E5E7EB] bg-white px-6 py-10 text-center dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
            <div
              className="mb-4 flex h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: navTheme.subtleHex, color: navTheme.primaryHex }}
            >
              <Store size={32} strokeWidth={1.75} />
            </div>
            <h2 className="text-[18px] font-semibold text-[#0F172A] dark:text-white">
              {tab === 'all' ? 'No services yet' : `No ${STATUS_TABS.find((t) => t.id === tab)?.label.toLowerCase()} services`}
            </h2>
            <p className="mt-1 text-[15px] text-[#475569] dark:text-slate-300">
              {effectiveCategory === 'all'
                ? 'Add your first service to start receiving bookings.'
                : `Add a ${effectiveCategory} listing or switch category filter.`}
            </p>
            <Button
              size="lg"
              category="food"
              onClick={() => navigate(addServiceTo)}
              className="mt-5 min-h-[48px] px-6"
            >
              <Plus size={17} className="mr-1.5" />
              Add Service
            </Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {filtered.map((item) => {
              const itemTheme = SERVICE_THEMES[item.category];
              const subtitle = getBusinessSubtitle(item);
              const isSoldOut = Boolean(soldOutListingIds[item.id]);
              const availability = getAvailabilityText(item, isSoldOut);
              const bookingsCount = bookingCountsByListing.get(item.id) ?? 0;

              return (
                <li
                  key={item.id}
                  className="rounded-[16px] border border-[#E5E7EB] bg-white p-[14px] transition-colors hover:border-[#CBD5E1] dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]"
                >
                  <div className="flex items-start gap-3">
                    <Link to={`/provider/services/${item.id}`} className="shrink-0">
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        className="h-[74px] w-[74px] rounded-[12px] object-cover bg-[#F1F5F9]"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/provider/services/${item.id}`}
                          className="min-w-0 flex-1"
                        >
                          <h2 className="text-[16px] leading-[22px] font-semibold text-[#0F172A] line-clamp-2 dark:text-white">
                            {item.title}
                          </h2>
                        </Link>
                        <button
                          type="button"
                          aria-label={`More actions for ${item.title}`}
                          onClick={() => setMenuTarget(item)}
                          className="inline-flex h-8 w-8 -mr-1.5 -mt-1 shrink-0 items-center justify-center rounded-full text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <MoreVertical size={18} />
                        </button>
                      </div>

                      {subtitle && (
                        <p className="truncate text-[14px] font-normal text-[#475569] dark:text-slate-300">
                          {subtitle}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5">
                        <span className="text-[15px] font-semibold text-[#0F172A] tabular-nums dark:text-white">
                          {formatPriceWithUnit(item, language)}
                        </span>
                        <StatusIndicator status={item.status} />
                        {effectiveCategory === 'all' && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[12px] font-semibold capitalize"
                            style={{ backgroundColor: itemTheme.subtleHex, color: itemTheme.primaryHex }}
                          >
                            {item.category}
                          </span>
                        )}
                      </div>

                      <p
                        className={cn(
                          'text-[13.5px] font-medium',
                          isSoldOut ? 'text-[#DC2626]' : 'text-[#475569] dark:text-slate-300',
                        )}
                      >
                        {availability}
                      </p>
                    </div>
                  </div>

                  {/* Clean Footer Metrics & Category-Themed Manage Action */}
                  <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2.5 text-[14px] dark:border-slate-800">
                    <div className="flex items-center gap-4 text-[#475569] dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Eye size={14} />
                        {item.viewCount} views
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <CalendarCheck size={14} />
                        {bookingsCount} {bookingsCount === 1 ? 'booking' : 'bookings'}
                      </span>
                    </div>
                    <Link
                      to={`/provider/services/${item.id}`}
                      style={{ color: itemTheme.primaryHex }}
                      className="inline-flex items-center gap-0.5 font-semibold hover:underline"
                    >
                      <span>Manage</span>
                      <ChevronRight size={15} />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Manage Rooms Mobile Bottom Sheet (for Stay category) */}
      <BottomSheet
        open={roomsSheetOpen}
        onOpenChange={setRoomsSheetOpen}
        title="Manage Rooms & Status"
        description="Filter floors, tap any room to update status or assign reservations."
      >
        <StayHotelGridAndCalendar variant="mobile" />
      </BottomSheet>

      {/* Three-Dot Action Sheet */}
      <BottomSheet
        open={Boolean(menuTarget)}
        onOpenChange={(open) => !open && setMenuTarget(null)}
        title={menuTarget?.title || 'Service Actions'}
      >
        {menuTarget && (
          <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
            <button
              type="button"
              onClick={() => {
                const targetId = menuTarget.id;
                setMenuTarget(null);
                if (targetId.startsWith('sample-')) {
                  navigate(`/provider/services/${targetId}`);
                } else {
                  navigate(`/provider/services/${targetId}/edit`);
                }
              }}
              className="flex min-h-[50px] w-full items-center gap-3 px-1 text-left text-[15px] font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100 cursor-pointer"
            >
              <Pencil size={18} />
              <span>Edit Service</span>
            </button>

            {(menuTarget.status === 'active' || menuTarget.status === 'paused') && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleTogglePause(menuTarget)}
                className="flex min-h-[50px] w-full items-center gap-3 px-1 text-left text-[15px] font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100 cursor-pointer"
              >
                {menuTarget.status === 'paused' ? <Play size={18} /> : <Pause size={18} />}
                <span>{menuTarget.status === 'paused' ? 'Resume Service' : 'Pause Service'}</span>
              </button>
            )}

            {menuTarget.status !== 'draft' && (
              <button
                type="button"
                onClick={() => {
                  const targetId = menuTarget.id;
                  setMenuTarget(null);
                  navigate(`/provider/services/${targetId}/availability`);
                }}
                className="flex min-h-[50px] w-full items-center gap-3 px-1 text-left text-[15px] font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100 cursor-pointer"
              >
                <RefreshCw size={18} />
                <span>Extend Availability</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const target = menuTarget;
                setMenuTarget(null);
                setDeleteTarget(target);
              }}
              className="flex min-h-[50px] w-full items-center gap-3 px-1 text-left text-[15px] font-medium text-[#DC2626] cursor-pointer"
            >
              <Trash2 size={18} />
              <span>Delete Service</span>
            </button>
          </div>
        )}
      </BottomSheet>

      {/* Delete Confirmation */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete service?"
        description="This permanently removes the listing. Booking and payout records remain in Payment History."
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            fullWidth
            loading={busy}
            onClick={() => void handleConfirmDelete()}
          >
            Delete Service
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
