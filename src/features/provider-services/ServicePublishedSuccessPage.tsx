import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { ArrowRight, Clock } from 'lucide-react';
import type { Listing } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { AnimatedSuccessIllustration } from '@/components/shared/AnimatedSuccessIllustration';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

function getPriceUnit(listing: Listing): string {
  if (listing.category === 'food') return '/plate';
  if (listing.category === 'ride') return '/seat';
  return listing.billingPeriod === 'night' ? '/night' : '/month';
}

export function ServicePublishedSuccessPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { isPhoneFrame } = useMobileFrame();

  const detailQuery = useQuery({
    queryKey: ['published-service-detail', id, currentUser?.id],
    queryFn: () =>
      id
        ? rahiService.getListingDetail(id, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(id),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto min-h-full max-w-md bg-[var(--rahi-surface-elevated)] px-5 pt-16 space-y-5">
        <SkeletonLoader className="mx-auto h-36 w-36 rounded-full" />
        <SkeletonLoader className="h-24 rounded-[16px]" />
      </div>
    );
  }

  const listing = detailQuery.data?.listing;
  const category = listing?.category ?? 'food';
  const theme = SERVICE_THEMES[category];
  const isLive = !listing || listing.status === 'active';
  const isDraft = listing?.status === 'draft';

  const heading = isLive
    ? "You're live!"
    : isDraft
      ? 'Draft saved'
      : 'Submitted for review';
  const subtitle = isLive
    ? 'Your service is now available to nearby customers.'
    : isDraft
      ? 'Complete verification or continue editing anytime.'
      : 'We are reviewing your service before publishing it live.';

  const unit = listing ? getPriceUnit(listing) : '';

  return (
    <main
      id="main-content"
      className={cn(
        'mx-auto flex w-full max-w-md flex-1 flex-col justify-between bg-[var(--rahi-surface-elevated)] px-5 text-[var(--rahi-fg)]',
        isPhoneFrame ? 'min-h-full pt-8 pb-8' : 'min-h-dvh py-8 safe-top safe-bottom',
      )}
    >
      <div className="my-auto flex w-full flex-col items-center space-y-6 text-center">
        {isLive ? (
          <AnimatedSuccessIllustration
            reducedMotion={reducedMotion}
            accentHex={theme.lightHex}
            sizeClass="h-[152px] w-[152px]"
          />
        ) : (
          <motion.div
            initial={reducedMotion ? false : { scale: 0.75, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-24 w-24 items-center justify-center rounded-full bg-[#FFFBEB] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300"
          >
            <Clock className="h-11 w-11" />
          </motion.div>
        )}

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { delay: isLive ? 0.55 : 0.1, duration: 0.32, ease: [0.22, 1, 0.36, 1] }
          }
          className="space-y-1.5"
        >
          <h1 className="text-[24px] leading-[32px] font-bold tracking-[-0.015em] text-[var(--rahi-fg)]">
            {heading}
          </h1>
          <p className="text-[15px] leading-[22px] text-[var(--rahi-fg-muted)]">
            {subtitle}
          </p>
        </motion.div>

        {listing && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { delay: isLive ? 0.72 : 0.18, duration: 0.3, ease: [0.22, 1, 0.36, 1] }
            }
            className="w-full rounded-[16px] border border-[var(--rahi-divider)] bg-[var(--rahi-canvas)] p-3.5 text-left"
          >
            <div className="flex items-center gap-3">
              <img
                src={listing.images[0]}
                alt={listing.title}
                className="h-14 w-14 shrink-0 rounded-[12px] object-cover bg-[var(--rahi-surface)]"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[15.5px] font-semibold text-[var(--rahi-fg)]">
                    {listing.title}
                  </p>
                  {isLive && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11.5px] font-semibold text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#15803D] dark:bg-emerald-400" />
                      Live
                    </span>
                  )}
                </div>

                <p className="text-[14px] font-semibold text-[var(--rahi-fg)] tabular-nums">
                  {formatCurrencyMinor(listing.priceMinor, listing.currency, language)}
                  <span className="font-normal text-[var(--rahi-fg-muted)]">{unit}</span>
                </p>

                {listing.expiresAt && !isDraft && (
                  <p className="text-[12.5px] text-[var(--rahi-fg-muted)]">
                    Active until {formatDateTime(listing.expiresAt, 'dd MMM yyyy', language)}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <motion.div
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={reducedMotion ? { duration: 0 } : { delay: isLive ? 0.85 : 0.25, duration: 0.25 }}
        className="w-full space-y-2 pt-4"
      >
        <Button
          fullWidth
          size="lg"
          category={category}
          onClick={() => navigate('/provider/services', { replace: true })}
          className="min-h-[52px]"
        >
          View My Services
          <ArrowRight className="h-4 w-4" />
        </Button>

        <button
          type="button"
          onClick={() => navigate('/provider', { replace: true })}
          className="flex min-h-[42px] w-full items-center justify-center text-[14px] font-semibold text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)] hover:underline cursor-pointer"
        >
          Back to Dashboard
        </button>
      </motion.div>
    </main>
  );
}
