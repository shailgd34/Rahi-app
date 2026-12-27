import { motion } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';
import type { Booking, ServiceCategory } from '@/types/domain';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { AnimatedSuccessIllustration } from '@/components/shared/AnimatedSuccessIllustration';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

const CATEGORY_COPY: Record<
  ServiceCategory,
  { heading: string; subtitle: string; ctaLabel: string }
> = {
  food: {
    heading: "You're all set!",
    subtitle: 'Your food order is confirmed.',
    ctaLabel: 'Track your order',
  },
  ride: {
    heading: 'Ready to ride!',
    subtitle: 'Your ride is confirmed.',
    ctaLabel: 'View your ride',
  },
  stay: {
    heading: "You're booked!",
    subtitle: 'Your stay is confirmed.',
    ctaLabel: 'View your booking',
  },
};

export function BookingConfirmedScreen({
  booking,
  onPrimaryAction,
  onBackHome,
}: {
  booking: Booking;
  onPrimaryAction: () => void;
  onBackHome: () => void;
}) {
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { isPhoneFrame } = useMobileFrame();

  const copy = CATEGORY_COPY[booking.category];
  const serviceTheme = SERVICE_THEMES[booking.category];
  const thumbFallback =
    booking.category === 'food'
      ? '/assets/food/special-thali.webp'
      : booking.category === 'ride'
        ? '/assets/rides/indore-bhopal-sedan.webp'
        : '/assets/stays/furnished-room.webp';

  return (
    <div
      className={cn(
        'relative mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between bg-[var(--rahi-surface-elevated)] px-5 text-[var(--rahi-fg)]',
        isPhoneFrame ? 'min-h-full pt-8 pb-10' : 'min-h-dvh py-8 safe-top safe-bottom',
      )}
    >
      {/* Centered Confirmation Content (prevents layout shifts during animation) */}
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center text-center">
        <AnimatedSuccessIllustration
          reducedMotion={reducedMotion}
          accentHex={serviceTheme.primaryHex}
          sizeClass="h-[160px] w-[160px]"
        />

        {/* 5. Expressive Success Heading (bottom-to-top fade) */}
        <motion.h1
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { delay: 0.68, duration: 0.32, ease: [0.22, 1, 0.36, 1] }
          }
          className="mt-2 text-[24px] leading-[32px] font-bold tracking-[-0.015em] text-[var(--rahi-fg)]"
        >
          {copy.heading}
        </motion.h1>

        {/* 6. Supporting Text (slight delay) */}
        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { delay: 0.82, duration: 0.3, ease: [0.22, 1, 0.36, 1] }
          }
          className="mt-1.5 text-[15px] leading-[22px] text-[var(--rahi-fg-muted)]"
        >
          {copy.subtitle}
        </motion.p>

        {/* 7. Compact Minimal Booking Summary (no commission lines, no heavy card borders) */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { delay: 0.98, duration: 0.34, ease: [0.22, 1, 0.36, 1] }
          }
          className="mt-7 flex w-full items-center justify-between gap-3 rounded-[16px] bg-[var(--rahi-canvas)] px-3.5 py-3 text-left"
        >
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={booking.listingImage || thumbFallback}
              alt={booking.listingTitle}
              className="h-12 w-12 shrink-0 rounded-[10px] object-cover bg-[#E2E8F0]"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="truncate text-[14.5px] font-semibold text-[var(--rahi-fg)]">
                {booking.listingTitle}
              </p>
              <p className="truncate text-[12.5px] text-[var(--rahi-fg-muted)]">
                {formatDateTime(booking.scheduledAt, 'dd MMM, h:mm a', language)} ·{' '}
                {booking.bookingCode}
              </p>
            </div>
          </div>

          <div className="shrink-0 text-right space-y-0.5">
            <p className="text-[14.5px] font-semibold text-[var(--rahi-fg)] tabular-nums">
              {formatCurrencyMinor(booking.totalPayableMinor, 'INR', language)}
            </p>
            <p className="inline-flex items-center justify-end gap-1 text-[12px] font-medium text-[#15803D]">
              <CheckCircle2 size={12} strokeWidth={2.3} />
              Paid
            </p>
          </div>
        </motion.div>
      </div>

      {/* 8. Primary CTA + Back to Home near bottom safe area */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { delay: 1.22, duration: 0.32, ease: [0.22, 1, 0.36, 1] }
        }
        className="mx-auto w-full max-w-sm space-y-1.5 pt-4"
      >
        <Button
          fullWidth
          size="lg"
          style={{
            backgroundColor: serviceTheme.primaryHex || '#1E3A8A',
            backgroundImage: serviceTheme.gradientCss || 'var(--rahi-grad-primary)',
          }}
          onClick={onPrimaryAction}
          className="min-h-[52px] rounded-[12px] text-[15.5px] font-semibold"
        >
          {copy.ctaLabel}
        </Button>

        <button
          type="button"
          onClick={onBackHome}
          className="flex min-h-[42px] w-full items-center justify-center text-[14px] font-semibold text-[var(--rahi-action-primary)] hover:underline cursor-pointer"
        >
          Back to Home
        </button>
      </motion.div>
    </div>
  );
}
