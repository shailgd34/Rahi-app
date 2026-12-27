import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarCheck,
  CheckCircle2,
  KeyRound,
  MessageCircle,
  QrCode,
  ShieldAlert,
} from 'lucide-react';
import type { Booking, BookingStatus } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { BUSINESS_WORKSPACES } from '@/features/business-portal/businessWorkspaceConfig';
import { useProviderWorkspace } from '@/features/business-portal/ProviderWorkspaceContext';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { getBookingStatusMeta } from './BookingStatusStepper';
import { ProviderVerifySheet } from './ProviderVerifySheet';
import { cn } from '@/utils/cn';

type ProviderBookingTab = 'upcoming' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';

export function ProviderBookingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const addToast = useUIStore((s) => s.addToast);

  const [tab, setTab] = useState<ProviderBookingTab>('confirmed');
  const [showAllCategories, setShowAllCategories] = useState(true);
  const [verifyTarget, setVerifyTarget] = useState<Booking | null>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const workspaceCtx = useProviderWorkspace();

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

  const bookingsQuery = useQuery({
    queryKey: ['provider-bookings', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderBookings(provider.id) : []),
    enabled: Boolean(provider),
  });

  const filtered = useMemo(() => {
    const rawItems = bookingsQuery.data ?? [];
    const items =
      !showAllCategories && workspaceCtx?.hasMultipleWorkspaces
        ? rawItems.filter((b) => b.category === workspaceCtx.activeCategory)
        : rawItems;
    switch (tab) {
      case 'upcoming':
        return items.filter(
          (b) =>
            b.bookingStatus === 'confirmed' ||
            b.bookingStatus === 'preparing' ||
            b.bookingStatus === 'ready_for_pickup' ||
            b.bookingStatus === 'out_for_delivery' ||
            b.bookingStatus === 'driver_arriving' ||
            b.bookingStatus === 'driver_arrived' ||
            b.bookingStatus === 'check_in_pending',
        );
      case 'confirmed':
        return items.filter(
          (b) => b.paymentStatus === 'paid' && b.bookingStatus !== 'cancelled' && b.bookingStatus !== 'completed',
        );
      case 'in_progress':
        return items.filter(
          (b) =>
            b.bookingStatus === 'otp_verified' ||
            b.bookingStatus === 'handed_over' ||
            b.bookingStatus === 'out_for_delivery' ||
            b.bookingStatus === 'ride_started' ||
            b.bookingStatus === 'checked_in' ||
            b.bookingStatus === 'checked_out' ||
            b.bookingStatus === 'preparing' ||
            b.bookingStatus === 'driver_arriving',
        );
      case 'completed':
        return items.filter((b) => b.bookingStatus === 'completed');
      case 'cancelled':
        return items.filter((b) => b.bookingStatus === 'cancelled');
    }
  }, [bookingsQuery.data, tab, showAllCategories, workspaceCtx]);

  const handleStageUpdate = async (bookingId: string, nextStatus: BookingStatus) => {
    if (!currentUser) return;
    try {
      await rahiService.advanceBookingStage({
        bookingId,
        nextStatus,
        actorUserId: currentUser.id,
      });
      await queryClient.invalidateQueries({ queryKey: ['provider-bookings', provider?.id] });
      await queryClient.invalidateQueries({ queryKey: ['provider-wallet', provider?.id] });
      addToast({ title: 'Booking status updated', variant: 'success' });
    } catch (err) {
      addToast({
        title: err instanceof Error ? err.message : 'Unable to update booking status',
        variant: 'error',
      });
    }
  };

  const handleOpenChat = async (booking: Booking) => {
    const conv = await rahiService.getOrCreateConversation({
      customerId: booking.customerId,
      providerId: booking.providerId,
      listingId: booking.listingId,
    });
    navigate(`/provider/messages?conversation=${conv.id}`);
  };

  const getNextLifecycleAction = (
    booking: Booking,
  ): { label: string; nextStatus: BookingStatus } | null => {
    if (booking.bookingStatus === 'cancelled' || booking.bookingStatus === 'completed') return null;

    if (booking.category === 'food') {
      if (booking.bookingStatus === 'confirmed') return { label: 'Mark Preparing', nextStatus: 'preparing' };
      if (booking.bookingStatus === 'preparing') {
        return booking.fulfillmentMode === 'delivery'
          ? { label: 'Out for Delivery', nextStatus: 'out_for_delivery' }
          : { label: 'Ready for Pickup', nextStatus: 'ready_for_pickup' };
      }
      if (booking.bookingStatus === 'otp_verified') {
        return booking.fulfillmentMode === 'delivery'
          ? { label: 'Mark Delivered', nextStatus: 'handed_over' }
          : { label: 'Mark Handed Over', nextStatus: 'handed_over' };
      }
      if (booking.bookingStatus === 'handed_over') return { label: 'Complete Order', nextStatus: 'completed' };
      return null;
    }

    if (booking.category === 'ride') {
      if (booking.bookingStatus === 'confirmed') return { label: 'Driver Arriving', nextStatus: 'driver_arriving' };
      if (booking.bookingStatus === 'driver_arriving') return { label: 'Driver Arrived', nextStatus: 'driver_arrived' };
      if (booking.bookingStatus === 'ride_started') return { label: 'Complete Ride', nextStatus: 'completed' };
      return null;
    }

    // Stay
    if (booking.bookingStatus === 'confirmed') return { label: 'Mark Check-in Pending', nextStatus: 'check_in_pending' };
    if (booking.bookingStatus === 'checked_in') return { label: 'Mark Checked Out', nextStatus: 'checked_out' };
    if (booking.bookingStatus === 'checked_out') return { label: 'Complete Stay', nextStatus: 'completed' };
    return null;
  };

  const tabs: Array<{ id: ProviderBookingTab; label: string }> = [
    { id: 'confirmed', label: 'Active' },
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AppHeader
        variant="internal"
        title="Bookings"
        rightSlot={
          <button
            type="button"
            onClick={() => {
              setVerifyTarget(null);
              setVerifyOpen(true);
            }}
            style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--raahi-primary)] px-3 text-[13px] font-semibold text-white cursor-pointer"
          >
            <QrCode size={15} />
            Verify Code
          </button>
        }
      />

      {workspaceCtx?.hasMultipleWorkspaces && (
        <div className="border-b border-[var(--rahi-border)] bg-white px-3 py-2">
          <div className="no-scrollbar mx-auto flex max-w-2xl items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setShowAllCategories(true)}
              style={showAllCategories ? { backgroundImage: 'var(--raahi-primary-gradient)' } : undefined}
              className={cn(
                'shrink-0 rounded-full px-3 py-1 text-[12.5px] font-semibold cursor-pointer',
                showAllCategories ? 'text-white' : 'bg-[#F1F5F9] text-[#475569]',
              )}
            >
              All
            </button>
            {workspaceCtx.enabledCategories.map((cat) => {
              const cfg = BUSINESS_WORKSPACES[cat];
              const active = !showAllCategories && workspaceCtx.activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setShowAllCategories(false);
                    workspaceCtx.switchWorkspace(cat);
                  }}
                  style={active ? { backgroundImage: cfg.gradientCss } : undefined}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1 text-[12.5px] font-semibold cursor-pointer',
                    active ? 'text-white' : 'bg-[#F1F5F9] text-[#475569]',
                  )}
                >
                  {cfg.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Horizontal Segmented Filter Tabs (hidden scrollbar, smooth touch & scroll-into-view) */}
      <div className="border-b border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] px-3 py-2">
        <div
          role="tablist"
          aria-label="Filter bookings by status"
          className="no-scrollbar mx-auto flex max-w-2xl items-center gap-1.5 overflow-x-auto scroll-smooth"
        >
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={(e) => {
                  setTab(item.id);
                  e.currentTarget.scrollIntoView?.({
                    behavior: 'smooth',
                    inline: 'center',
                    block: 'nearest',
                  });
                }}
                className={cn(
                  'relative z-10 min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3.5 text-[13.5px] transition-colors cursor-pointer',
                  active
                    ? 'font-semibold text-white'
                    : 'font-medium text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)] hover:text-[var(--rahi-fg)]',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="provider-bookings-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    aria-hidden="true"
                    style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
                    className="absolute inset-0 -z-10 rounded-full bg-[var(--raahi-primary)] shadow-[0_2px_6px_rgba(30,58,138,0.22)]"
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-4 pt-5 space-y-3.5">
        {bookingsQuery.isLoading ? (
          <SkeletonLoader className="h-44 rounded-[16px]" />
        ) : filtered.length === 0 ? (
          <div className="rounded-[16px] bg-white p-8 text-center shadow-[var(--rahi-shadow-card)] space-y-2.5">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F6F8] text-[#475569]">
              <CalendarCheck size={22} />
            </span>
            <p className="text-[16px] font-bold text-[#111827]">No {tab.replace('_', ' ')} bookings</p>
            <p className="text-[14px] text-[#475569]">
              Customer bookings and OTP/QR verifications appear here.
            </p>
          </div>
        ) : (
          filtered.map((booking) => {
            const meta = getBookingStatusMeta(booking);
            const theme = SERVICE_THEMES[booking.category];
            const nextAction = getNextLifecycleAction(booking);
            const awaitingVerification =
              booking.verificationStatus === 'pending' && booking.bookingStatus !== 'cancelled';

            return (
              <section
                key={booking.id}
                className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={booking.listingImage || '/assets/food/special-thali.webp'}
                      alt={booking.listingTitle}
                      className="h-14 w-14 shrink-0 rounded-[12px] object-cover"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                          {booking.bookingCode}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 text-[12.5px] font-semibold',
                            meta.tone === 'success'
                              ? 'text-[#15803D]'
                              : meta.tone === 'danger'
                                ? 'text-[#B91C1C]'
                                : 'text-[#1E3A8A]',
                          )}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="truncate text-[16px] font-bold text-[#111827]">
                        {booking.listingTitle}
                      </p>
                      <p className="text-[13.5px] text-[#475569]">
                        {booking.serviceSummary} · {formatDateTime(booking.scheduledAt, 'dd MMM, h:mm a', language)}
                      </p>
                      {booking.items && booking.items.length > 1 && (
                        <p className="mt-0.5 text-[12.5px] font-medium text-[#1E3A8A]">
                          {booking.items.map((it) => `${it.quantity}× ${it.title}`).join(' · ')}
                        </p>
                      )}
                      {booking.category === 'food' &&
                        booking.fulfillmentMode === 'delivery' &&
                        booking.deliveryAddress && (
                          <p className="mt-0.5 text-[12.5px] text-[#475569]">
                            Deliver to: {booking.deliveryAddress}
                          </p>
                        )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-[16px] font-bold text-[#15803D] tabular-nums">
                      {formatCurrencyMinor(booking.providerEarningMinor, 'INR', language)}
                    </p>
                    <p className="text-[12px] text-[#64748B]">Your earning</p>
                  </div>
                </div>

                {/* Verification Status Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[#F8FAFC] px-3 py-2 text-[13px]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#374151]">
                    {booking.verificationStatus === 'verified_otp' ||
                    booking.verificationStatus === 'verified_qr' ? (
                      <>
                        <CheckCircle2 size={15} className="text-[#15803D]" />
                        Verified via {booking.verifiedMethod?.toUpperCase()}
                      </>
                    ) : booking.verificationStatus === 'expired' ? (
                      <>
                        <ShieldAlert size={15} className="text-[#B45309]" />
                        Verification expired / cancelled
                      </>
                    ) : (
                      <>
                        <KeyRound size={15} className="text-[#1E3A8A]" />
                        Awaiting customer OTP or QR scan
                      </>
                    )}
                  </span>

                  <span className="text-[12.5px] font-medium capitalize text-[#475569]">
                    Settlement: {booking.settlementStatus}
                  </span>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleOpenChat(booking)}
                  >
                    <MessageCircle size={15} />
                    Chat
                  </Button>

                  {awaitingVerification && (
                    <Button
                      size="sm"
                      style={{ backgroundColor: theme.primaryHex }}
                      onClick={() => {
                        setVerifyTarget(booking);
                        setVerifyOpen(true);
                      }}
                    >
                      <QrCode size={15} />
                      Verify OTP / QR
                    </Button>
                  )}

                  {nextAction && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleStageUpdate(booking.id, nextAction.nextStatus)}
                    >
                      {nextAction.label}
                    </Button>
                  )}
                </div>
              </section>
            );
          })
        )}
      </main>

      <ProviderVerifySheet
        open={verifyOpen}
        onOpenChange={setVerifyOpen}
        booking={verifyTarget}
        providerUserId={currentUser?.id ?? ''}
        onVerified={() => {
          void queryClient.invalidateQueries({ queryKey: ['provider-bookings', provider?.id] });
          addToast({ title: 'Booking verified successfully', variant: 'success' });
        }}
      />
    </div>
  );
}
