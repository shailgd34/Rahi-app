import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  BarChart3,
  Bookmark,
  CalendarCheck,
  Car,
  ChevronRight,
  Eye,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import type { BookingStatus, Listing, ListingStatus, ServiceCategory } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useBusinessOpsStore, type HotelRoomUnit } from '@/stores/useBusinessOpsStore';
import { StayHotelGridAndCalendar } from '@/features/business-portal/StayHotelGridAndCalendar';
import { TaxiDispatchPanel } from '@/features/providers/TaxiDispatchPanel';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { GradientIcon } from '@/components/ui/GradientIcon';
import { DatePicker } from '@/components/ui/DatePicker';
import { TextField } from '@/components/ui/Input';
import { ErrorState, SkeletonLoader, StatusIndicator } from '@/components/ui/Feedback';
import { BottomSheet, ModalDialog } from '@/components/ui/Overlay';
import { PROVIDER_PLANS } from './providerPlans';
import { cn } from '@/utils/cn';

function AvailabilityCalendarClockSvg({
  category,
  reducedMotion,
  active,
}: {
  category: ServiceCategory;
  reducedMotion: boolean;
  active: boolean;
}) {
  const theme = SERVICE_THEMES[category];
  const gradId = `avail-clock-${category}`;
  return (
    <svg viewBox="0 0 88 72" fill="none" className="h-[60px] w-[74px] shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="46" y1="30" x2="78" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={theme.lightHex} />
          <stop offset="100%" stopColor={theme.primaryHex} />
        </linearGradient>
      </defs>
      {/* Calendar Card Base */}
      <rect x="6" y="10" width="54" height="50" rx="11" fill="#FFFFFF" />
      <path
        d="M6 21C6 14.9249 10.9249 10 17 10H49C55.0751 10 60 14.9249 60 21V25H6V21Z"
        fill={theme.lightHex}
        fillOpacity="0.2"
      />
      <rect x="19" y="5" width="4" height="9" rx="2" fill={theme.primaryHex} />
      <rect x="43" y="5" width="4" height="9" rx="2" fill={theme.primaryHex} />
      <circle cx="19" cy="34" r="3" fill="#E2E8F0" />
      <circle cx="31" cy="34" r="3" fill={theme.lightHex} />
      <circle cx="43" cy="34" r="3" fill="#E2E8F0" />
      <circle cx="19" cy="46" r="3" fill="#E2E8F0" />
      <circle cx="31" cy="46" r="3" fill="#E2E8F0" />

      {/* Foreground Animated Clock Badge */}
      <motion.g
        initial={false}
        animate={reducedMotion ? undefined : active ? { rotate: 12, scale: 1.05 } : { rotate: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: '62px 46px' }}
      >
        <circle cx="62" cy="46" r="18" fill="#FFFFFF" />
        <circle cx="62" cy="46" r="15.5" fill={`url(#${gradId})`} />
        <motion.path
          d="M62 37.5V46L67.5 49"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.g>
    </svg>
  );
}

const MODULE_BANNER_CLASS: Record<ServiceCategory, string> = {
  food: 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/25',
  ride: 'bg-[#F5F3FF] dark:bg-[#4C1D95]/30',
  stay: 'bg-[#FFF1F2] dark:bg-[#BE185D]/25',
};

const MODULE_TILE_ICON_BG: Record<ServiceCategory, string> = {
  food: 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/25',
  ride: 'bg-[#F5F3FF] dark:bg-[#4C1D95]/30',
  stay: 'bg-[#FFF1F2] dark:bg-[#BE185D]/25',
};

const AVAILABILITY_SUBTITLE: Record<ServiceCategory, string> = {
  food: 'Manage servings, dates and timings',
  ride: 'Manage seats, departure date and timing',
  stay: 'Manage room availability and move-in dates',
};

function getPriceUnit(listing: Listing): string {
  if (listing.category === 'food') return '/plate';
  if (listing.category === 'ride') return '/seat';
  return listing.billingPeriod === 'night' ? '/night' : '/month';
}

interface ManageServicePageProps {
  exportModal?: 'availability' | 'edit' | 'renew' | 'pause' | 'delete';
}

export function ManageServicePage({ exportModal }: ManageServicePageProps = {}) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const addToast = useUIStore((s) => s.addToast);

  const [availHovered, setAvailHovered] = useState(false);
  const [availSheetOpen, setAvailSheetOpen] = useState(exportModal === 'availability');
  const [editConfirmOpen, setEditConfirmOpen] = useState(exportModal === 'edit');
  const [renewConfirmOpen, setRenewConfirmOpen] = useState(exportModal === 'renew');
  const [pauseModalOpen, setPauseModalOpen] = useState(exportModal === 'pause');
  const [deleteModalOpen, setDeleteModalOpen] = useState(exportModal === 'delete');
  const [busyAction, setBusyAction] = useState(false);
  const [stayScopeMode, setStayScopeMode] = useState<'room_type' | 'property'>('room_type');
  const { soldOutListingIds, toggleSoldOutListing } = useBusinessOpsStore();

  // Module-specific quick availability state
  const [availStatus, setAvailStatus] = useState<ListingStatus>('active');
  const [foodQuantity, setFoodQuantity] = useState('10');
  const [foodDate, setFoodDate] = useState(new Date().toISOString().slice(0, 10));
  const [foodFromTime, setFoodFromTime] = useState('11:30 AM');
  const [foodUntilTime, setFoodUntilTime] = useState('2:30 PM');
  const [rideSeats, setRideSeats] = useState('3');
  const [rideTime, setRideTime] = useState('08:00');
  const [stayDate, setStayDate] = useState(new Date().toISOString().slice(0, 10));

  const query = useQuery({
    queryKey: ['provider-manage-service', id, currentUser?.id],
    queryFn: () =>
      id
        ? rahiService.getListingDetail(id, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(id),
  });

  const providerId = query.data?.provider?.id;
  const bookingsQuery = useQuery({
    queryKey: ['provider-listing-bookings', providerId],
    queryFn: () => (providerId ? rahiService.listProviderBookings(providerId) : []),
    enabled: Boolean(providerId),
  });

  const currentListing = query.data?.listing;
  const fallbackHotelRooms = useMemo<HotelRoomUnit[]>(() => {
    if (!currentListing || currentListing.category !== 'stay') return [];
    const propId = currentListing.propertyId || currentListing.id;
    const total = Math.max(1, currentListing.totalRooms ?? 2);
    const nums =
      currentListing.roomNumbers && currentListing.roomNumbers.length > 0
        ? currentListing.roomNumbers
        : Array.from({ length: total }, (_, idx) => String(101 + idx));
    const maintSet = new Set(currentListing.maintenanceRoomNumbers ?? []);
    return nums.map((num, idx) => ({
      id: `${currentListing.id}-rm-${num}`,
      propertyId: propId,
      propertyName: currentListing.propertyBusinessName || currentListing.title,
      roomNumber: num,
      floor: Math.max(1, Math.floor(Number(num) / 100) || 1),
      roomType: currentListing.roomTypeName || currentListing.title,
      pricePerNightRupees: Math.round(currentListing.priceMinor / 100),
      maxGuests: (currentListing.maxAdults ?? 2) + (currentListing.maxChildren ?? 0),
      facilities: currentListing.amenities.slice(0, 4),
      status: maintSet.has(num) ? 'maintenance' : idx === 0 && (currentListing.availableRooms ?? total) < total ? 'occupied' : 'vacant',
    }));
  }, [currentListing]);

  useEffect(() => {
    const item = query.data?.listing;
    if (!item) return;
    setAvailStatus(item.status);
    if (item.category === 'food') {
      setFoodQuantity(String(item.availableServings));
      setFoodFromTime(item.availableFrom);
      setFoodUntilTime(item.availableUntil);
    } else if (item.category === 'ride') {
      setRideSeats(String(item.availableSeats));
      setRideTime(item.departureAt.slice(11, 16) || '08:00');
    } else if (item.category === 'stay') {
      setStayDate(item.availableFrom);
    }
  }, [query.data]);

  if (query.isLoading) {
    return (
      <div className="min-h-full bg-[var(--rahi-canvas)]">
        <AppHeader variant="internal" title="Manage Service" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
          <SkeletonLoader className="h-44 rounded-[16px]" />
          <SkeletonLoader className="h-44 rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="min-h-full bg-[var(--rahi-canvas)]">
        <AppHeader variant="internal" title="Manage Service" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl px-4 pt-6">
          <ErrorState
            description="Could not find this service."
            onRetry={() => void query.refetch()}
          />
        </div>
      </div>
    );
  }

  const { listing, provider } = query.data;
  const isVerifiedForCategory = Boolean(
    provider &&
      (provider.verificationStatus === 'approved' ||
        provider.categoryVerification[listing.category] === 'approved'),
  );
  const theme = SERVICE_THEMES[listing.category];
  const plan = PROVIDER_PLANS[listing.category];
  const isPaused = listing.status === 'paused';
  const isDraft = listing.status === 'draft';
  const isExpired = listing.status === 'expired';
  const listingBookings = (bookingsQuery.data ?? []).filter((b) => b.listingId === listing.id);
  const activeBookingsCount = listingBookings.filter(
    (b) => b.bookingStatus !== 'completed' && b.bookingStatus !== 'cancelled',
  ).length;
  const totalBookingsCount = listingBookings.length;

  const handleSaveAvailability = async () => {
    setBusyAction(true);
    try {
      await rahiService.updateListingOperationalDetails(listing.id, {
        status: availStatus,
        ...(listing.category === 'food'
          ? {
              availableServings: Math.max(0, Number(foodQuantity) || 0),
              availableFrom: foodFromTime,
              availableUntil: foodUntilTime,
            }
          : listing.category === 'ride'
            ? {
                availableSeats: Math.max(0, Number(rideSeats) || 0),
                departureAt: new Date(
                  `${listing.departureAt.slice(0, 10)}T${rideTime || '08:00'}:00`,
                ).toISOString(),
              }
            : {
                availableFrom: stayDate,
              }),
      });
      await queryClient.invalidateQueries();
      addToast({ title: 'Availability updated', variant: 'success' });
      setAvailSheetOpen(false);
    } finally {
      setBusyAction(false);
    }
  };

  const handleTogglePause = async () => {
    setBusyAction(true);
    try {
      const nextStatus = isPaused ? 'active' : 'paused';
      await rahiService.updateListingStatus(listing.id, nextStatus);
      await queryClient.invalidateQueries();
      addToast({
        title: isPaused ? 'Service resumed' : 'Service paused',
        variant: 'success',
      });
      setPauseModalOpen(false);
    } finally {
      setBusyAction(false);
    }
  };

  const handleDelete = async () => {
    if (activeBookingsCount > 0) {
      addToast({
        title: 'Cannot delete service with active bookings. Pause it instead.',
        variant: 'error',
      });
      setDeleteModalOpen(false);
      return;
    }
    setBusyAction(true);
    try {
      await rahiService.deleteListing(listing.id);
      await queryClient.invalidateQueries();
      addToast({ title: 'Service deleted', variant: 'default' });
      navigate('/provider/services', { replace: true });
    } catch (err) {
      addToast({
        title: err instanceof Error ? err.message : 'Unable to delete service',
        variant: 'error',
      });
      setDeleteModalOpen(false);
    } finally {
      setBusyAction(false);
    }
  };

  const statItems = [
    { label: 'Views', value: listing.viewCount, icon: Eye },
    { label: 'Bookings', value: totalBookingsCount, icon: CalendarCheck },
    { label: 'Saves', value: listing.saveCount, icon: Bookmark },
  ];

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-24 safe-bottom">
      <AppHeader variant="internal" title="Manage Service" backTo="/provider/services" />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-4">
        {/* 1. Compact Service Overview + Metrics */}
        <section
          aria-label="Service summary"
          className="rounded-[16px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] p-4 space-y-4"
        >
          <div className="flex items-center gap-3.5">
            <img
              src={listing.images[0]}
              alt={listing.title}
              className="h-[88px] w-[88px] shrink-0 rounded-[14px] object-cover bg-[var(--rahi-surface)]"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="truncate text-[17.5px] leading-[23px] font-semibold text-[var(--rahi-fg)]">
                  {listing.title}
                </h2>
                <StatusIndicator status={listing.status} />
              </div>

              <p className="text-[20px] leading-[26px] font-bold text-[var(--rahi-fg)] tabular-nums">
                {formatCurrencyMinor(listing.priceMinor, listing.currency, language)}
                <span className="text-[13.5px] font-medium text-[var(--rahi-fg-muted)]">
                  {getPriceUnit(listing)}
                </span>
              </p>

              {listing.expiresAt && !isDraft && (
                <p className="text-[13px] font-medium text-[var(--rahi-fg-muted)]">
                  {listing.category === 'ride'
                    ? `Departure ${formatDateTime(listing.departureAt, 'dd MMM, h:mm a', language)}`
                    : `Available until ${formatDateTime(listing.expiresAt, 'dd MMM yyyy', language)}`}
                </p>
              )}
            </div>
          </div>

          {listing.rejectionReason && (
            <div className="rounded-[12px] bg-[#FEE2E2] p-3 text-[13.5px] font-medium text-[#991B1B] dark:bg-rose-950/60 dark:text-rose-200">
              Reviewer note: {listing.rejectionReason}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-[var(--rahi-canvas)] px-2 py-3 text-center">
            {statItems.map((stat) => (
              <div key={stat.label} className="space-y-1">
                <p className="text-[20px] leading-[25px] font-bold text-[var(--rahi-fg)] tabular-nums">
                  {stat.value}
                </p>
                <div className="inline-flex items-center justify-center gap-1.5 text-[13.5px] font-medium text-[var(--rahi-fg-muted)]">
                  <GradientIcon
                    icon={stat.icon}
                    variant={listing.category}
                    size={15}
                    strokeWidth={1.9}
                  />
                  <span>{stat.label}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Contextual CTA for Draft / Expired */}
        {isDraft &&
          (isVerifiedForCategory ? (
            <Button
              fullWidth
              size="lg"
              category={listing.category}
              loading={busyAction}
              onClick={async () => {
                if (!currentUser) return;
                setBusyAction(true);
                try {
                  await rahiService.publishProviderListing(listing.id, currentUser.id);
                  await queryClient.invalidateQueries();
                  navigate(`/provider/services/${listing.id}/published`, { replace: true });
                } finally {
                  setBusyAction(false);
                }
              }}
              className="min-h-[52px]"
            >
              Publish Service
            </Button>
          ) : (
            <Button
              fullWidth
              size="lg"
              onClick={() => navigate('/provider/register?step=2')}
              className="min-h-[52px]"
            >
              Complete Verification to Publish
            </Button>
          ))}

        {isExpired && (
          <Button
            fullWidth
            size="lg"
            category={listing.category}
            onClick={() => setRenewConfirmOpen(true)}
            className="min-h-[52px]"
          >
            <RefreshCw size={18} />
            Extend Availability
          </Button>
        )}

        {/* 2. Category-Themed Availability Banner */}
        <motion.button
          type="button"
          whileTap={reducedMotion ? undefined : { scale: 0.99 }}
          transition={{ duration: 0.14 }}
          onMouseEnter={() => setAvailHovered(true)}
          onMouseLeave={() => setAvailHovered(false)}
          onClick={() => setAvailSheetOpen(true)}
          className={cn(
            'flex w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--rahi-divider)] px-4 py-3.5 text-left transition-opacity hover:opacity-95 cursor-pointer',
            MODULE_BANNER_CLASS[listing.category],
          )}
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)]">
              Availability
            </p>
            <p className="text-[13.5px] leading-[19px] font-medium text-[var(--rahi-fg-muted)]">
              {AVAILABILITY_SUBTITLE[listing.category]}
            </p>
          </div>
          <AvailabilityCalendarClockSvg
            category={listing.category}
            reducedMotion={reducedMotion}
            active={availHovered || availSheetOpen}
          />
        </motion.button>

        {/* 2b. Service-Specific Operations: Stay Rooms & Calendar / Food Menu & Orders / Ride Fleet & Requests */}
        {listing.category === 'stay' && (
          <section aria-label="Stay Room Management & Calendar" className="space-y-3">
            {listing.propertyId && listing.roomTypeName && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#FECDD3] bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-[13.5px] font-semibold text-[#0F172A] dark:text-white">
                  {listing.propertyBusinessName || 'Hotel Property'}
                </span>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setStayScopeMode('room_type')}
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-[12px] font-semibold cursor-pointer',
                      stayScopeMode === 'room_type'
                        ? 'bg-[#BE185D] text-white'
                        : 'text-[#475569] dark:text-slate-300',
                    )}
                  >
                    This Room Type
                  </button>
                  <button
                    type="button"
                    onClick={() => setStayScopeMode('property')}
                    className={cn(
                      'rounded-lg px-2.5 py-1 text-[12px] font-semibold cursor-pointer',
                      stayScopeMode === 'property'
                        ? 'bg-[#BE185D] text-white'
                        : 'text-[#475569] dark:text-slate-300',
                    )}
                  >
                    All Property Rooms
                  </button>
                </div>
              </div>
            )}

            <StayHotelGridAndCalendar
              variant="mobile"
              selectedPropertyId={listing.propertyId || listing.id}
              selectedRoomType={
                stayScopeMode === 'room_type' && listing.roomTypeName
                  ? listing.roomTypeName
                  : 'all'
              }
              strictPropertyMatch={true}
              allowCalendarToggle={true}
              isSingleRoomHomestay={
                listing.propertyType !== 'hotel' &&
                !listing.propertyId &&
                (listing.totalRooms ?? 1) <= 1
              }
              fallbackRooms={fallbackHotelRooms}
            />
          </section>
        )}

        {listing.category === 'food' && (
          <section
            aria-label="Food Menu, Orders & Availability"
            className="space-y-3 rounded-[16px] border border-[#BFDBFE] bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
                  Menu, Orders &amp; Availability
                </h2>
                <p className="text-[13.5px] text-[#475569] dark:text-slate-300">
                  {listing.kitchenOrBusinessName || 'Food Kitchen'} · {listing.availableServings} plates left
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleSoldOutListing(listing.id)}
                  className={cn(
                    'rounded-xl border px-3 py-1.5 text-[12.5px] font-semibold cursor-pointer',
                    soldOutListingIds[listing.id]
                      ? 'border-emerald-200 bg-emerald-50 text-[#15803D]'
                      : 'border-rose-200 bg-rose-50 text-[#DC2626]',
                  )}
                >
                  {soldOutListingIds[listing.id] ? 'Mark Available' : 'Sold Out'}
                </button>
                {(listing.establishmentId || (listing.foodSource && listing.foodSource !== 'homemade')) && (
                  <Link
                    to="/provider/menu"
                    style={{ backgroundImage: SERVICE_THEMES.food.gradientCss }}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[12.5px] font-semibold text-white"
                  >
                    <UtensilsCrossed size={13} /> Manage Menu
                  </Link>
                )}
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="flex items-center gap-1.5 text-[14px] font-semibold text-[#0F172A] dark:text-white">
                <ShoppingBag size={15} className="text-[#1E3A8A]" />
                Orders for this service ({listingBookings.length})
              </p>
              {listingBookings.length === 0 ? (
                <p className="text-[13.5px] text-[#64748B]">No active orders for this item yet.</p>
              ) : (
                <ul className="space-y-2">
                  {listingBookings.slice(0, 4).map((b) => (
                    <li
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 text-[13.5px] dark:border-slate-700"
                    >
                      <div>
                        <p className="font-semibold text-[#0F172A] dark:text-white">
                          {b.bookingCode} · {b.serviceSummary}
                        </p>
                        <p className="text-[12.5px] capitalize text-[#475569]">
                          {b.fulfillmentMode || 'pickup'} · {b.bookingStatus.replace(/_/g, ' ')}
                        </p>
                      </div>
                      {b.bookingStatus === 'confirmed' && currentUser && (
                        <button
                          type="button"
                          onClick={async () => {
                            await rahiService.advanceBookingStage({
                              bookingId: b.id,
                              nextStatus: 'preparing' as BookingStatus,
                              actorUserId: currentUser.id,
                            });
                            await queryClient.invalidateQueries();
                            addToast({ title: 'Order marked Preparing', variant: 'success' });
                          }}
                          style={{ backgroundImage: SERVICE_THEMES.food.gradientCss }}
                          className="rounded-lg px-2.5 py-1 text-[12px] font-semibold text-white cursor-pointer"
                        >
                          Start Preparing
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {listing.category === 'ride' && (
          <section aria-label="Vehicles, Drivers & Trip Requests" className="space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-[14px] border border-[#DDD6FE] bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                  {listing.vehicle.makeModel} ({listing.availableSeats}/{listing.totalSeats} seats)
                </p>
                <p className="text-[13px] text-[#475569] dark:text-slate-300">
                  {listing.origin.city} → {listing.destination.city}
                </p>
              </div>
              <Link
                to="/provider/account/vehicles"
                style={{ backgroundImage: SERVICE_THEMES.ride.gradientCss }}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[12.5px] font-semibold text-white"
              >
                <Car size={13} /> Vehicles &amp; Drivers
              </Link>
            </div>
            <TaxiDispatchPanel variant="desktop" />
          </section>
        )}

        {/* 3. Quick Actions — Edit, Preview, Analytics */}
        <section aria-labelledby="quick-actions-heading" className="space-y-2.5">
          <h2
            id="quick-actions-heading"
            className="text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)]"
          >
            Quick Actions
          </h2>

          <div className="grid grid-cols-3 gap-3">
            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.14 }}
              onClick={() => setEditConfirmOpen(true)}
              className="flex flex-col items-center justify-center gap-2 rounded-[14px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-2.5 py-3.5 text-center transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer"
            >
              <span
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-[12px]',
                  MODULE_TILE_ICON_BG[listing.category],
                )}
              >
                <GradientIcon icon={Pencil} variant={listing.category} size={19} strokeWidth={1.9} />
              </span>
              <span className="text-[14px] font-semibold text-[var(--rahi-fg)]">Edit</span>
            </motion.button>

            <motion.div
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.14 }}
            >
              <Link
                to={`/provider/services/${listing.id}/preview`}
                className="flex h-full flex-col items-center justify-center gap-2 rounded-[14px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-2.5 py-3.5 text-center transition-colors hover:bg-[var(--rahi-surface)]"
              >
                <span
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-[12px]',
                    MODULE_TILE_ICON_BG[listing.category],
                  )}
                >
                  <GradientIcon icon={Eye} variant={listing.category} size={19} strokeWidth={1.9} />
                </span>
                <span className="text-[14px] font-semibold text-[var(--rahi-fg)]">Preview</span>
              </Link>
            </motion.div>

            <motion.div
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.14 }}
            >
              <Link
                to={`/provider/services/${listing.id}/analytics`}
                className="flex h-full flex-col items-center justify-center gap-2 rounded-[14px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-2.5 py-3.5 text-center transition-colors hover:bg-[var(--rahi-surface)]"
              >
                <span
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-[12px]',
                    MODULE_TILE_ICON_BG[listing.category],
                  )}
                >
                  <GradientIcon
                    icon={BarChart3}
                    variant={listing.category}
                    size={19}
                    strokeWidth={1.9}
                  />
                </span>
                <span className="text-[14px] font-semibold text-[var(--rahi-fg)]">Analytics</span>
              </Link>
            </motion.div>
          </div>
        </section>

        {/* 4. Listing Settings */}
        <section aria-labelledby="listing-settings-heading" className="space-y-2.5">
          <h2
            id="listing-settings-heading"
            className="text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)]"
          >
            Listing Settings
          </h2>

          <div className="overflow-hidden rounded-[14px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] divide-y divide-[var(--rahi-divider)]">
            {!isDraft && (
              <button
                type="button"
                onClick={() => setRenewConfirmOpen(true)}
                className="flex min-h-[50px] w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-[var(--rahi-canvas)] cursor-pointer"
              >
                <span className="flex items-center gap-3 text-[15px] font-medium text-[var(--rahi-fg)]">
                  <GradientIcon
                    icon={RefreshCw}
                    variant={listing.category}
                    size={18}
                    strokeWidth={1.9}
                  />
                  Extend Availability
                </span>
                <ChevronRight size={18} className="text-[var(--rahi-fg-muted)]" />
              </button>
            )}

            {(listing.status === 'active' || isPaused) && (
              <button
                type="button"
                onClick={() => setPauseModalOpen(true)}
                className="flex min-h-[50px] w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-[var(--rahi-canvas)] cursor-pointer"
              >
                <span className="flex items-center gap-3 text-[15px] font-medium text-[var(--rahi-fg)]">
                  <GradientIcon
                    icon={isPaused ? Play : Pause}
                    variant={listing.category}
                    size={18}
                    strokeWidth={1.9}
                  />
                  {isPaused ? 'Resume Service' : 'Pause Service'}
                </span>
                <ChevronRight size={18} className="text-[var(--rahi-fg-muted)]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="flex min-h-[50px] w-full items-center justify-between px-4 py-2.5 text-left text-[#DC2626] transition-colors hover:bg-[#FEF2F2] dark:text-rose-400 dark:hover:bg-rose-950/35 cursor-pointer"
            >
              <span className="flex items-center gap-3 text-[15px] font-medium">
                <Trash2 size={18} strokeWidth={1.9} />
                Delete Service
              </span>
              <ChevronRight size={18} className="opacity-70" />
            </button>
          </div>
        </section>
      </div>

      {/* Quick Module-Specific Availability Bottom Sheet */}
      <BottomSheet
        open={availSheetOpen}
        onOpenChange={setAvailSheetOpen}
        title="Update Availability"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-[14px] font-medium text-[var(--rahi-fg)]">Status</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'active', label: 'Available' },
                  { id: 'sold_out', label: 'Sold out' },
                  { id: 'paused', label: 'Paused' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvailStatus(opt.id)}
                  className={cn(
                    'min-h-[42px] rounded-[10px] text-[14px] font-semibold cursor-pointer',
                    availStatus === opt.id
                      ? 'text-white'
                      : 'bg-[var(--rahi-surface)] text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
                  )}
                  style={
                    availStatus === opt.id
                      ? { backgroundColor: theme.primaryHex, backgroundImage: theme.gradientCss }
                      : undefined
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {listing.category === 'food' && (
            <>
              <TextField
                label="Available Quantity"
                type="number"
                min={0}
                value={foodQuantity}
                onChange={(e) => setFoodQuantity(e.target.value)}
              />
              <DatePicker
                label="Available Date"
                value={foodDate}
                onChange={setFoodDate}
                category="food"
              />
              <div className="grid grid-cols-2 gap-3">
                <TextField
                  label="From Time"
                  value={foodFromTime}
                  onChange={(e) => setFoodFromTime(e.target.value)}
                />
                <TextField
                  label="Until Time"
                  value={foodUntilTime}
                  onChange={(e) => setFoodUntilTime(e.target.value)}
                />
              </div>
            </>
          )}

          {listing.category === 'ride' && (
            <>
              <TextField
                label="Available Seats"
                type="number"
                min={0}
                max={listing.totalSeats}
                value={rideSeats}
                onChange={(e) => setRideSeats(e.target.value)}
              />
              <TextField
                label="Departure Time"
                type="time"
                value={rideTime}
                onChange={(e) => setRideTime(e.target.value)}
              />
            </>
          )}

          {listing.category === 'stay' && (
            <DatePicker
              label="Move-in / Available Date"
              value={stayDate}
              onChange={setStayDate}
              category="stay"
            />
          )}

          <Button
            fullWidth
            size="lg"
            category={listing.category}
            loading={busyAction}
            onClick={() => void handleSaveAvailability()}
            className="min-h-[50px]"
          >
            Save Availability
          </Button>
        </div>
      </BottomSheet>

      {/* Edit Modal */}
      <ModalDialog
        open={editConfirmOpen}
        onOpenChange={setEditConfirmOpen}
        title="Edit service details"
        description="Update your service title, price, location, or availability schedule anytime."
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setEditConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            fullWidth
            category={listing.category}
            onClick={() => {
              setEditConfirmOpen(false);
              navigate(`/provider/services/${listing.id}/edit`);
            }}
          >
            Continue to Edit
          </Button>
        </div>
      </ModalDialog>

      {/* Extend Availability Modal */}
      <ModalDialog
        open={renewConfirmOpen}
        onOpenChange={setRenewConfirmOpen}
        title="Extend availability"
        description={`Extend operational availability for ${plan.validityDays} more days so customers can keep booking your service.`}
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setRenewConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            fullWidth
            category={listing.category}
            loading={busyAction}
            onClick={async () => {
              if (!currentUser) return;
              setBusyAction(true);
              try {
                await rahiService.renewProviderListing(listing.id, currentUser.id);
                await queryClient.invalidateQueries();
                addToast({ title: 'Service availability extended', variant: 'success' });
                setRenewConfirmOpen(false);
              } finally {
                setBusyAction(false);
              }
            }}
          >
            Extend Availability
          </Button>
        </div>
      </ModalDialog>

      {/* Pause Confirmation */}
      <ModalDialog
        open={pauseModalOpen}
        onOpenChange={setPauseModalOpen}
        title={isPaused ? 'Resume this service?' : 'Pause this service?'}
        description={
          isPaused
            ? 'Customers nearby will be able to find your service again.'
            : 'Hidden from customer search until you resume it.'
        }
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setPauseModalOpen(false)}>
            Cancel
          </Button>
          <Button
            fullWidth
            category={listing.category}
            loading={busyAction}
            onClick={() => void handleTogglePause()}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </Button>
        </div>
      </ModalDialog>

      {/* Delete Confirmation (blocks active bookings cleanly) */}
      <ModalDialog
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        title={activeBookingsCount > 0 ? 'Active bookings found' : 'Delete service?'}
        description={
          activeBookingsCount > 0
            ? `This service has ${activeBookingsCount} active booking${activeBookingsCount === 1 ? '' : 's'}. Complete or pause the service instead of deleting it.`
            : 'This permanently removes the listing. Payment receipts remain in Payment History.'
        }
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setDeleteModalOpen(false)}>
            Cancel
          </Button>
          {activeBookingsCount > 0 ? (
            <Button
              fullWidth
              category={listing.category}
              loading={busyAction}
              onClick={async () => {
                setDeleteModalOpen(false);
                if (!isPaused) {
                  setPauseModalOpen(true);
                }
              }}
            >
              Pause Instead
            </Button>
          ) : (
            <Button
              variant="destructive"
              fullWidth
              loading={busyAction}
              onClick={() => void handleDelete()}
            >
              Delete Service
            </Button>
          )}
        </div>
      </ModalDialog>
    </div>
  );
}
