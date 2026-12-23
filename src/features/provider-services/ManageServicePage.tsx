import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  BarChart3,
  Bookmark,
  ChevronRight,
  CreditCard,
  Eye,
  KeyRound,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { ListingStatus } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { TextField } from '@/components/ui/Input';
import { ErrorState, SkeletonLoader, StatusIndicator } from '@/components/ui/Feedback';
import { BottomSheet, ModalDialog } from '@/components/ui/Overlay';
import { PROVIDER_PLANS } from './providerPlans';
import { cn } from '@/utils/cn';

function AvailabilityCalendarClockSvg({
  accentHex,
  reducedMotion,
  active,
}: {
  accentHex: string;
  reducedMotion: boolean;
  active: boolean;
}) {
  return (
    <svg viewBox="0 0 88 72" fill="none" className="h-[64px] w-[78px] shrink-0" aria-hidden="true">
      {/* Calendar Card Base */}
      <rect x="6" y="10" width="54" height="50" rx="11" fill="#FFFFFF" />
      <path d="M6 21C6 14.9249 10.9249 10 17 10H49C55.0751 10 60 14.9249 60 21V25H6V21Z" fill={accentHex} fillOpacity="0.18" />
      {/* Binding Rings */}
      <rect x="19" y="5" width="4" height="9" rx="2" fill={accentHex} />
      <rect x="43" y="5" width="4" height="9" rx="2" fill={accentHex} />
      {/* Minimal Date Grid Dots */}
      <circle cx="19" cy="34" r="3" fill="#E2E8F0" />
      <circle cx="31" cy="34" r="3" fill={accentHex} />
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
        <circle cx="62" cy="46" r="15.5" fill={accentHex} />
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

const MODULE_SOFT_BG = {
  food: 'bg-[#EFF6FF]',
  ride: 'bg-[#F5F3FF]',
  stay: 'bg-[#FDF2F8]',
} as const;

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
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Manage Service" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
          <SkeletonLoader className="h-44 rounded-[18px]" />
          <SkeletonLoader className="h-48 rounded-[18px]" />
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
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

  const { listing } = query.data;
  const theme = SERVICE_THEMES[listing.category];
  const plan = PROVIDER_PLANS[listing.category];
  const isPaused = listing.status === 'paused';
  const needsPayment = listing.status === 'draft';
  const isExpired = listing.status === 'expired';
  const formattedPlanFee = formatCurrencyMinor(plan.priceMinor, 'INR', language);
  const formattedEditFee = formatCurrencyMinor(plan.paidEditFeeMinor, 'INR', language);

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
    setBusyAction(true);
    try {
      await rahiService.deleteListing(listing.id);
      await queryClient.invalidateQueries();
      addToast({ title: 'Service deleted', variant: 'default' });
      navigate('/provider/services', { replace: true });
    } finally {
      setBusyAction(false);
    }
  };

  const statItems = [
    { label: 'Views', value: listing.viewCount, icon: Eye },
    { label: 'Unlocks', value: listing.unlockCount, icon: KeyRound },
    { label: 'Saves', value: listing.saveCount, icon: Bookmark },
  ];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-16">
      <AppHeader variant="internal" title="Manage Service" backTo="/provider/services" />

      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-5">
        {/* 1. Compact Service Summary + Tinted Stats */}
        <section
          aria-label="Service summary"
          className="rounded-[18px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-4"
        >
          <div className="flex items-center gap-3.5">
            <img
              src={listing.images[0]}
              alt={listing.title}
              className="h-[84px] w-[84px] shrink-0 rounded-[14px] object-cover bg-[#F1F5F9]"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="truncate text-[18px] leading-[24px] font-bold text-[#111827]">
                  {listing.title}
                </h2>
                <StatusIndicator status={listing.status} />
              </div>
              <p className="text-[20px] leading-[26px] font-bold text-[#111827] tabular-nums">
                {formatCurrencyMinor(listing.priceMinor, listing.currency, language)}
              </p>
              <p className="text-[14px] font-medium text-[#475569]">
                Expires {formatDateTime(listing.expiresAt, 'dd MMM yyyy', language)}
              </p>
            </div>
          </div>

          {listing.rejectionReason && (
            <div className="rounded-[12px] bg-[#FEE2E2] p-3 text-[14px] font-medium text-[#991B1B]">
              Reviewer note: {listing.rejectionReason}
            </div>
          )}

          {/* Tinted Statistics Container */}
          <div className="grid grid-cols-3 gap-2 rounded-[14px] bg-[#F8FAFC] px-2 py-3 text-center">
            {statItems.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="space-y-1">
                  <p className="text-[21px] leading-[26px] font-bold text-[#111827] tabular-nums">
                    {stat.value}
                  </p>
                  <div className="inline-flex items-center justify-center gap-1 text-[14px] font-medium text-[#475569]">
                    <Icon size={14} strokeWidth={1.85} className="text-[#475569]" />
                    <span>{stat.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Contextual CTA for Draft / Expired */}
        {needsPayment && (
          <Button
            fullWidth
            size="lg"
            style={{ backgroundColor: theme.primaryHex, color: '#FFFFFF' }}
            onClick={() => navigate(`/provider/checkout/${listing.id}`)}
            className="min-h-[52px]"
          >
            <CreditCard size={18} className="mr-2" />
            Pay & Publish Service
          </Button>
        )}

        {isExpired && (
          <Button
            fullWidth
            size="lg"
            style={{ backgroundColor: theme.primaryHex, color: '#FFFFFF' }}
            onClick={() => setRenewConfirmOpen(true)}
            className="min-h-[52px]"
          >
            <RefreshCw size={18} className="mr-2" />
            Renew Listing
          </Button>
        )}

        {/* 2. Quick Actions — Asymmetric Featured Card + 3 Compact Tiles */}
        <section aria-labelledby="quick-actions-heading" className="space-y-3">
          <h2
            id="quick-actions-heading"
            className="text-[18px] leading-[24px] font-bold text-[#111827]"
          >
            Quick Actions
          </h2>

          {/* Full-Width Featured Availability Card */}
          <motion.button
            type="button"
            whileTap={reducedMotion ? undefined : { scale: 0.985 }}
            transition={{ duration: 0.14 }}
            onMouseEnter={() => setAvailHovered(true)}
            onMouseLeave={() => setAvailHovered(false)}
            onClick={() => setAvailSheetOpen(true)}
            className={cn(
              'flex w-full items-center justify-between gap-3 rounded-[18px] px-4 py-3.5 text-left shadow-[var(--rahi-shadow-card)] transition-shadow hover:shadow-[var(--rahi-shadow-md)] cursor-pointer',
              MODULE_SOFT_BG[listing.category],
            )}
          >
            <div className="min-w-0 space-y-1">
              <p className="text-[16px] leading-[22px] font-semibold text-[#111827]">
                Availability
              </p>
              <p className="text-[14px] leading-[20px] font-medium text-[#475569]">
                Update slots & timings · Free
              </p>
            </div>
            <AvailabilityCalendarClockSvg
              accentHex={theme.primaryHex}
              reducedMotion={reducedMotion}
              active={availHovered || availSheetOpen}
            />
          </motion.button>

          {/* Three Equal-Width Centered Tiles */}
          <div className="grid grid-cols-3 gap-3">
            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.14 }}
              onClick={() => setEditConfirmOpen(true)}
              className="flex flex-col items-center justify-center gap-2.5 rounded-[16px] bg-white px-2.5 py-4 text-center shadow-[var(--rahi-shadow-card)] transition-shadow hover:shadow-[var(--rahi-shadow-md)] cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F5F6F8] text-[#111827]">
                <Pencil size={20} strokeWidth={1.85} />
              </span>
              <span className="text-[14.5px] font-medium text-[#111827]">Edit</span>
            </motion.button>

            <motion.div
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.14 }}
            >
              <Link
                to={`/provider/services/${listing.id}/preview`}
                className="flex h-full flex-col items-center justify-center gap-2.5 rounded-[16px] bg-white px-2.5 py-4 text-center shadow-[var(--rahi-shadow-card)] transition-shadow hover:shadow-[var(--rahi-shadow-md)]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F5F6F8] text-[#111827]">
                  <Eye size={20} strokeWidth={1.85} />
                </span>
                <span className="text-[14.5px] font-medium text-[#111827]">Preview</span>
              </Link>
            </motion.div>

            <motion.div
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              transition={{ duration: 0.14 }}
            >
              <Link
                to={`/provider/services/${listing.id}/analytics`}
                className="flex h-full flex-col items-center justify-center gap-2.5 rounded-[16px] bg-white px-2.5 py-4 text-center shadow-[var(--rahi-shadow-card)] transition-shadow hover:shadow-[var(--rahi-shadow-md)]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F5F6F8] text-[#111827]">
                  <BarChart3 size={20} strokeWidth={1.85} />
                </span>
                <span className="text-[14.5px] font-medium text-[#111827]">Performance</span>
              </Link>
            </motion.div>
          </div>
        </section>

        {/* 3. Listing Settings */}
        <section aria-labelledby="listing-settings-heading" className="space-y-3">
          <h2
            id="listing-settings-heading"
            className="text-[18px] leading-[24px] font-bold text-[#111827]"
          >
            Listing Settings
          </h2>

          <div className="overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)] divide-y divide-[#F1F5F9]">
            {!needsPayment && (
              <button
                type="button"
                onClick={() => setRenewConfirmOpen(true)}
                className="flex min-h-[54px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC] cursor-pointer"
              >
                <span className="flex items-center gap-3 text-[15.5px] font-medium text-[#111827]">
                  <RefreshCw size={20} strokeWidth={1.85} className="text-[#374151]" />
                  Renew Listing
                </span>
                <ChevronRight size={18} className="text-[#94A3B8]" />
              </button>
            )}

            {(listing.status === 'active' || isPaused) && (
              <button
                type="button"
                onClick={() => setPauseModalOpen(true)}
                className="flex min-h-[54px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC] cursor-pointer"
              >
                <span className="flex items-center gap-3 text-[15.5px] font-medium text-[#111827]">
                  {isPaused ? (
                    <Play size={20} strokeWidth={1.85} className="text-[#374151]" />
                  ) : (
                    <Pause size={20} strokeWidth={1.85} className="text-[#374151]" />
                  )}
                  {isPaused ? 'Resume Service' : 'Pause Service'}
                </span>
                <ChevronRight size={18} className="text-[#94A3B8]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="flex min-h-[54px] w-full items-center justify-between px-4 py-3 text-left text-[#DC2626] transition-colors hover:bg-[#FEF2F2] cursor-pointer"
            >
              <span className="flex items-center gap-3 text-[15.5px] font-medium text-[#DC2626]">
                <Trash2 size={20} strokeWidth={1.85} className="text-[#DC2626]" />
                Delete Service
              </span>
              <ChevronRight size={18} className="text-[#DC2626]/60" />
            </button>
          </div>
        </section>
      </div>

      {/* Quick Module-Specific Availability Bottom Sheet (Free) */}
      <BottomSheet
        open={availSheetOpen}
        onOpenChange={setAvailSheetOpen}
        title="Update Availability"
      >
        <div className="space-y-4">
          <p className="text-[14px] font-medium text-[#15803D]">
            Free anytime · Changes apply right away
          </p>

          <div className="space-y-2">
            <p className="text-[14px] font-medium text-[#111827]">Status</p>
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
                      : 'bg-[#F5F6F8] text-[#475569] hover:text-[#111827]',
                  )}
                  style={availStatus === opt.id ? { backgroundColor: theme.primaryHex } : undefined}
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
            loading={busyAction}
            onClick={() => void handleSaveAvailability()}
            style={{ backgroundColor: theme.primaryHex, color: '#FFFFFF' }}
            className="min-h-[50px]"
          >
            Save Availability
          </Button>
        </div>
      </BottomSheet>

      {/* Edit Pricing Transparency Modal */}
      <ModalDialog
        open={editConfirmOpen}
        onOpenChange={setEditConfirmOpen}
        title="Edit service details"
        description={`Availability updates are free. Editing title, price, or location applies a ${formattedEditFee} major edit fee.`}
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setEditConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            fullWidth
            style={{ backgroundColor: theme.primaryHex, color: '#FFFFFF' }}
            onClick={() => {
              setEditConfirmOpen(false);
              navigate(`/provider/services/${listing.id}/edit`);
            }}
          >
            Continue to Edit
          </Button>
        </div>
      </ModalDialog>

      {/* Renew Pricing Transparency Modal */}
      <ModalDialog
        open={renewConfirmOpen}
        onOpenChange={setRenewConfirmOpen}
        title="Renew listing"
        description={`Renewing extends validity by ${plan.validityDays} days for ${formattedPlanFee}.`}
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setRenewConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            fullWidth
            style={{ backgroundColor: theme.primaryHex, color: '#FFFFFF' }}
            onClick={() => {
              setRenewConfirmOpen(false);
              navigate(`/provider/checkout/${listing.id}?action=renew`);
            }}
          >
            Pay {formattedPlanFee}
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
          <Button fullWidth loading={busyAction} onClick={() => void handleTogglePause()}>
            {isPaused ? 'Resume' : 'Pause'}
          </Button>
        </div>
      </ModalDialog>

      {/* Delete Confirmation */}
      <ModalDialog
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        title="Delete service?"
        description="This permanently removes the listing. Payment receipts remain in Payment History."
      >
        <div className="flex gap-3 pt-2">
          <Button variant="secondary" fullWidth onClick={() => setDeleteModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            fullWidth
            loading={busyAction}
            onClick={() => void handleDelete()}
          >
            Delete Service
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
