import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  BedDouble,
  Calendar,
  Car,
  KeyRound,
  MessageSquareReply,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  UtensilsCrossed,
  Wallet,
  Wrench,
} from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import type { Booking, BookingStatus, FoodListing, Listing, RideListing, StayListing } from '@/types/domain';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { getFoodDisplayPriceRange } from '@/utils/pricing';
import { cn } from '@/utils/cn';
import { useProviderWorkspace } from './ProviderWorkspaceContext';
import { TaxiDispatchPanel } from '@/features/providers/TaxiDispatchPanel';
import { useTaxiPrototypeStore } from '@/stores/useTaxiPrototypeStore';
import { useBusinessOpsStore } from '@/stores/useBusinessOpsStore';
import { StayHotelGridAndCalendar } from './StayHotelGridAndCalendar';
import {
  BusinessAccountAndReportsPanel,
  BusinessEarningsFullPanel,
} from './BusinessEarningsAndAccountPanels';

function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  primaryHex,
  subtleHex,
}: {
  label: string;
  value: string;
  sublabel: string;
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
  primaryHex: string;
  subtleHex: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[14px] font-medium text-[#475569] dark:text-slate-300">{label}</p>
          <p className="mt-1.5 text-[24px] font-semibold tracking-tight text-[#0F172A] tabular-nums dark:text-white">
            {value}
          </p>
          <p className="mt-1 text-[13.5px] text-[#64748B] dark:text-slate-400">{sublabel}</p>
        </div>
        <span
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: subtleHex }}
        >
          <Icon size={19} style={{ color: primaryHex }} />
        </span>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const tone =
    status === 'active' || status === 'completed' || status === 'settled' || status === 'checked_in'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
      : status === 'cancelled' || status === 'rejected' || status === 'paused' || status === 'reversed'
        ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60'
        : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60';
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-semibold capitalize', tone)}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

function BookingsQuickOtpModal({
  booking,
  onClose,
  onVerified,
  gradientCss,
}: {
  booking: Booking | null;
  onClose: () => void;
  onVerified: () => Promise<void>;
  gradientCss: string;
}) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const addToast = useUIStore((s) => s.addToast);
  const [otpInput, setOtpInput] = useState('');
  const [busy, setBusy] = useState(false);

  if (!booking) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !otpInput.trim()) return;
    setBusy(true);
    try {
      const res = await rahiService.verifyBookingOtp({
        bookingId: booking.id,
        otp: otpInput.trim(),
        providerUserId: currentUser.id,
      });
      if (!res.verified) {
        addToast({ title: res.message || 'Invalid OTP', variant: 'error' });
      } else {
        addToast({ title: 'OTP Verified', description: res.message, variant: 'success' });
        await onVerified();
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <h3 className="text-[17px] font-bold text-slate-900 dark:text-white">
          Verify Customer OTP
        </h3>
        <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
          {booking.bookingCode} · {booking.listingTitle}
        </p>
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          placeholder="Enter 4–6 digit OTP"
          value={otpInput}
          onChange={(e) => setOtpInput(e.target.value)}
          className="mt-4 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[15px] font-semibold tracking-widest text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-slate-200 px-4 text-[13px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !otpInput.trim()}
            style={{ backgroundImage: gradientCss }}
            className="h-10 rounded-xl px-4 text-[13px] font-semibold text-white disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Verifying...' : 'Verify OTP'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function BusinessDashboardPage() {
  const ctx = useProviderWorkspace();
  const language = usePreferencesStore((s) => s.language);
  const navigate = useNavigate();
  const hotelRooms = useBusinessOpsStore((s) => s.hotelRooms);
  const { taxiServices, rideRequests } = useTaxiPrototypeStore();

  const [otpTarget, setOtpTarget] = useState<Booking | null>(null);

  const paidNonCancelled = useMemo(
    () =>
      (ctx?.categoryBookings ?? []).filter(
        (b) => b.paymentStatus === 'paid' && b.bookingStatus !== 'cancelled',
      ),
    [ctx?.categoryBookings],
  );

  const chartBuckets = useMemo(() => {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const b of paidNonCancelled) {
      const dt = new Date(b.createdAt);
      const dayIdx = Number.isNaN(dt.getTime()) ? 0 : (dt.getDay() + 6) % 7;
      totals[dayIdx] = (totals[dayIdx] ?? 0) + b.providerEarningMinor;
    }
    const maxVal = Math.max(...totals, 10000);
    return labels.map((day, idx) => ({
      day,
      amountMinor: totals[idx] ?? 0,
      pct: Math.round(((totals[idx] ?? 0) / maxVal) * 100),
    }));
  }, [paidNonCancelled]);

  const rawSelectedEntityId = ctx?.selectedEntityId ?? 'all';
  const scopedRooms = useMemo(() => {
    if (rawSelectedEntityId === 'all' || rawSelectedEntityId === 'homestay-single') return hotelRooms;
    const match = hotelRooms.filter((r) => r.propertyId === rawSelectedEntityId);
    return match.length > 0 ? match : hotelRooms;
  }, [hotelRooms, rawSelectedEntityId]);

  if (!ctx) return null;
  const {
    activeCategory,
    workspace,
    categoryListings,
    categoryBookings,
    foodEstablishments,
    provider,
    categoryEarningsMinor,
    categoryPendingSettlementMinor,
    categoryReviews,
    refreshWorkspace,
  } = ctx;

  const activeCount = categoryListings.filter((l) => l.status === 'active').length;
  const completedCount = paidNonCancelled.filter((b) => b.bookingStatus === 'completed').length;
  const activeOrdersCount = paidNonCancelled.filter((b) => b.bookingStatus !== 'completed').length;

  const ratedReviews = categoryReviews.filter((r) => r.rating > 0);
  const avgRating =
    ratedReviews.length > 0
      ? (ratedReviews.reduce((s, r) => s + r.rating, 0) / ratedReviews.length).toFixed(1)
      : '—';

  const pendingFoodCount = paidNonCancelled.filter((b) => b.bookingStatus === 'confirmed').length;
  const preparingFoodCount = paidNonCancelled.filter((b) => b.bookingStatus === 'preparing').length;
  const readyFoodCount = paidNonCancelled.filter(
    (b) => b.bookingStatus === 'ready_for_pickup' || b.bookingStatus === 'out_for_delivery',
  ).length;
  const totalAvailablePlates = categoryListings.reduce(
    (sum, l) => sum + (l.category === 'food' ? l.availableServings : 0),
    0,
  );
  const stayVacantCount = scopedRooms.filter((r) => r.status === 'vacant').length;
  const stayOccupiedCount = scopedRooms.filter((r) => r.status === 'occupied').length;
  const stayReservedCount = scopedRooms.filter((r) => r.status === 'reserved').length;
  const stayCareCount = scopedRooms.filter((r) => r.status === 'cleaning' || r.status === 'maintenance').length;
  const stayCheckInsToday = scopedRooms.filter((r) => r.isCheckInToday).length;
  const stayCheckOutsToday = scopedRooms.filter((r) => r.isCheckOutToday).length;
  const stayOccupancyPct =
    scopedRooms.length > 0 ? Math.round(((stayOccupiedCount + stayReservedCount) / scopedRooms.length) * 100) : 0;

  const availVehiclesCount = taxiServices.filter((t) => t.isAvailable).length;
  const rideRequestsOpen = rideRequests.filter((r) => r.status === 'requested').length;
  const rideConfirmedTrips = rideRequests.filter((r) => r.status === 'paid' || r.status === 'confirmed').length;
  const rideCompletedTrips = rideRequests.filter((r) => r.status === 'completed').length + completedCount;
  const totalSeatsLeft = categoryListings.reduce(
    (sum, l) => sum + (l.category === 'ride' ? l.availableSeats : 0),
    0,
  );

  const kpis =
    activeCategory === 'food'
      ? [
          {
            label: "Today's Orders",
            value: String(paidNonCancelled.length),
            sublabel: `${pendingFoodCount} pending · ${preparingFoodCount} preparing · ${readyFoodCount} ready · ${completedCount} done`,
            icon: ShoppingBag,
          },
          {
            label: 'Active Food Items',
            value: String(activeCount),
            sublabel: `${totalAvailablePlates} available plates across ${Math.max(foodEstablishments.length, 1)} kitchen(s)`,
            icon: UtensilsCrossed,
          },
          {
            label: "Today's Food Earnings",
            value: formatCurrencyMinor(categoryEarningsMinor, 'INR', language),
            sublabel: `${formatCurrencyMinor(categoryPendingSettlementMinor, 'INR', language)} pending payout`,
            icon: Wallet,
          },
          {
            label: 'Kitchens & Rating',
            value: String(Math.max(foodEstablishments.length, categoryListings.length > 0 ? 1 : 0)),
            sublabel: `${avgRating} customer rating (${ratedReviews.length} reviews)`,
            icon: Store,
          },
        ]
      : activeCategory === 'stay'
        ? [
            {
              label: 'Rooms & Occupancy',
              value: `${scopedRooms.length} (${stayOccupancyPct}%)`,
              sublabel: `${stayVacantCount} vacant · ${stayOccupiedCount} occupied · ${stayReservedCount} reserved`,
              icon: BedDouble,
            },
            {
              label: 'Turnover & Care',
              value: `${stayCheckInsToday} in / ${stayCheckOutsToday} out`,
              sublabel: `${stayCareCount} room(s) in cleaning or maintenance`,
              icon: KeyRound,
            },
            {
              label: 'Active Reservations',
              value: String(paidNonCancelled.length),
              sublabel: `${activeOrdersCount} upcoming · ${completedCount} completed`,
              icon: Calendar,
            },
            {
              label: 'Stay Net Earnings',
              value: formatCurrencyMinor(categoryEarningsMinor, 'INR', language),
              sublabel: `${avgRating} guest rating (${ratedReviews.length})`,
              icon: Wallet,
            },
          ]
        : [
            {
              label: 'Vehicles & Fleet',
              value: `${availVehiclesCount}/${Math.max(taxiServices.length, provider?.savedVehicles?.length ?? 0)}`,
              sublabel: `${availVehiclesCount} available · ${totalSeatsLeft} seats in scheduled trips`,
              icon: Car,
            },
            {
              label: 'Active & Upcoming Trips',
              value: String(rideConfirmedTrips + activeCount),
              sublabel: `${rideRequestsOpen} new ride request(s) awaiting quote`,
              icon: Sparkles,
            },
            {
              label: 'Confirmed & Done',
              value: String(rideConfirmedTrips + rideCompletedTrips),
              sublabel: `${rideConfirmedTrips} upcoming · ${rideCompletedTrips} completed rides`,
              icon: ShoppingBag,
            },
            {
              label: 'Ride Net Earnings',
              value: formatCurrencyMinor(categoryEarningsMinor, 'INR', language),
              sublabel: `${avgRating} driver rating (${ratedReviews.length})`,
              icon: Wallet,
            },
          ];

  return (
    <div className="space-y-6">
      {/* Category KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            sublabel={kpi.sublabel}
            icon={kpi.icon}
            primaryHex={workspace.primaryHex}
            subtleHex={workspace.subtleHex}
          />
        ))}
      </div>

      {/* Empty Setup Prompt when provider has 0 listings in this workspace */}
      {categoryListings.length === 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5"
          style={{
            backgroundColor: workspace.subtleHex,
            borderColor: workspace.borderHex,
          }}
        >
          <div>
            <h2 className="text-[17px] font-bold text-slate-900">
              Start offering {workspace.shortLabel} on Raahi
            </h2>
            <p className="mt-1 text-[13px] text-slate-600">
              Create your first {workspace.shortLabel.toLowerCase()} listing to unlock live reservations, analytics, and automated settlements.
            </p>
          </div>
          <Link
            to={`/business/${activeCategory}/add`}
            style={{ backgroundImage: workspace.gradientCss }}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-[13px] font-semibold text-white"
          >
            <Plus size={16} />
            Create {workspace.shortLabel} Service
          </Link>
        </div>
      )}

      {/* Revenue & Activity Chart + Category Operations Snapshot */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold text-[#0F172A] dark:text-white">
                {workspace.shortLabel} Weekly Earnings Trend
              </h2>
              <p className="text-[14px] leading-[21px] text-[#475569] dark:text-slate-300">
                Net partner earnings after Raahi commission across {paidNonCancelled.length} paid orders
              </p>
            </div>
            <Link
              to={workspace.navItems.find((n) => n.id === 'earnings')?.path || '/business'}
              className="inline-flex items-center gap-1 text-[14px] font-semibold hover:underline"
              style={{ color: workspace.primaryHex }}
            >
              View Breakdown <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="mt-5 flex h-44 items-end gap-3 border-b border-slate-100 px-2 pb-3 dark:border-slate-800">
            {chartBuckets.map((bucket) => (
              <div key={bucket.day} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[13px] font-medium text-[#475569] tabular-nums dark:text-slate-300">
                  {bucket.amountMinor > 0
                    ? formatCurrencyMinor(bucket.amountMinor, 'INR', language)
                    : '—'}
                </span>
                <div className="flex h-28 w-full max-w-[44px] items-end rounded-lg bg-slate-100/80 p-1 dark:bg-slate-800/70">
                  <div
                    className="w-full rounded-md transition-all duration-300"
                    style={{
                      height: `${Math.max(bucket.amountMinor > 0 ? bucket.pct : 6, 6)}%`,
                      backgroundImage:
                        bucket.amountMinor > 0 ? workspace.gradientCss : undefined,
                      backgroundColor:
                        bucket.amountMinor > 0 ? undefined : 'rgba(148,163,184,0.35)',
                    }}
                  />
                </div>
                <span className="text-[13px] font-semibold text-[#334155] dark:text-slate-300">
                  {bucket.day}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-[18px] font-semibold text-[#0F172A] dark:text-white">
            Workspace Modules
          </h2>
          <p className="mt-0.5 text-[14px] leading-[21px] text-[#475569] dark:text-slate-300">
            Quick access to {workspace.shortLabel.toLowerCase()}-specific operations
          </p>
          <div className="mt-4 space-y-2">
            {workspace.navItems.slice(1, 6).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-[14.5px] font-semibold text-[#0F172A] dark:text-slate-100">
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: workspace.subtleHex }}
                    >
                      <Icon size={15} style={{ color: workspace.primaryHex }} />
                    </span>
                    {item.label}
                  </span>
                  <ArrowUpRight size={15} className="text-[#475569] dark:text-slate-400" />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {activeCategory === 'ride' && <TaxiDispatchPanel variant="desktop" />}

      {activeCategory === 'stay' && (
        <StayHotelGridAndCalendar
          variant="desktop"
          selectedPropertyId={rawSelectedEntityId}
          isSingleRoomHomestay={rawSelectedEntityId === 'homestay-single'}
        />
      )}

      {/* Category-Isolated Bookings & Orders Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-[18px] font-semibold text-[#0F172A] dark:text-white">
              Recent {workspace.shortLabel} {activeCategory === 'food' ? 'Orders' : activeCategory === 'stay' ? 'Reservations' : 'Bookings'}
            </h2>
            <p className="text-[14px] leading-[21px] text-[#475569] dark:text-slate-300">
              Strictly filtered to {workspace.workspaceLabel}
            </p>
          </div>
          <Link
            to={
              activeCategory === 'food'
                ? '/business/food/orders'
                : activeCategory === 'stay'
                  ? '/business/stay/reservations'
                  : '/business/ride/bookings'
            }
            className="text-[14px] font-semibold hover:underline"
            style={{ color: workspace.primaryHex }}
          >
            View All ({categoryBookings.length})
          </Link>
        </div>

        {categoryBookings.length === 0 ? (
          <div className="px-5 py-10 text-center text-[15px] text-[#475569] dark:text-slate-300">
            No {workspace.shortLabel.toLowerCase()} bookings recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-slate-50 text-[13px] font-semibold uppercase tracking-wider text-[#475569] dark:bg-slate-800/50 dark:text-slate-300">
                <tr>
                  <th className="px-5 py-3">Booking</th>
                  <th className="px-4 py-3">Service / Details</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Net Earning</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {categoryBookings.slice(0, 6).map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                      <div>{b.bookingCode}</div>
                      <div className="text-[11.5px] font-normal text-slate-500">
                        {formatDateTime(b.scheduledAt, 'dd MMM · hh:mm a', language)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800 dark:text-slate-100">
                        {b.establishmentName || b.propertyName || b.listingTitle}
                      </div>
                      <div className="text-[11.5px] text-slate-500">{b.serviceSummary}</div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums">
                      {formatCurrencyMinor(b.totalPayableMinor, 'INR', language)}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {formatCurrencyMinor(b.providerEarningMinor, 'INR', language)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusPill status={b.bookingStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {b.verificationStatus === 'pending' && b.bookingStatus !== 'cancelled' && b.bookingStatus !== 'completed' ? (
                        <button
                          type="button"
                          onClick={() => setOtpTarget(b)}
                          style={{ backgroundImage: workspace.gradientCss }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-[12px] font-semibold text-white cursor-pointer"
                        >
                          <KeyRound size={13} />
                          Verify OTP
                        </button>
                      ) : (
                        <Link
                          to="/provider/bookings"
                          className="text-[12.5px] font-semibold hover:underline"
                          style={{ color: workspace.primaryHex }}
                        >
                          Manage
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <BookingsQuickOtpModal
        booking={otpTarget}
        onClose={() => setOtpTarget(null)}
        onVerified={refreshWorkspace}
        gradientCss={workspace.gradientCss}
      />
    </div>
  );
}

export function BusinessModulePage({ moduleId }: { moduleId: string }) {
  const ctx = useProviderWorkspace();
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [otpTarget, setOtpTarget] = useState<Booking | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [newDriverLicence, setNewDriverLicence] = useState('');

  const {
    soldOutListingIds,
    toggleSoldOutListing,
    kitchenHoursByEst,
    updateKitchenHours,
  } = useBusinessOpsStore();

  const {
    taxiServices,
    taxiDrivers,
    toggleTaxiAvailability,
    assignDriverToVehicle,
    toggleDriverAvailability,
    addTaxiDriver,
  } = useTaxiPrototypeStore();

  if (!ctx) return null;

  const {
    provider,
    activeCategory,
    workspace,
    selectedEntityId,
    categoryListings,
    categoryBookings,
    categoryReviews,
    foodEstablishments,
    stayProperties,
    refreshWorkspace,
  } = ctx;

  const toggleListingStatus = async (item: Listing) => {
    const next = item.status === 'active' ? 'paused' : 'active';
    await rahiService.updateListingOperationalDetails(item.id, { status: next });
    await refreshWorkspace();
    addToast({ title: `${item.title} ${next === 'active' ? 'activated' : 'paused'}`, variant: 'success' });
  };

  const adjustFoodServings = async (item: FoodListing, delta: number) => {
    const nextServings = Math.max(0, item.availableServings + delta);
    await rahiService.updateListingOperationalDetails(item.id, { availableServings: nextServings });
    await refreshWorkspace();
  };

  const handleStageAdvance = async (bookingId: string, nextStatus: BookingStatus) => {
    if (!currentUser) return;
    await rahiService.advanceBookingStage({
      bookingId,
      nextStatus,
      actorUserId: currentUser.id,
    });
    await refreshWorkspace();
    await queryClient.invalidateQueries({ queryKey: ['provider-bookings'] });
    addToast({ title: 'Order / Reservation updated', variant: 'success' });
  };

  // Earnings & Settlements shared per-category view
  if (moduleId === 'earnings' || moduleId === 'settlements') {
    return <BusinessEarningsFullPanel />;
  }

  // Reports, Notifications, Business Profile, Settings & Help Support
  if (
    moduleId === 'reports' ||
    moduleId === 'notifications' ||
    moduleId === 'profile' ||
    moduleId === 'settings' ||
    moduleId === 'support'
  ) {
    return <BusinessAccountAndReportsPanel moduleId={moduleId} />;
  }

  // Reviews shared per-category view
  if (moduleId === 'reviews') {
    const handleReply = async (reviewId: string) => {
      if (!replyText.trim()) return;
      await rahiService.replyToProviderReview(reviewId, replyText.trim());
      setReplyTargetId(null);
      setReplyText('');
      await refreshWorkspace();
      addToast({ title: 'Reply posted', variant: 'success' });
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-slate-900 dark:text-white">
              {workspace.shortLabel} Customer Reviews ({categoryReviews.length})
            </h2>
            <p className="text-[13px] text-slate-500">
              Verified feedback from {workspace.shortLabel.toLowerCase()} bookings
            </p>
          </div>
        </div>

        {categoryReviews.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <Star size={28} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-[15px] font-semibold text-slate-700 dark:text-slate-200">
              No {workspace.shortLabel.toLowerCase()} reviews yet
            </p>
            <p className="mt-1 text-[13px] text-slate-500">
              Customer ratings for completed {workspace.shortLabel.toLowerCase()} bookings will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {categoryReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[15px] font-bold text-slate-900 dark:text-white">
                      {rev.customerName} · <span className="font-medium text-slate-500">{rev.listingTitle}</span>
                    </p>
                    <p className="mt-0.5 text-[12px] text-slate-500">
                      {formatDateTime(rev.createdAt, 'dd MMM yyyy', language)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[12px] font-bold text-amber-700">
                    <Star size={13} className="fill-amber-400 text-amber-400" />
                    {rev.rating.toFixed(1)}
                  </span>
                </div>
                <p className="mt-3 text-[14px] text-slate-700 dark:text-slate-200">{rev.comment}</p>

                {rev.providerReply ? (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-[13px] dark:bg-slate-800/70">
                    <span className="font-semibold text-slate-900 dark:text-white">Your reply: </span>
                    <span className="text-slate-600 dark:text-slate-300">{rev.providerReply}</span>
                  </div>
                ) : replyTargetId === rev.id ? (
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a polite response..."
                      className="h-9 flex-1 rounded-xl border border-slate-200 px-3 text-[13px] dark:border-slate-700 dark:bg-slate-950"
                    />
                    <button
                      type="button"
                      onClick={() => handleReply(rev.id)}
                      style={{ backgroundImage: workspace.gradientCss }}
                      className="h-9 rounded-xl px-3.5 text-[12.5px] font-semibold text-white cursor-pointer"
                    >
                      Send
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTargetId(rev.id);
                      setReplyText('');
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold cursor-pointer"
                    style={{ color: workspace.primaryHex }}
                  >
                    <MessageSquareReply size={14} /> Reply to guest
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Category-specific Operations Modules
  if (activeCategory === 'food' && (moduleId === 'orders' || moduleId === 'fulfillment')) {
    const filteredOrders = categoryBookings.filter((b) => {
      if (statusFilter === 'pickup' && b.fulfillmentMode !== 'pickup') return false;
      if (statusFilter === 'delivery' && b.fulfillmentMode !== 'delivery') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          b.bookingCode.toLowerCase().includes(q) ||
          b.listingTitle.toLowerCase().includes(q) ||
          (b.establishmentName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'pickup', 'delivery'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                style={statusFilter === f ? { backgroundImage: workspace.gradientCss } : undefined}
                className={cn(
                  'h-9 rounded-xl px-3.5 text-[13px] font-semibold capitalize cursor-pointer',
                  statusFilter === f
                    ? 'text-white'
                    : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200',
                )}
              >
                {f === 'all' ? 'All Orders' : `${f} Orders`}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search order or dish..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-[13px] dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>

        <div className="space-y-3">
          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-[13.5px] text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No matching food orders found.
            </div>
          ) : (
            filteredOrders.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-bold text-slate-900 dark:text-white">
                      {b.bookingCode}
                    </span>
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize',
                        workspace.tintBadgeClass,
                      )}
                    >
                      {b.fulfillmentMode || 'pickup'}
                    </span>
                    <StatusPill status={b.bookingStatus} />
                  </div>
                  <p className="text-[14px] font-semibold text-slate-800 dark:text-slate-100">
                    {b.establishmentName ? `${b.establishmentName} · ` : ''}
                    {b.items && b.items.length > 0
                      ? b.items.map((it) => `${it.quantity}× ${it.title}`).join(', ')
                      : b.listingTitle}
                  </p>
                  {b.deliveryAddress && (
                    <p className="text-[12.5px] text-slate-500">
                      <Truck size={12} className="mr-1 inline" /> Delivery: {b.deliveryAddress}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 text-[15px] font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {formatCurrencyMinor(b.providerEarningMinor, 'INR', language)}
                  </span>
                  {b.bookingStatus === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() => handleStageAdvance(b.id, 'preparing')}
                      className="h-9 rounded-xl border border-slate-200 px-3 text-[12.5px] font-semibold dark:border-slate-700 cursor-pointer"
                    >
                      Start Preparing
                    </button>
                  )}
                  {b.bookingStatus === 'preparing' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleStageAdvance(
                          b.id,
                          b.fulfillmentMode === 'delivery' ? 'out_for_delivery' : 'ready_for_pickup',
                        )
                      }
                      className="h-9 rounded-xl border border-slate-200 px-3 text-[12.5px] font-semibold dark:border-slate-700 cursor-pointer"
                    >
                      {b.fulfillmentMode === 'delivery' ? 'Dispatch Delivery' : 'Mark Ready'}
                    </button>
                  )}
                  {b.verificationStatus === 'pending' && b.bookingStatus !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => setOtpTarget(b)}
                      style={{ backgroundImage: workspace.gradientCss }}
                      className="inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-[12.5px] font-semibold text-white cursor-pointer"
                    >
                      <KeyRound size={13} /> Verify OTP
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <BookingsQuickOtpModal
          booking={otpTarget}
          onClose={() => setOtpTarget(null)}
          onVerified={refreshWorkspace}
          gradientCss={workspace.gradientCss}
        />
      </div>
    );
  }

  if (activeCategory === 'food') {
    const foodItems = categoryListings.filter((l): l is FoodListing => l.category === 'food');
    const filtered = foodItems.filter(
      (f) =>
        !search.trim() ||
        f.title.toLowerCase().includes(search.toLowerCase()) ||
        (f.kitchenOrBusinessName || '').toLowerCase().includes(search.toLowerCase()),
    );

    return (
      <div className="space-y-5">
        {foodEstablishments.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {foodEstablishments.map((est) => (
              <div
                key={est.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <span className={cn('inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize', workspace.tintBadgeClass)}>
                    {est.foodSource.replace(/_/g, ' ')}
                  </span>
                  <h3 className="mt-2 text-[16px] font-bold text-slate-900 dark:text-white">{est.name}</h3>
                  <p className="text-[12.5px] text-slate-500">
                    {est.publicLocation.area}, {est.publicLocation.city} · {est.operatingHours.from} – {est.operatingHours.until}
                  </p>
                  <p className="mt-1 text-[12px] text-slate-500">
                    Categories: {est.menuCategories.join(', ')}
                  </p>
                </div>
                <Link
                  to="/provider/menu"
                  style={{ backgroundImage: workspace.gradientCss }}
                  className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold text-white"
                >
                  Open Menu
                </Link>
              </div>
            ))}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-[16px] font-bold text-slate-900 dark:text-white">
              Food Dishes & Live Stock ({filtered.length})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Search dish or kitchen..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-[13px] dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50 text-[11.5px] font-semibold uppercase text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Dish</th>
                  <th className="px-4 py-3">Pricing</th>
                  <th className="px-4 py-3">Servings Today</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((item) => {
                  const pricingRange = getFoodDisplayPriceRange(item);
                  return (
                    <tr key={item.id}>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">{item.title}</div>
                        <div className="text-[11.5px] text-slate-500">
                          {item.kitchenOrBusinessName || 'Homemade Kitchen'} · {item.menuCategory || item.cuisine}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium tabular-nums">
                        {pricingRange.hasDifferentPrices ? 'From ' : ''}
                        {formatCurrencyMinor(pricingRange.minMinor, 'INR', language)}/plate
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700">
                          <button
                            type="button"
                            onClick={() => adjustFoodServings(item, -1)}
                            aria-label={`Decrease servings for ${item.title}`}
                            className="p-0.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="min-w-[2ch] text-center font-bold tabular-nums">
                            {item.availableServings}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustFoodServings(item, 1)}
                            aria-label={`Increase servings for ${item.title}`}
                            className="p-0.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={soldOutListingIds[item.id] ? 'sold_out' : item.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              toggleSoldOutListing(item.id);
                              addToast({
                                title: soldOutListingIds[item.id]
                                  ? `${item.title} marked Available`
                                  : `${item.title} marked Sold Out`,
                                variant: 'default',
                              });
                            }}
                            className={cn(
                              'inline-flex h-8 items-center rounded-lg border px-2.5 text-[12px] font-semibold cursor-pointer',
                              soldOutListingIds[item.id]
                                ? 'border-emerald-200 bg-emerald-50 text-[#15803D]'
                                : 'border-rose-200 bg-rose-50 text-[#DC2626]',
                            )}
                          >
                            {soldOutListingIds[item.id] ? 'Mark Available' : 'Sold Out'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleListingStatus(item)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-medium dark:border-slate-700 cursor-pointer"
                          >
                            {item.status === 'active' ? <Pause size={12} /> : <Play size={12} />}
                            {item.status === 'active' ? 'Pause' : 'Resume'}
                          </button>
                          <Link
                            to={`/provider/services/${item.id}/edit`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-semibold dark:border-slate-700"
                          >
                            <Pencil size={12} /> Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Kitchen Opening Hours Quick Editor */}
        {Object.values(kitchenHoursByEst).length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-[16px] font-semibold text-slate-900 dark:text-white">
              Opening Hours &amp; Availability
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {Object.values(kitchenHoursByEst).map((k) => (
                <div
                  key={k.establishmentId}
                  className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">{k.name}</p>
                    <button
                      type="button"
                      onClick={() => updateKitchenHours(k.establishmentId, { isOpenNow: !k.isOpenNow })}
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11.5px] font-semibold cursor-pointer',
                        k.isOpenNow ? 'bg-emerald-50 text-[#15803D]' : 'bg-rose-50 text-[#DC2626]',
                      )}
                    >
                      {k.isOpenNow ? 'Open' : 'Closed'}
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="time"
                      value={k.from}
                      onChange={(e) => updateKitchenHours(k.establishmentId, { from: e.target.value })}
                      className="h-8 flex-1 rounded-lg border border-slate-200 px-2 text-[12.5px] dark:border-slate-700 dark:bg-slate-950"
                    />
                    <span className="text-[12px] text-slate-400">to</span>
                    <input
                      type="time"
                      value={k.until}
                      onChange={(e) => updateKitchenHours(k.establishmentId, { until: e.target.value })}
                      className="h-8 flex-1 rounded-lg border border-slate-200 px-2 text-[12.5px] dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Stay Operations Modules
  if (activeCategory === 'stay') {
    if (moduleId === 'reservations' || moduleId === 'checkins') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[18px] font-bold text-slate-900 dark:text-white">
              {moduleId === 'checkins' ? 'Check-in & Checkout Desk' : 'Stay Reservations'} ({categoryBookings.length})
            </h2>
          </div>

          {categoryBookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-[13.5px] text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No stay reservations found yet.
            </div>
          ) : (
            <div className="space-y-3">
              {categoryBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{b.bookingCode}</span>
                      <StatusPill status={b.bookingStatus} />
                    </div>
                    <p className="mt-1 text-[14px] font-semibold text-slate-800 dark:text-slate-100">
                      {b.propertyName ? `${b.propertyName} — ` : ''}{b.listingTitle}
                    </p>
                    <p className="text-[12.5px] text-slate-500">
                      {b.serviceSummary} · Scheduled {formatDateTime(b.scheduledAt, 'dd MMM yyyy', language)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-2 font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {formatCurrencyMinor(b.providerEarningMinor, 'INR', language)}
                    </span>
                    {b.bookingStatus === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleStageAdvance(b.id, 'check_in_pending')}
                        className="h-9 rounded-xl border border-slate-200 px-3 text-[12.5px] font-semibold dark:border-slate-700 cursor-pointer"
                      >
                        Prepare Check-in
                      </button>
                    )}
                    {(b.bookingStatus === 'checked_in' || b.bookingStatus === 'otp_verified') && (
                      <button
                        type="button"
                        onClick={() => handleStageAdvance(b.id, 'checked_out')}
                        className="h-9 rounded-xl border border-slate-200 px-3 text-[12.5px] font-semibold dark:border-slate-700 cursor-pointer"
                      >
                        Mark Checked Out
                      </button>
                    )}
                    {b.verificationStatus === 'pending' && b.bookingStatus !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => setOtpTarget(b)}
                        style={{ backgroundImage: workspace.gradientCss }}
                        className="inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-[12.5px] font-semibold text-white cursor-pointer"
                      >
                        <KeyRound size={13} /> Verify Guest OTP
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <BookingsQuickOtpModal
            booking={otpTarget}
            onClose={() => setOtpTarget(null)}
            onVerified={refreshWorkspace}
            gradientCss={workspace.gradientCss}
          />
        </div>
      );
    }

    const stayItems = categoryListings.filter((l): l is StayListing => l.category === 'stay');
    const isSingleRoomHomestay =
      selectedEntityId === 'homestay-single' ||
      (stayProperties.length === 0 && stayItems.length <= 1 && (stayItems[0]?.totalRooms ?? 1) <= 1);

    return (
      <div className="space-y-5">
        {/* Interactive Hotel Room Grid + Reservation Calendar + Single-Room Homestay Calendar */}
        <StayHotelGridAndCalendar
          variant="desktop"
          selectedPropertyId={selectedEntityId}
          showCalendar={moduleId === 'calendar'}
          isSingleRoomHomestay={isSingleRoomHomestay}
        />

        {stayProperties.length > 0 && !isSingleRoomHomestay && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {stayProperties.map((prop) => (
              <div
                key={prop.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <span className={cn('inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize', workspace.tintBadgeClass)}>
                    {prop.propertyType.replace(/_/g, ' ')}
                  </span>
                  <h3 className="mt-2 text-[16px] font-bold text-slate-900 dark:text-white">{prop.name}</h3>
                  <p className="text-[12.5px] text-slate-500">
                    {prop.publicLocation.area}, {prop.publicLocation.city} · Check-in {prop.checkInTime} · Out {prop.checkOutTime}
                  </p>
                  <p className="mt-1 text-[12px] text-slate-500">
                    Amenities: {prop.propertyAmenities.slice(0, 4).join(', ')}
                  </p>
                </div>
                <Link
                  to="/business/stay/add"
                  style={{ backgroundImage: workspace.gradientCss }}
                  className="shrink-0 rounded-xl px-3 py-1.5 text-[12px] font-semibold text-white"
                >
                  Add Room Type
                </Link>
              </div>
            ))}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-[16px] font-bold text-slate-900 dark:text-white">
                {moduleId === 'maintenance' ? 'Room Maintenance & Status' : 'Rooms, Inventory & Availability'} ({stayItems.length})
              </h2>
              <p className="text-[12px] text-slate-500">
                Manage room inventory, maintenance holds, and nightly rates
              </p>
            </div>
            <Link
              to="/business/stay/add"
              style={{ backgroundImage: workspace.gradientCss }}
              className="inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-[12.5px] font-semibold text-white"
            >
              <Plus size={14} /> Add Room / Property
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50 text-[11.5px] font-semibold uppercase text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Property / Room Type</th>
                  <th className="px-4 py-3">Capacity & Bed</th>
                  <th className="px-4 py-3">Rooms</th>
                  <th className="px-4 py-3">Nightly Rate</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {stayItems.map((room) => (
                  <tr key={room.id}>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {room.roomTypeName || room.title}
                      </div>
                      <div className="text-[11.5px] text-slate-500">
                        {room.propertyBusinessName || room.publicLocation.area} · {room.propertyType.replace(/_/g, ' ')}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                      {(room.maxAdults ?? 2)} adults{(room.maxChildren ?? 0) > 0 ? `, ${room.maxChildren} children` : ''}
                      {room.bedType ? ` · ${room.bedType}` : ''}
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">
                      {(room.availableRooms ?? room.totalRooms ?? 1)} / {(room.totalRooms ?? 1)} avail
                      {(room.maintenanceRoomNumbers?.length ?? 0) > 0 && (
                        <span className="ml-1.5 inline-flex items-center gap-0.5 text-[11px] text-amber-700">
                          <Wrench size={11} /> {room.maintenanceRoomNumbers?.length}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums">
                      {formatCurrencyMinor(room.priceMinor, 'INR', language)}/{room.billingPeriod}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusPill status={room.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleListingStatus(room)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-medium dark:border-slate-700 cursor-pointer"
                        >
                          {room.status === 'active' ? <Pause size={12} /> : <Play size={12} />}
                          {room.status === 'active' ? 'Pause' : 'Resume'}
                        </button>
                        <Link
                          to={`/provider/services/${room.id}/edit`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-semibold dark:border-slate-700"
                        >
                          <Pencil size={12} /> Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Ride Operations Modules
  if (moduleId === 'vehicles' || moduleId === 'drivers') {
    const profileVehicles = provider?.savedVehicles ?? [];
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-slate-900 dark:text-white">
              {moduleId === 'drivers'
                ? `Drivers & Assignments (${taxiDrivers.length})`
                : `Fleet Vehicles (${taxiServices.length + profileVehicles.length})`}
            </h2>
            <p className="text-[13px] text-slate-500">
              Manage vehicle availability, assigned drivers, and documents
            </p>
          </div>
          <Link
            to="/business/ride/add"
            style={{ backgroundImage: workspace.gradientCss }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-semibold text-white"
          >
            <Plus size={14} /> Add Taxi / Trip
          </Link>
        </div>

        {/* Taxi Vehicles with Live Availability & Driver Assignment */}
        {moduleId === 'vehicles' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {taxiServices.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={t.photoUrl}
                      alt={t.vehicleName}
                      className="h-14 w-20 rounded-xl object-cover"
                    />
                    <div>
                      <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase', workspace.tintBadgeClass)}>
                        {t.vehicleCategory}
                      </span>
                      <h3 className="mt-1 text-[16px] font-semibold text-slate-900 dark:text-white">
                        {t.vehicleName}
                      </h3>
                      <p className="text-[12.5px] text-slate-500">
                        {t.registrationNumber} · {t.passengerCapacity} seats · {t.serviceCity}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleTaxiAvailability(t.id)}
                    className={cn(
                      'rounded-full px-3 py-1 text-[12px] font-semibold cursor-pointer',
                      t.isAvailable ? 'bg-emerald-50 text-[#15803D]' : 'bg-amber-50 text-[#B45309]',
                    )}
                  >
                    {t.isAvailable ? 'Available' : 'Paused'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <span className="text-[12.5px] font-medium text-slate-500">Assigned driver</span>
                  <select
                    aria-label={`Assign driver for ${t.vehicleName}`}
                    value={t.driverName}
                    onChange={(e) => {
                      const d = taxiDrivers.find((dr) => dr.name === e.target.value);
                      assignDriverToVehicle(t.id, e.target.value, d?.phone || t.driverPhone);
                      addToast({ title: `${e.target.value} assigned to ${t.vehicleName}`, variant: 'success' });
                    }}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] font-medium dark:border-slate-700 dark:bg-slate-950"
                  >
                    {taxiDrivers.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Driver Directory + Add Driver Form */}
        {moduleId === 'drivers' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {taxiDrivers.map((drv) => (
                <div
                  key={drv.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <h3 className="text-[16px] font-semibold text-slate-900 dark:text-white">{drv.name}</h3>
                    <p className="text-[13px] text-slate-500">
                      +91 {drv.phone} · Licence {drv.licenceNumber}
                    </p>
                    <p className="mt-0.5 text-[12.5px] font-medium text-[#4C1D95] dark:text-violet-300">
                      Vehicle: {drv.vehicleAssigned || 'Unassigned'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDriverAvailability(drv.id)}
                    className={cn(
                      'rounded-full px-3 py-1 text-[12px] font-semibold cursor-pointer',
                      drv.available ? 'bg-emerald-50 text-[#15803D]' : 'bg-amber-50 text-[#B45309]',
                    )}
                  >
                    {drv.available ? 'On Duty' : 'Off Duty'}
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newDriverName.trim()) return;
                addTaxiDriver({
                  name: newDriverName.trim(),
                  phone: newDriverPhone.trim() || '9826000000',
                  licenceNumber: newDriverLicence.trim() || 'MP09 2021001234',
                  available: true,
                });
                setNewDriverName('');
                setNewDriverPhone('');
                setNewDriverLicence('');
                addToast({ title: 'Driver added to fleet', variant: 'success' });
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <input
                type="text"
                placeholder="Driver full name"
                value={newDriverName}
                onChange={(e) => setNewDriverName(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 px-3 text-[13px] dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="tel"
                placeholder="Mobile number"
                value={newDriverPhone}
                onChange={(e) => setNewDriverPhone(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 px-3 text-[13px] dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                placeholder="DL number"
                value={newDriverLicence}
                onChange={(e) => setNewDriverLicence(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 px-3 text-[13px] dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                style={{ backgroundImage: workspace.gradientCss }}
                className="h-9 rounded-xl px-4 text-[13px] font-semibold text-white cursor-pointer"
              >
                + Add Driver
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (moduleId === 'bookings') {
    return (
      <div className="space-y-5">
        <TaxiDispatchPanel variant="desktop" />
        <h2 className="text-[18px] font-bold text-slate-900 dark:text-white">
          Personal Ride Seat Bookings ({categoryBookings.length})
        </h2>
        {categoryBookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-[13.5px] text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No ride bookings yet.
          </div>
        ) : (
          <div className="space-y-3">
            {categoryBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{b.bookingCode}</span>
                    <StatusPill status={b.bookingStatus} />
                  </div>
                  <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100">{b.listingTitle}</p>
                  <p className="text-[12.5px] text-slate-500">
                    {b.serviceSummary} · Departure {formatDateTime(b.scheduledAt, 'dd MMM · hh:mm a', language)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="mr-2 font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {formatCurrencyMinor(b.providerEarningMinor, 'INR', language)}
                  </span>
                  {b.verificationStatus === 'pending' && b.bookingStatus !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => setOtpTarget(b)}
                      style={{ backgroundImage: workspace.gradientCss }}
                      className="inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-[12.5px] font-semibold text-white cursor-pointer"
                    >
                      <KeyRound size={13} /> Verify Rider OTP
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <BookingsQuickOtpModal
          booking={otpTarget}
          onClose={() => setOtpTarget(null)}
          onVerified={refreshWorkspace}
          gradientCss={workspace.gradientCss}
        />
      </div>
    );
  }

  // Ride Trips & Seat Availability
  const rideItems = categoryListings.filter((l): l is RideListing => l.category === 'ride');
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2 className="text-[16px] font-bold text-slate-900 dark:text-white">
            Scheduled Trips & Seat Availability ({rideItems.length})
          </h2>
          <p className="text-[12px] text-slate-500">Manage routes, seat inventory, and ride pricing</p>
        </div>
        <Link
          to="/business/ride/add"
          style={{ backgroundImage: workspace.gradientCss }}
          className="inline-flex h-9 items-center gap-1 rounded-xl px-3.5 text-[12.5px] font-semibold text-white"
        >
          <Plus size={14} /> Schedule Ride
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-50 text-[11.5px] font-semibold uppercase text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3">Route & Departure</th>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Seats Left</th>
              <th className="px-4 py-3">Price / Seat</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rideItems.map((ride) => (
              <tr key={ride.id}>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {ride.origin.city} → {ride.destination.city}
                  </div>
                  <div className="text-[11.5px] text-slate-500">
                    {formatDateTime(ride.departureAt, 'dd MMM · hh:mm a', language)}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                  {ride.vehicle.makeModel}
                </td>
                <td className="px-4 py-3.5 font-semibold tabular-nums">
                  {ride.availableSeats} / {ride.totalSeats}
                </td>
                <td className="px-4 py-3.5 font-semibold tabular-nums">
                  {formatCurrencyMinor(ride.priceMinor, 'INR', language)}
                </td>
                <td className="px-4 py-3.5">
                  <StatusPill status={ride.status} />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleListingStatus(ride)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-medium dark:border-slate-700 cursor-pointer"
                    >
                      {ride.status === 'active' ? <Pause size={12} /> : <Play size={12} />}
                      {ride.status === 'active' ? 'Pause' : 'Resume'}
                    </button>
                    <Link
                      to={`/provider/services/${ride.id}/edit`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-semibold dark:border-slate-700"
                    >
                      <Pencil size={12} /> Edit
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
