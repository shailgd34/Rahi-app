import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Car, ChevronRight, Home, UtensilsCrossed } from 'lucide-react';
import type { Booking, ServiceCategory } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { getBookingStatusMeta } from './BookingStatusStepper';
import { cn } from '@/utils/cn';

const ACTIVE_STATUS_SET = new Set([
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
  'otp_verified',
  'handed_over',
  'driver_arriving',
  'driver_arrived',
  'ride_started',
  'check_in_pending',
  'checked_in',
  'checked_out',
]);

function CategoryIcon({ category, className }: { category: ServiceCategory; className?: string }) {
  if (category === 'ride') return <Car size={17} strokeWidth={2} className={className} />;
  if (category === 'stay') return <Home size={17} strokeWidth={2} className={className} />;
  return <UtensilsCrossed size={17} strokeWidth={2} className={className} />;
}

export function isActiveTrackableBooking(booking: Booking): boolean {
  return booking.paymentStatus === 'paid' && ACTIVE_STATUS_SET.has(booking.bookingStatus);
}

interface ActiveBookingTrackerProps {
  isVisible: boolean;
}

export function ActiveBookingTracker({ isVisible }: ActiveBookingTrackerProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = useAuthStore((s) => s.currentUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const activeCategory = useDiscoveryStore((s) => s.activeCategory);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { isPhoneFrame } = useMobileFrame();
  const disableMotion = reducedMotion || isFigmaExportActive();

  const bookingsQuery = useQuery({
    queryKey: ['customer-bookings', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listCustomerBookings(currentUser.id) : []),
    enabled: Boolean(isAuthenticated && currentUser),
  });

  const routeCategory: ServiceCategory | null = location.pathname.startsWith('/app/ride')
    ? 'ride'
    : location.pathname.startsWith('/app/stay')
      ? 'stay'
      : location.pathname.startsWith('/app/food')
        ? 'food'
        : activeCategory === 'food' || activeCategory === 'ride' || activeCategory === 'stay'
          ? activeCategory
          : null;

  const { activeBooking, activeCount } = useMemo(() => {
    const active = (bookingsQuery.data ?? [])
      .filter(isActiveTrackableBooking)
      .sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt).getTime() -
          new Date(a.updatedAt || a.createdAt).getTime(),
      );

    if (active.length === 0) {
      return { activeBooking: null as Booking | null, activeCount: 0 };
    }

    // Show the most recently active booking in the current category first; otherwise fall back to newest active booking
    const categoryMatch = routeCategory
      ? active.find((b) => b.category === routeCategory)
      : undefined;
    const mostRecent = active[0];

    // If a brand-new booking across any category was updated more recently than the category match's seed age, prefer categoryMatch only when same/newer or explicitly on that tab
    const selected = categoryMatch ?? mostRecent;

    return { activeBooking: selected, activeCount: active.length };
  }, [bookingsQuery.data, routeCategory]);

  if (!isVisible || !isAuthenticated || !currentUser || !activeBooking) {
    return null;
  }

  const meta = getBookingStatusMeta(activeBooking);
  const theme = SERVICE_THEMES[activeBooking.category];

  return (
    <AnimatePresence>
      <div
        className={cn(
          'pointer-events-none fixed inset-x-0 z-30 px-4',
          isPhoneFrame
            ? 'bottom-[104px]'
            : 'bottom-[calc(env(safe-area-inset-bottom,0px)+82px)] md:bottom-5 md:left-auto md:right-6 md:w-full md:max-w-[360px] md:px-0',
        )}
      >
        <motion.button
          key={activeBooking.id}
          type="button"
          onClick={() => navigate(`/app/bookings/${activeBooking.id}`)}
          aria-label={`Track active ${activeBooking.category} booking ${activeBooking.listingTitle}`}
          initial={disableMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={disableMotion ? undefined : { opacity: 0, y: 10 }}
          transition={
            disableMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 30 }
          }
          className="pointer-events-auto mx-auto flex w-full max-w-md items-center justify-between gap-3 rounded-[16px] border border-[#E2E8F0]/90 bg-white/95 px-3 py-2.5 text-left shadow-[0_8px_24px_rgba(15,23,42,0.12)] backdrop-blur-md transition-[box-shadow,transform] duration-200 hover:shadow-[0_10px_28px_rgba(15,23,42,0.16)] active:scale-[0.985] cursor-pointer dark:border-slate-700/80 dark:bg-[#1E293B]/95"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px]"
              style={{
                backgroundColor: `${theme.primaryHex}16`,
                color: theme.primaryHex,
              }}
            >
              <CategoryIcon category={activeBooking.category} />
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#16A34A] ring-2 ring-white dark:ring-[#1E293B]"
              />
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-[13px] font-semibold leading-[17px] text-[#0F172A] dark:text-slate-100">
                  {meta.label}
                </p>
                {activeCount > 1 && (
                  <span className="shrink-0 rounded-full bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:bg-slate-800 dark:text-slate-300">
                    +{activeCount - 1}
                  </span>
                )}
              </div>
              <p className="truncate text-[12px] leading-[16px] text-[#64748B] dark:text-slate-400">
                {activeBooking.listingTitle} · {meta.description}
              </p>
            </div>
          </div>

          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold text-white"
            style={{
              backgroundColor: theme.primaryHex,
              backgroundImage: theme.gradientCss,
            }}
          >
            Track
            <ChevronRight size={14} strokeWidth={2.2} />
          </span>
        </motion.button>
      </div>
    </AnimatePresence>
  );
}
