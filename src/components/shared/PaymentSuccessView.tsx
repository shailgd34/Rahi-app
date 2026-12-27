import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Car, Clock, Home, Pause, Play, Utensils } from 'lucide-react';
import type { ServiceCategory } from '@/types/domain';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { PaymentSuccessAnimation } from '@/components/shared/PaymentSuccessAnimation';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

export interface PaymentSuccessServiceSummary {
  title: string;
  validityLabel?: string;
  category: ServiceCategory;
  iconColorHex?: string;
}

export interface PaymentSuccessViewProps {
  amountFormatted: string;
  heading: string;
  description: string;
  meshBackground: string;
  reducedMotion: boolean;
  isPhoneFrame: boolean;
  statusTone?: 'success' | 'pending';
  serviceSummary?: PaymentSuccessServiceSummary;
  detailsCard?: ReactNode;
  redirectSeconds: number;
  totalRedirectSeconds?: number;
  redirectPaused: boolean;
  onToggleRedirectPause: () => void;
  countdownVariant?: 'progress_pill' | 'text_button';
  primaryLabel: string;
  primaryColorHex?: string;
  onPrimaryClick: () => void;
  secondaryLabel?: string;
  onSecondaryClick?: () => void;
}

const CATEGORY_ICON_MAP = {
  food: Utensils,
  ride: Car,
  stay: Home,
} as const;

export function PaymentSuccessView({
  amountFormatted,
  heading,
  description,
  meshBackground,
  reducedMotion,
  isPhoneFrame,
  statusTone = 'success',
  serviceSummary,
  detailsCard,
  redirectSeconds,
  totalRedirectSeconds = 10,
  redirectPaused,
  onToggleRedirectPause,
  countdownVariant = 'progress_pill',
  primaryLabel,
  primaryColorHex = '#1E3A8A',
  onPrimaryClick,
  secondaryLabel,
  onSecondaryClick,
}: PaymentSuccessViewProps) {
  const theme = usePreferencesStore((s) => s.theme);
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const ServiceIcon = serviceSummary ? CATEGORY_ICON_MAP[serviceSummary.category] : null;
  const progressPct = Math.max(
    0,
    Math.min(100, ((totalRedirectSeconds - redirectSeconds) / totalRedirectSeconds) * 100),
  );

  const resolvedBackground = isDark
    ? [
        'radial-gradient(circle at 50% 22%, rgba(22, 163, 74, 0.14) 0%, transparent 48%)',
        'radial-gradient(circle at 16% 18%, rgba(30, 58, 138, 0.30) 0%, transparent 56%)',
        'linear-gradient(155deg, #0F172A 0%, #111C33 55%, #0F172A 100%)',
      ].join(', ')
    : meshBackground;

  return (
    <div
      style={{ backgroundColor: isDark ? '#0F172A' : '#FFFFFF', backgroundImage: resolvedBackground }}
      className={cn(
        'relative mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between px-4 text-[var(--rahi-fg)]',
        !reducedMotion && 'rahi-success-mesh',
        isPhoneFrame ? 'min-h-full pt-8 pb-10' : 'min-h-dvh py-8 safe-top safe-bottom',
      )}
    >
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center text-center">
        {statusTone === 'success' ? (
          <PaymentSuccessAnimation />
        ) : (
          <motion.div
            initial={reducedMotion ? false : { scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.32 }}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309] dark:bg-amber-500/20 dark:text-amber-300"
          >
            <Clock className="h-10 w-10" />
          </motion.div>
        )}

        {/* Status Heading, Confirmation & Amount */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: reducedMotion ? 0 : 0.22,
            duration: reducedMotion ? 0 : 0.36,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mt-3 space-y-1.5"
        >
          <p className="text-[32px] leading-[38px] font-bold tracking-[-0.02em] text-[var(--rahi-fg)] tabular-nums">
            {amountFormatted}
          </p>
          <h1 className="text-[22px] leading-[28px] font-bold text-[var(--rahi-fg)]">{heading}</h1>
          <p className="text-[14px] leading-[20px] text-[var(--rahi-fg-muted)]">{description}</p>
        </motion.div>

        {/* Compact Service Summary (No Receipt Box) */}
        {serviceSummary && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: reducedMotion ? 0 : 0.32,
              duration: reducedMotion ? 0 : 0.32,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-5 inline-flex max-w-full items-center gap-2.5 rounded-full bg-[#F8FAFC] px-4 py-2 text-[14px] dark:bg-[#1E293B]"
          >
            {ServiceIcon && (
              <ServiceIcon
                size={18}
                strokeWidth={2}
                style={{ color: serviceSummary.iconColorHex ?? '#1E3A8A' }}
                className="shrink-0"
              />
            )}
            <span className="truncate font-semibold text-[var(--rahi-fg)]">{serviceSummary.title}</span>
            {serviceSummary.validityLabel && (
              <span className="shrink-0 text-[var(--rahi-fg-muted)]">· {serviceSummary.validityLabel}</span>
            )}
          </motion.div>
        )}

        {detailsCard}

        {/* Live 10s Countdown */}
        {countdownVariant === 'progress_pill' ? (
          <div className="mt-7 w-full max-w-[240px] space-y-2">
            <div className="flex items-center justify-center gap-2">
              <p aria-live="polite" className="text-[14px] font-medium text-[var(--rahi-fg-muted)] tabular-nums">
                {redirectPaused
                  ? 'Auto-redirect paused'
                  : `Redirecting in ${redirectSeconds}s`}
              </p>
              <button
                type="button"
                onClick={onToggleRedirectPause}
                aria-label={redirectPaused ? 'Resume auto-redirect' : 'Pause auto-redirect'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] transition-colors hover:bg-[#F1F5F9] hover:text-[var(--rahi-fg)] dark:hover:bg-[#1E293B] cursor-pointer"
              >
                {redirectPaused ? <Play size={14} /> : <Pause size={14} />}
              </button>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#334155]">
              <div
                className="h-full rounded-full bg-[#1E3A8A] transition-[width] duration-700 ease-linear dark:bg-[#3B82F6]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-1.5 text-center">
            <p
              aria-live="polite"
              className="text-[14px] leading-[20px] font-medium text-[var(--rahi-fg-muted)] tabular-nums"
            >
              {redirectPaused
                ? 'Automatic redirect stopped.'
                : `You will be redirected in ${redirectSeconds} ${redirectSeconds === 1 ? 'second' : 'seconds'}.`}
            </p>
            {!redirectPaused && (
              <button
                type="button"
                onClick={onToggleRedirectPause}
                className="inline-flex min-h-[44px] items-center justify-center px-3 text-[14px] font-semibold text-[var(--rahi-fg)] underline-offset-4 hover:underline cursor-pointer"
              >
                Stop auto-redirect
              </button>
            )}
          </div>
        )}
      </div>

      {/* Primary & Secondary Actions */}
      <div className="mx-auto w-full max-w-sm space-y-2 pt-4">
        <Button
          fullWidth
          size="lg"
          style={{
            backgroundColor: primaryColorHex,
            backgroundImage: 'var(--raahi-primary-gradient)',
            color: '#FFFFFF',
          }}
          onClick={onPrimaryClick}
          className="min-h-[52px]"
        >
          {primaryLabel}
        </Button>
        {secondaryLabel && onSecondaryClick && (
          <button
            type="button"
            onClick={onSecondaryClick}
            className="w-full min-h-[44px] text-center text-[14px] font-semibold text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)] cursor-pointer"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
