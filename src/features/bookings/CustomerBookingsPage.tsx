import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, ChevronRight, KeyRound } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { AccountPageHeader } from '@/features/account/AccountPageHeader';
import { getBookingStatusMeta } from './BookingStatusStepper';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

type BookingTab = 'active' | 'completed' | 'cancelled';

export function CustomerBookingsPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const [tab, setTab] = useState<BookingTab>('active');

  const bookingsQuery = useQuery({
    queryKey: ['customer-bookings', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listCustomerBookings(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const filtered = useMemo(() => {
    const items = bookingsQuery.data ?? [];
    if (tab === 'completed') {
      return items.filter((b) => b.bookingStatus === 'completed');
    }
    if (tab === 'cancelled') {
      return items.filter((b) => b.bookingStatus === 'cancelled');
    }
    return items.filter(
      (b) => b.bookingStatus !== 'completed' && b.bookingStatus !== 'cancelled',
    );
  }, [bookingsQuery.data, tab]);

  const tabs: Array<{ id: BookingTab; label: string }> = [
    { id: 'active', label: 'Active' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-24">
      <AccountPageHeader title="My Bookings" />

      <div className="flex border-b border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-4">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'relative min-h-[44px] px-4 text-[14px] transition-colors cursor-pointer',
                active
                  ? 'font-semibold text-[var(--rahi-action-primary)]'
                  : 'font-medium text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
              )}
            >
              {item.label}
              {active && (
                <span className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-[var(--rahi-action-primary)]" />
              )}
            </button>
          );
        })}
      </div>

      <main className="mx-auto max-w-2xl px-4 pt-5 space-y-3.5">
        {bookingsQuery.isLoading ? (
          <SkeletonLoader className="h-44 rounded-[16px]" />
        ) : filtered.length === 0 ? (
          <div className="rounded-[16px] border border-[#E5E7EB] bg-[var(--rahi-surface-elevated)] p-8 text-center space-y-3 dark:border-slate-800">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--rahi-canvas)] text-[var(--rahi-fg-muted)]">
              <CalendarCheck size={22} strokeWidth={1.75} />
            </span>
            <h2 className="text-[17px] font-bold text-[var(--rahi-fg)]">No {tab} bookings</h2>
            <p className="text-[14px] text-[var(--rahi-fg-muted)]">
              Bookings for homemade food, shared rides, and verified stays appear here with your OTP &amp; QR code.
            </p>
            <Link
              to="/app/food"
              className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] px-4 text-[14px] font-semibold text-white hover:opacity-95"
            >
              Explore Nearby Services
            </Link>
          </div>
        ) : (
          filtered.map((booking) => {
            const meta = getBookingStatusMeta(booking);
            return (
              <Link
                key={booking.id}
                to={`/app/bookings/${booking.id}`}
                className="service-card flex items-center justify-between gap-3 rounded-[16px] border border-[#E5E7EB] bg-[var(--rahi-surface-elevated)] p-4 dark:border-slate-800"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <img
                    src={booking.listingImage || '/assets/food/special-thali.webp'}
                    alt={booking.listingTitle}
                    className="h-14 w-14 shrink-0 rounded-[12px] object-cover"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[12px] font-semibold uppercase tracking-wide text-[var(--rahi-fg-muted)]">
                        {booking.bookingCode}
                      </span>
                      <span
                        className={cn(
                          'text-[12px] font-semibold',
                          meta.tone === 'success'
                            ? 'text-[#15803D]'
                            : meta.tone === 'danger'
                              ? 'text-[#B91C1C]'
                              : 'text-[#1E3A8A]',
                        )}
                      >
                        · {meta.label}
                      </span>
                    </div>
                    <p className="truncate text-[15.5px] font-semibold text-[var(--rahi-fg)]">
                      {booking.listingTitle}
                    </p>
                    <p className="truncate text-[13.5px] text-[var(--rahi-fg-muted)]">
                      {booking.serviceSummary} · {formatDateTime(booking.scheduledAt, 'dd MMM, h:mm a', language)}
                    </p>
                    {booking.verificationStatus === 'pending' && booking.bookingStatus !== 'cancelled' && (
                      <p className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#1E3A8A] tabular-nums">
                        <KeyRound size={13} />
                        OTP: {booking.verificationOtp}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="text-[15px] font-bold text-[var(--rahi-fg)] tabular-nums">
                    {formatCurrencyMinor(booking.totalPayableMinor, booking.currency, language)}
                  </span>
                  <ChevronRight size={18} className="text-[var(--rahi-fg-muted)]" />
                </div>
              </Link>
            );
          })
        )}
      </main>
    </div>
  );
}
