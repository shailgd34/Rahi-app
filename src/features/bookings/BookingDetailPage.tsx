import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  HelpCircle,
  LocateFixed,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Star,
  XCircle,
} from 'lucide-react';
import type { GeoCoordinates } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { resolveProviderPortrait } from '@/features/listings/detail/DetailPrimitives';
import { BookingQrCode } from './BookingQrCode';
import {
  BookingHorizontalProgress,
  BookingStatusStepper,
  getBookingStatusMeta,
} from './BookingStatusStepper';
import { BookingTrackingMap } from './BookingTrackingMap';
import { Button } from '@/components/ui/Button';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { ModalDialog } from '@/components/ui/Overlay';
import { TextAreaField } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

type SheetSnap = 'collapsed' | 'default' | 'expanded';

export function BookingDetailPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const { currentLocation, permissionStatus, setPermissionStatus } = useLocationStore();
  const language = usePreferencesStore((s) => s.language);
  const themePref = usePreferencesStore((s) => s.theme);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const addToast = useUIStore((s) => s.addToast);
  const { isPhoneFrame } = useMobileFrame();

  const isDark =
    themePref === 'dark' ||
    (themePref === 'system' &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('default');
  const [sheetHeightPx, setSheetHeightPx] = useState(370);
  const sheetRef = useRef<HTMLElement | null>(null);

  const [liveGpsCoords, setLiveGpsCoords] = useState<GeoCoordinates | null>(null);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [callDialogOpen, setCallDialogOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const panStartSnapRef = useRef<SheetSnap>('default');

  useEffect(() => {
    const el = sheetRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height;
      if (h && h > 40) setSheetHeightPx(Math.round(h));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const detailQuery = useQuery({
    queryKey: ['booking-detail', bookingId, currentUser?.id],
    queryFn: () =>
      bookingId ? rahiService.getBookingDetail(bookingId, currentUser?.id) : null,
    enabled: Boolean(bookingId),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="relative flex h-full min-h-full w-full flex-col justify-end bg-[#E2E8F0] p-4 dark:bg-slate-900">
        <SkeletonLoader className="h-[44%] w-full rounded-t-[24px]" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="flex min-h-full w-full items-center justify-center bg-[var(--rahi-canvas)] p-4">
        <ErrorState
          title="Booking not found"
          description="We could not locate this booking record."
          onRetry={() => navigate('/app/bookings')}
        />
      </div>
    );
  }

  const { booking, listing, provider } = detailQuery.data;
  const isAuthorizedViewer =
    Boolean(currentUser?.id) &&
    (booking.customerId === currentUser?.id || provider.userId === currentUser?.id);

  if (!isAuthorizedViewer) {
    return (
      <div className="flex min-h-full w-full items-center justify-center bg-[var(--rahi-canvas)] p-4">
        <ErrorState
          title="Access restricted"
          description="You do not have permission to view this booking or its verification credentials."
          onRetry={() => navigate('/app/bookings', { replace: true })}
        />
      </div>
    );
  }
  const serviceTheme = SERVICE_THEMES[booking.category];
  const primaryBlue = '#1E3A8A';
  const statusMeta = getBookingStatusMeta(booking);

  const pickupCoords =
    listing.category === 'ride'
      ? listing.origin.coordinates
      : listing.publicLocation.coordinates;

  // Show customer location only when genuine location permission/coordinates are available
  const customerCoords: GeoCoordinates | null =
    liveGpsCoords ??
    (permissionStatus === 'granted' ? currentLocation.coordinates : null);

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${pickupCoords.lat},${pickupCoords.lng}`;

  const isExpired =
    booking.verificationStatus === 'expired' ||
    (booking.verificationStatus === 'pending' &&
      Date.now() > Date.parse(booking.verificationExpiresAt));

  const isVerified =
    booking.verificationStatus === 'verified_otp' ||
    booking.verificationStatus === 'verified_qr';

  const canCancel =
    booking.bookingStatus !== 'cancelled' &&
    booking.bookingStatus !== 'completed' &&
    booking.bookingStatus !== 'ride_started' &&
    booking.bookingStatus !== 'checked_in' &&
    booking.bookingStatus !== 'checked_out' &&
    booking.bookingStatus !== 'handed_over';

  const codeTitle =
    booking.category === 'food'
      ? booking.fulfillmentMode === 'delivery'
        ? 'Delivery code'
        : 'Pickup code'
      : booking.category === 'ride'
        ? 'Ride code'
        : 'Check-in code';

  const verificationInstruction =
    booking.category === 'food'
      ? booking.fulfillmentMode === 'delivery'
        ? 'Share only when receiving your delivery.'
        : 'Share only when collecting your food.'
      : booking.category === 'ride'
        ? 'Share only before starting your ride.'
        : 'Share only during check-in.';

  const timeSubtitle =
    booking.category === 'food'
      ? booking.fulfillmentMode === 'delivery'
        ? `${booking.pickupOrDeliverySlot ? `Delivery between ${booking.pickupOrDeliverySlot}` : `Delivery at ${formatDateTime(booking.scheduledAt, 'h:mm a', language)}`}`
        : `${booking.pickupOrDeliverySlot ? `Pickup between ${booking.pickupOrDeliverySlot}` : `Pickup at ${formatDateTime(booking.scheduledAt, 'h:mm a', language)}`}`
      : booking.category === 'ride'
        ? `Departure ${formatDateTime(booking.scheduledAt, 'dd MMM, h:mm a', language)}`
        : `Check-in ${formatDateTime(booking.scheduledAt, 'dd MMM, h:mm a', language)}`;

  const handleLocateMe = () => {
    setRecenterSignal((n) => n + 1);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      addToast({ title: 'Centered on service location', variant: 'default' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPermissionStatus('granted');
        setLiveGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setRecenterSignal((n) => n + 1);
      },
      () => {
        addToast({
          title:
            permissionStatus === 'granted'
              ? 'Map centered on your area'
              : 'Location permission denied — centered on pickup point',
          variant: 'default',
        });
      },
      { timeout: 4000, maximumAge: 60000 },
    );
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Ignore clipboard permission errors
    }
    addToast({ title: `${label} copied`, variant: 'success' });
  };

  const handleStartChat = async () => {
    if (!currentUser) return;
    const conv = await rahiService.getOrCreateConversation({
      customerId: currentUser.id,
      providerId: provider.id,
      listingId: listing.id,
    });
    navigate(`/app/messages?conversation=${conv.id}`);
  };

  const handleDownloadReceipt = () => {
    const lines = [
      'RAAHI — BOOKING RECEIPT',
      `Booking ID: ${booking.bookingCode}`,
      `Service: ${booking.listingTitle} (${booking.category.toUpperCase()})`,
      `Summary: ${booking.serviceSummary}`,
      `Scheduled: ${formatDateTime(booking.scheduledAt, 'dd MMM yyyy, h:mm a', language)}`,
      `Provider: ${provider.displayName}`,
      `Location: ${listing.privateAddress || listing.publicLocation.label}`,
      '----------------------------------------',
      `Service Price: ${formatCurrencyMinor(booking.baseSubtotalMinor, 'INR', language)}`,
      ...(booking.taxMinor > 0
        ? [`Taxes & Charges: ${formatCurrencyMinor(booking.taxMinor, 'INR', language)}`]
        : []),
      ...(booking.discountMinor > 0
        ? [`Discount: -${formatCurrencyMinor(booking.discountMinor, 'INR', language)}`]
        : []),
      `Total Paid: ${formatCurrencyMinor(booking.totalPayableMinor, 'INR', language)}`,
      `Payment Status: ${booking.paymentStatus}`,
    ].join('\n');

    try {
      const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${booking.bookingCode}-receipt.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      addToast({ title: 'Receipt downloaded', variant: 'success' });
    } catch {
      navigate(`/app/payments/${booking.transactionId}`);
    }
  };

  const handleCancelBooking = async () => {
    if (!currentUser || cancelling || cancelReason.trim().length < 4) return;
    setCancelling(true);
    try {
      await rahiService.cancelBooking({
        bookingId: booking.id,
        cancelledBy: 'customer',
        actorUserId: currentUser.id,
        reason: cancelReason.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ['booking-detail', bookingId] });
      await queryClient.invalidateQueries({ queryKey: ['customer-bookings', currentUser.id] });
      await queryClient.invalidateQueries({ queryKey: ['transactions', currentUser.id] });
      setCancelOpen(false);
      setCancelReason('');
      addToast({ title: 'Booking cancelled & refund initiated', variant: 'success' });
    } catch (err) {
      addToast({
        title: err instanceof Error ? err.message : 'Unable to cancel booking',
        variant: 'error',
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleCycleSnap = () => {
    setSheetSnap((prev) =>
      prev === 'collapsed' ? 'default' : prev === 'default' ? 'expanded' : 'collapsed',
    );
  };

  const primaryActionButton = () => {
    if (booking.category === 'ride') {
      if (booking.bookingStatus === 'ride_started') {
        return (
          <Button
            fullWidth
            size="lg"
            className="h-[50px] rounded-[12px] active:scale-[0.985]"
            onClick={() => setSheetSnap('expanded')}
          >
            <Navigation size={17} />
            Ride in Progress · View Trip Details
          </Button>
        );
      }
      if (booking.bookingStatus === 'completed') {
        return (
          <Button
            fullWidth
            size="lg"
            variant="secondary"
            className="h-[50px] rounded-[12px] active:scale-[0.985]"
            onClick={() => setSheetSnap('expanded')}
          >
            Ride Completed · View Receipt
          </Button>
        );
      }
      return (
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            backgroundColor: serviceTheme.primaryHex,
            backgroundImage: serviceTheme.gradientCss,
          }}
          className="inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-[12px] px-4 text-[15px] font-semibold text-white transition-opacity hover:opacity-95 active:scale-[0.985]"
        >
          <Navigation size={17} />
          Get Directions to Pickup
        </a>
      );
    }

    return (
      <a
        href={directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          backgroundColor: serviceTheme.primaryHex,
          backgroundImage: serviceTheme.gradientCss,
        }}
        className="inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-[12px] px-4 text-[15px] font-semibold text-white transition-opacity hover:opacity-95 active:scale-[0.985]"
      >
        <Navigation size={17} />
        Get Directions
      </a>
    );
  };

  return (
    <div
      className={cn(
        'relative flex w-full flex-1 flex-col overflow-hidden bg-[#E2E8F0] dark:bg-slate-900',
        isPhoneFrame ? 'h-full' : 'h-dvh',
      )}
    >
      {/* 1. Full-Screen Background Interactive Map */}
      <div className="absolute inset-0 z-0">
        <BookingTrackingMap
          listing={listing}
          customerCoords={customerCoords}
          accentHex={serviceTheme.primaryHex}
          recenterSignal={recenterSignal}
          sheetHeightPx={sheetHeightPx}
          isDark={isDark}
        />
      </div>

      {/* 2. Compact Floating Top Controls */}
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 z-20 flex items-center justify-between px-4',
          isPhoneFrame ? 'top-[52px]' : 'top-4 safe-top',
        )}
      >
        <button
          type="button"
          onClick={() => {
            useDiscoveryStore.getState().setActiveCategory(booking.category);
            navigate(`/app/${booking.category}`, { replace: true });
          }}
          aria-label="Home"
          className="pointer-events-auto inline-flex h-10 items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-[13.5px] font-semibold text-[#0F172A] shadow-[0_3px_12px_rgba(15,23,42,0.14)] backdrop-blur-md transition-transform active:scale-95 cursor-pointer dark:bg-[var(--rahi-surface-elevated)]/95 dark:text-[var(--rahi-fg)]"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Home</span>
        </button>

        <Link
          to="/app/account/support"
          className="pointer-events-auto inline-flex h-10 items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-[13.5px] font-semibold text-[#0F172A] shadow-[0_3px_12px_rgba(15,23,42,0.14)] backdrop-blur-md transition-transform active:scale-95 dark:bg-[var(--rahi-surface-elevated)]/95 dark:text-[var(--rahi-fg)]"
        >
          <HelpCircle size={15} strokeWidth={2} />
          Help
        </Link>
      </div>

      {/* 3. Unified Content-Fitted 3-State Bottom Sheet (Collapsed ~auto/22%, Default ~content, Expanded 90%) */}
      <motion.section
        ref={sheetRef}
        aria-label="Booking details sheet"
        initial={reducedMotion ? false : { y: 40, opacity: 0.96 }}
        animate={{
          y: 0,
          opacity: 1,
          height: sheetSnap === 'expanded' ? '90%' : 'auto',
        }}
        transition={
          reducedMotion
            ? { duration: 0.1 }
            : { type: 'spring', stiffness: 360, damping: 34 }
        }
        className="absolute inset-x-0 bottom-0 z-30 mx-auto flex max-h-[90%] w-full max-w-2xl flex-col rounded-t-[24px] bg-[var(--rahi-surface-elevated)] shadow-[0_-6px_28px_rgba(15,23,42,0.12)]"
      >
        {/* Floating Current-Location Button anchored above sheet */}
        {sheetSnap !== 'expanded' && (
          <button
            type="button"
            onClick={handleLocateMe}
            aria-label="Center on current location"
            className="absolute -top-13 right-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--rahi-surface-elevated)] text-[#1E3A8A] shadow-[0_3px_12px_rgba(15,23,42,0.16)] transition-transform active:scale-95 cursor-pointer dark:text-blue-400"
          >
            <LocateFixed size={18} strokeWidth={2.1} />
          </button>
        )}

        {/* Drag Handle Zone */}
        <motion.div
          role="button"
          tabIndex={0}
          aria-label="Drag or tap to resize booking details sheet"
          onPanStart={() => {
            panStartSnapRef.current = sheetSnap;
          }}
          onPanEnd={(_, info) => {
            const dy = info.offset.y;
            const current = panStartSnapRef.current;
            if (dy < -36) {
              setSheetSnap(current === 'collapsed' ? 'default' : 'expanded');
            } else if (dy > 36) {
              setSheetSnap(current === 'expanded' ? 'default' : 'collapsed');
            }
          }}
          onClick={handleCycleSnap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleCycleSnap();
            }
          }}
          className="flex shrink-0 cursor-grab flex-col items-center pt-2.5 pb-1 active:cursor-grabbing touch-none select-none"
        >
          <span className="h-1 w-9 rounded-full bg-[#CBD5E1] dark:bg-slate-600" />
        </motion.div>

        {/* Unified Sheet Body (zero unnecessary bottom whitespace) */}
        <div
          className={cn(
            'flex-1 overflow-x-hidden px-4',
            sheetSnap === 'expanded' ? 'overflow-y-auto no-scrollbar' : 'overflow-y-auto no-scrollbar',
            isPhoneFrame ? 'pb-[34px]' : 'pb-5 safe-bottom',
          )}
        >
          {/* A. Status Hierarchy + Segmented Progress */}
          <div className="space-y-1.5 pb-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h1 className="text-[22px] leading-[28px] font-semibold tracking-[-0.015em] text-[var(--rahi-fg)]">
                  {statusMeta.label}
                </h1>
                <p className="mt-0.5 text-[14px] leading-[19px] text-[var(--rahi-fg)]">
                  {statusMeta.description}
                </p>
                <p className="mt-0.5 text-[13px] text-[var(--rahi-fg-muted)]">
                  {booking.listingTitle} · {timeSubtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSheetSnap((s) => (s === 'expanded' ? 'default' : 'expanded'))
                }
                aria-label={sheetSnap === 'expanded' ? 'Collapse details' : 'Expand details'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-canvas)] cursor-pointer"
              >
                {sheetSnap === 'expanded' ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
              </button>
            </div>

            <div className="pt-1.5">
              <BookingHorizontalProgress
                booking={booking}
                accentHex={serviceTheme.primaryHex}
              />
            </div>
          </div>

          {sheetSnap !== 'collapsed' && (
            <div className="divide-y divide-[var(--rahi-divider)] border-t border-[var(--rahi-divider)]">
              {/* B. Compact Horizontal Provider Section */}
              <div className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={resolveProviderPortrait(provider.avatarUrl)}
                    alt={provider.displayName}
                    className="h-11 w-11 shrink-0 rounded-full object-cover object-top ring-1 ring-[var(--rahi-divider)]"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[15px] font-semibold text-[var(--rahi-fg)]">
                        {provider.displayName}
                      </p>
                      {provider.verificationStatus === 'approved' && (
                        <ShieldCheck
                          size={15}
                          className="shrink-0 text-[#15803D]"
                          aria-label="Verified provider"
                        />
                      )}
                    </div>
                    <p className="flex items-center gap-1 text-[13px] text-[var(--rahi-fg-muted)]">
                      <Star size={12.5} className="fill-[#F59E0B] text-[#F59E0B] shrink-0" />
                      <span className="font-medium text-[var(--rahi-fg)] tabular-nums">
                        {provider.ratingAverage.toFixed(1)}
                      </span>
                      <span>· {provider.reviewCount} reviews</span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label="Call provider"
                    onClick={() => setCallDialogOpen(true)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F1F5F9] text-[#1E3A8A] transition-all hover:bg-[#E2E8F0] active:scale-95 cursor-pointer dark:bg-slate-800 dark:text-blue-300"
                  >
                    <Phone size={17} strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    aria-label="Chat with provider"
                    onClick={() => void handleStartChat()}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F1F5F9] text-[#1E3A8A] transition-all hover:bg-[#E2E8F0] active:scale-95 cursor-pointer dark:bg-slate-800 dark:text-blue-300"
                  >
                    <MessageCircle size={17} strokeWidth={2} />
                  </button>
                </div>
              </div>

              {/* C. Tinted Non-Editable OTP Container + Show QR */}
              <div className="py-3">
                {booking.bookingStatus === 'cancelled' ? (
                  <p className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#B91C1C]">
                    <XCircle size={16} />
                    Booking cancelled
                  </p>
                ) : isVerified ? (
                  <p className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#15803D]">
                    <CheckCircle2 size={16} />
                    Verified via {booking.verifiedMethod?.toUpperCase()}
                    {booking.verifiedAt
                      ? ` · ${formatDateTime(booking.verifiedAt, 'dd MMM, h:mm a', language)}`
                      : ''}
                  </p>
                ) : isExpired ? (
                  <p className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#B45309]">
                    <ShieldAlert size={16} />
                    Verification code expired
                  </p>
                ) : (
                  <div className="rounded-[14px] bg-[var(--rahi-canvas)] px-3.5 py-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-[var(--rahi-fg-muted)]">
                        {codeTitle}
                      </span>
                      <span className="sr-only">4-Digit OTP</span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {Array.from(booking.verificationOtp).map((digit, idx) => (
                          <span
                            key={idx}
                            aria-hidden="true"
                            className="flex h-10 w-9 items-center justify-center rounded-[9px] bg-[var(--rahi-surface-elevated)] text-[18px] font-bold text-[var(--rahi-fg)] shadow-[0_1px_2px_rgba(15,23,42,0.06)] tabular-nums select-none"
                          >
                            {digit}
                          </span>
                        ))}
                        <button
                          type="button"
                          onClick={() => void handleCopy(booking.verificationOtp, codeTitle)}
                          aria-label="Copy OTP"
                          className="ml-0.5 inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--rahi-fg-muted)] transition-all hover:bg-[var(--rahi-surface-elevated)] hover:text-[var(--rahi-fg)] active:scale-95 cursor-pointer"
                        >
                          <Copy size={14} strokeWidth={2} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setQrModalOpen(true)}
                        style={{ color: serviceTheme.primaryHex }}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--rahi-surface-elevated)] px-3 text-[13px] font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-all hover:opacity-90 active:scale-95 cursor-pointer"
                      >
                        <QrCode size={15} />
                        Show QR
                      </button>
                    </div>

                    <p className="text-[12.5px] text-[var(--rahi-fg-muted)]">
                      {verificationInstruction}
                    </p>
                  </div>
                )}
              </div>

              {/* D. Primary Action CTA */}
              <div className="pt-3 pb-1">{primaryActionButton()}</div>

              {/* E. Expanded Secondary Sections (~90% state) */}
              {sheetSnap === 'expanded' && (
                <>
                  <div className="mt-2 py-4 space-y-3 text-[14px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--rahi-fg-muted)]">Booking ID</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(booking.bookingCode, 'Booking ID')}
                        className="inline-flex items-center gap-1.5 font-semibold text-[var(--rahi-fg)] tabular-nums cursor-pointer"
                      >
                        {booking.bookingCode}
                        <Copy size={13} className="text-[var(--rahi-fg-muted)]" />
                      </button>
                    </div>

                    {booking.establishmentName && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="shrink-0 text-[var(--rahi-fg-muted)]">Kitchen</span>
                        <span className="text-right font-semibold text-[var(--rahi-fg)]">
                          {booking.establishmentName}
                        </span>
                      </div>
                    )}

                    {booking.items && booking.items.length > 0 && (
                      <div className="space-y-1.5 rounded-[12px] bg-[var(--rahi-canvas)] p-3">
                        <p className="text-[12.5px] font-semibold text-[var(--rahi-fg-muted)]">
                          Order items ({booking.quantity})
                        </p>
                        {booking.items.map((line) => (
                          <div
                            key={line.listingId}
                            className="flex items-center justify-between gap-3 text-[13.5px]"
                          >
                            <span className="font-medium text-[var(--rahi-fg)]">
                              {line.quantity} × {line.title}
                            </span>
                            <span className="font-semibold text-[var(--rahi-fg)] tabular-nums">
                              {formatCurrencyMinor(line.lineSubtotalMinor, 'INR', language)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-4">
                      <span className="shrink-0 text-[var(--rahi-fg-muted)]">
                        {booking.category === 'food' && booking.fulfillmentMode === 'delivery'
                          ? 'Delivery address'
                          : 'Exact address'}
                      </span>
                      <span className="text-right font-medium text-[var(--rahi-fg)]">
                        {booking.category === 'food' &&
                        booking.fulfillmentMode === 'delivery' &&
                        booking.deliveryAddress
                          ? booking.deliveryAddress
                          : listing.privateAddress || listing.publicLocation.label}
                      </span>
                    </div>

                    {booking.category === 'food' &&
                      booking.fulfillmentMode !== 'delivery' &&
                      listing.category === 'food' &&
                      listing.pickupInstructions && (
                        <div className="flex items-start justify-between gap-4">
                          <span className="shrink-0 text-[var(--rahi-fg-muted)]">
                            Pickup instructions
                          </span>
                          <span className="text-right font-medium text-[var(--rahi-fg)]">
                            {listing.pickupInstructions}
                          </span>
                        </div>
                      )}

                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[var(--rahi-fg-muted)]">Booking time</span>
                      <span className="font-medium text-[var(--rahi-fg)]">
                        {formatDateTime(booking.scheduledAt, 'dd MMM yyyy, h:mm a', language)}
                      </span>
                    </div>

                    {booking.customerNotes && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="shrink-0 text-[var(--rahi-fg-muted)]">Notes</span>
                        <span className="text-right text-[var(--rahi-fg)]">
                          {booking.customerNotes}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="py-4 space-y-3">
                    <h2 className="text-[15px] font-bold text-[var(--rahi-fg)]">
                      Booking timeline
                    </h2>
                    <BookingStatusStepper booking={booking} accentHex={primaryBlue} />
                  </div>

                  <div className="py-4 space-y-2.5 text-[14px]">
                    <h2 className="text-[15px] font-bold text-[var(--rahi-fg)]">
                      Payment summary
                    </h2>
                    <div className="flex justify-between">
                      <span className="text-[var(--rahi-fg-muted)]">
                        Service price ({booking.quantity} ×{' '}
                        {formatCurrencyMinor(booking.unitBasePriceMinor, 'INR', language)})
                      </span>
                      <span className="font-medium text-[var(--rahi-fg)] tabular-nums">
                        {formatCurrencyMinor(booking.baseSubtotalMinor, 'INR', language)}
                      </span>
                    </div>
                    {booking.discountMinor > 0 && (
                      <div className="flex justify-between text-[#15803D]">
                        <span>Discount</span>
                        <span className="font-medium tabular-nums">
                          -{formatCurrencyMinor(booking.discountMinor, 'INR', language)}
                        </span>
                      </div>
                    )}
                    {booking.taxMinor > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[var(--rahi-fg-muted)]">Taxes &amp; charges</span>
                        <span className="font-medium text-[var(--rahi-fg)] tabular-nums">
                          {formatCurrencyMinor(booking.taxMinor, 'INR', language)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[var(--rahi-divider)] pt-2 text-[15px] font-bold">
                      <span className="text-[var(--rahi-fg)]">Total paid</span>
                      <span className="text-[var(--rahi-fg)] tabular-nums">
                        {formatCurrencyMinor(booking.totalPayableMinor, 'INR', language)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-11 whitespace-nowrap"
                        onClick={handleDownloadReceipt}
                      >
                        <Download size={15} />
                        Download receipt
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-11 whitespace-nowrap"
                        onClick={() => navigate(`/app/payments/${booking.transactionId}`)}
                      >
                        <MapPin size={15} />
                        View receipt
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 py-4 sm:flex-row">
                    {canCancel && (
                      <Button
                        variant="secondary"
                        fullWidth
                        className="min-h-[44px] text-[#DC2626] hover:bg-[#FEF2F2]"
                        onClick={() => setCancelOpen(true)}
                      >
                        Cancel Booking
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      fullWidth
                      className="min-h-[44px]"
                      onClick={() => navigate('/app/account/support')}
                    >
                      <HelpCircle size={16} />
                      Help &amp; Support
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </motion.section>

      {/* Show QR Modal */}
      <ModalDialog
        open={qrModalOpen}
        onOpenChange={setQrModalOpen}
        title={`Booking QR · ${booking.bookingCode}`}
        description={verificationInstruction}
      >
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="flex justify-center overflow-hidden">
            <BookingQrCode
              bookingId={booking.id}
              token={booking.verificationQrToken}
              size={188}
            />
          </div>
          <div className="space-y-1">
            <p className="text-[14px] font-semibold text-[var(--rahi-fg)] tabular-nums">
              {codeTitle}: {booking.verificationOtp}
            </p>
            <p className="inline-flex items-center gap-1 text-[12.5px] text-[var(--rahi-fg-muted)]">
              <Clock size={13} />
              Expires {formatDateTime(booking.verificationExpiresAt, 'dd MMM, h:mm a', language)}
            </p>
          </div>
        </div>
      </ModalDialog>

      {/* Call Provider Dialog */}
      <ModalDialog
        open={callDialogOpen}
        onOpenChange={setCallDialogOpen}
        title={`Call ${provider.displayName}`}
        description="Direct coordination number for your confirmed booking."
      >
        <div className="space-y-3">
          <a
            href={`tel:+91${provider.contactPhone}`}
            style={{
              backgroundColor: primaryBlue,
              backgroundImage: serviceTheme?.gradientCss || 'var(--raahi-primary-gradient)',
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] px-4 text-[15px] font-semibold text-white"
          >
            <Phone size={18} />
            Call +91 {provider.contactPhone}
          </a>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => void handleCopy(`+91 ${provider.contactPhone}`, 'Phone number')}
          >
            Copy Phone Number
          </Button>
        </div>
      </ModalDialog>

      {/* Cancellation Confirmation Dialog */}
      <ModalDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this booking?"
        description="Cancelling before verification restores slot availability and initiates a full refund."
      >
        <div className="space-y-4">
          <TextAreaField
            label="Reason for cancellation"
            placeholder="e.g., Change in travel plan or timing"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>
              Keep Booking
            </Button>
            <Button
              variant="destructive"
              loading={cancelling}
              disabled={cancelReason.trim().length < 4}
              onClick={() => void handleCancelBooking()}
            >
              Confirm Cancellation
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
