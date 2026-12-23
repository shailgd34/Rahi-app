import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Copy,
  Lock,
  LogIn,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
  type LucideIcon,
} from 'lucide-react';
import type { ProviderProfile } from '@/types/domain';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

const DEFAULT_PORTRAIT_URL = '/assets/avatars/user-aarav.jpg';

export function resolveProviderPortrait(avatarUrl?: string): string {
  if (!avatarUrl) return DEFAULT_PORTRAIT_URL;
  // Never show a random property/food/vehicle photo as the owner's avatar
  const lower = avatarUrl.toLowerCase();
  if (
    lower.includes('/food/') ||
    lower.includes('/stays/') ||
    lower.includes('/rides/') ||
    lower.includes('food-') ||
    lower.includes('stay-') ||
    lower.includes('ride-')
  ) {
    return DEFAULT_PORTRAIT_URL;
  }
  return avatarUrl;
}

export function DetailSection({
  title,
  rightMeta,
  children,
  divider = false,
  className,
}: {
  title?: string;
  rightMeta?: string;
  children: React.ReactNode;
  divider?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'space-y-4',
        divider && 'border-t border-[var(--rahi-divider)] pt-6',
        className,
      )}
    >
      {title && (
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[20px] leading-[26px] font-bold text-[var(--rahi-fg)]">{title}</h2>
          {rightMeta && (
            <span className="text-[14px] font-medium text-[var(--rahi-fg-muted)]">{rightMeta}</span>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

export function PriceDisplay({
  price,
  suffix,
}: {
  price: string;
  suffix?: string;
}) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-[26px] leading-[32px] font-bold tracking-[-0.02em] text-[var(--rahi-fg)] tabular-nums">
        {price}
      </span>
      {suffix && (
        <span className="text-[15px] leading-[21px] font-normal text-[var(--rahi-fg-muted)]">
          {suffix}
        </span>
      )}
    </div>
  );
}

export function InformationTile({
  icon: Icon,
  label,
  value,
  tone = 'neutral',
}: {
  icon: LucideIcon;
  label?: string;
  value: string;
  tone?: 'neutral' | 'positive';
}) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-[var(--rahi-divider)] bg-[var(--rahi-canvas)]/70 px-3.5 py-3">
      <Icon
        size={20}
        strokeWidth={1.75}
        className={cn(
          'shrink-0',
          tone === 'positive' ? 'text-[var(--rahi-success)]' : 'text-[var(--rahi-fg-muted)]',
        )}
      />
      <div className="min-w-0">
        {label && (
          <p className="text-[14px] leading-[19px] font-normal text-[var(--rahi-fg-muted)]">
            {label}
          </p>
        )}
        <p
          className={cn(
            'text-[15.5px] leading-[22px] font-medium break-words',
            tone === 'positive' ? 'text-[var(--rahi-success)]' : 'text-[var(--rahi-fg)]',
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

export function ExpandableDescription({
  text,
  threshold = 155,
}: {
  text: string;
  threshold?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const cleanText = text.trim();
  const isLong = cleanText.length > threshold;

  return (
    <div>
      <p
        className={cn(
          'text-[15.5px] leading-[26px] font-normal text-[var(--rahi-fg-muted)]',
          isLong && !expanded && 'line-clamp-3',
        )}
      >
        {cleanText}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-2 inline-flex min-h-[36px] items-center text-[15px] font-semibold text-[var(--rahi-action-primary)] underline underline-offset-4 hover:opacity-80 cursor-pointer"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

export function RouteTimeline({
  originLabel,
  destinationLabel,
  stops,
  accentColor,
}: {
  originLabel: string;
  destinationLabel: string;
  stops: string[];
  accentColor: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-stretch gap-3">
        <div className="flex flex-col items-center py-1" aria-hidden="true">
          <span
            style={{ backgroundColor: accentColor }}
            className="h-3 w-3 shrink-0 rounded-full"
          />
          <span className="my-1 w-[2px] flex-1 bg-[var(--rahi-border)]" />
          <span
            style={{ borderColor: accentColor }}
            className="h-3 w-3 shrink-0 rounded-full border-2 bg-[var(--rahi-surface-elevated)]"
          />
        </div>

        <div className="flex flex-1 flex-col justify-between gap-4">
          <div>
            <p className="text-[14px] font-normal text-[var(--rahi-fg-muted)]">Pickup</p>
            <p className="text-[16px] leading-[22px] font-medium text-[var(--rahi-fg)]">
              {originLabel}
            </p>
          </div>
          <div>
            <p className="text-[14px] font-normal text-[var(--rahi-fg-muted)]">Drop-off</p>
            <p className="text-[16px] leading-[22px] font-medium text-[var(--rahi-fg)]">
              {destinationLabel}
            </p>
          </div>
        </div>
      </div>

      {stops.length > 0 && (
        <p className="text-[15px] leading-[22px] text-[var(--rahi-fg-muted)]">
          Via {stops.join(', ')}
        </p>
      )}
    </div>
  );
}

export function GuestBlurredRow({
  label,
  blurredPlaceholder = '24/B Scheme 54, Near Main Circle',
  onLoginClick,
}: {
  label: string;
  blurredPlaceholder?: string;
  onLoginClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onLoginClick}
      className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-[var(--rahi-divider)] bg-[var(--rahi-canvas)]/75 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--rahi-canvas)] cursor-pointer"
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--rahi-fg-muted)]">
          <Lock size={13} strokeWidth={2} className="shrink-0 text-[var(--rahi-action-primary)]" />
          <span>{label}</span>
        </div>
        <p
          aria-hidden="true"
          className="truncate text-[14.5px] font-medium text-[var(--rahi-fg)] blur-[5px] select-none pointer-events-none"
        >
          {blurredPlaceholder}
        </p>
      </div>
      <span className="shrink-0 rounded-full bg-[var(--rahi-surface-elevated)] px-2.5 py-1 text-[12.5px] font-semibold text-[var(--rahi-action-primary)] ring-1 ring-[var(--rahi-divider)]">
        Login to view
      </span>
    </button>
  );
}

export function ProviderProfileBlock({
  sectionTitle,
  provider,
  isGuest = false,
  onViewProfile,
  onLoginClick,
}: {
  sectionTitle: string;
  provider: ProviderProfile;
  isGuest?: boolean;
  onViewProfile: () => void;
  onLoginClick?: () => void;
}) {
  const portraitSrc = resolveProviderPortrait(provider.avatarUrl);

  return (
    <DetailSection title={sectionTitle} divider>
      <div className="flex items-center justify-between gap-4 pt-1">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full ring-1 ring-[var(--rahi-divider)]">
            <img
              src={portraitSrc}
              alt={isGuest ? 'Hidden provider portrait' : provider.displayName}
              className={cn(
                'h-full w-full object-cover object-top',
                isGuest && 'blur-[4px] scale-105 select-none pointer-events-none',
              )}
            />
            {isGuest && (
              <span
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center bg-slate-900/20 text-white"
              >
                <Lock size={16} strokeWidth={2.2} />
              </span>
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {isGuest ? (
                <p
                  aria-label="Provider name hidden until login"
                  className="truncate text-[18px] leading-[24px] font-bold text-[var(--rahi-fg)] blur-[5px] select-none pointer-events-none"
                >
                  Verified Provider
                </p>
              ) : (
                <p className="truncate text-[18px] leading-[24px] font-bold text-[var(--rahi-fg)]">
                  {provider.displayName}
                </p>
              )}
              {provider.verificationStatus === 'approved' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--rahi-success-tint)] px-2.5 py-0.5 text-[13px] font-medium text-[var(--rahi-success)]">
                  <ShieldCheck size={14} strokeWidth={2} />
                  Verified
                </span>
              )}
            </div>

            <p className="flex items-center gap-1.5 text-[14.5px] leading-[20px] text-[var(--rahi-fg-muted)]">
              <Star size={15} className="fill-[#F59E0B] text-[#F59E0B] shrink-0" />
              <span className="font-medium text-[var(--rahi-fg)]">
                {provider.ratingAverage.toFixed(1)}
              </span>
              <span>· {provider.reviewCount} reviews</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={isGuest && onLoginClick ? onLoginClick : onViewProfile}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1 px-1 text-[15px] font-semibold text-[var(--rahi-action-primary)] hover:underline underline-offset-4 cursor-pointer"
        >
          <span>{isGuest ? 'Sign in' : 'View Profile'}</span>
          <ChevronRight size={16} strokeWidth={2.25} />
        </button>
      </div>
    </DetailSection>
  );
}

export function LockedGuestDetailsBlock({
  addressLabel = 'Exact Address',
  onLoginClick,
}: {
  addressLabel?: string;
  onLoginClick: () => void;
}) {
  return (
    <DetailSection divider>
      <div className="rounded-[16px] border border-[var(--rahi-divider)] bg-[var(--rahi-canvas)] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[19px] leading-[24px] font-bold text-[var(--rahi-fg)]">
            Contact Details
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--rahi-surface-elevated)] px-2.5 py-1 text-[13px] font-semibold text-[var(--rahi-action-primary)] ring-1 ring-[var(--rahi-divider)]">
            <Lock size={13} strokeWidth={2.1} />
            Login required
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-[14px] font-normal text-[var(--rahi-fg-muted)]">Phone</p>
            <p
              aria-hidden="true"
              className="mt-0.5 text-[16px] font-medium text-[var(--rahi-fg)] blur-[5px] select-none pointer-events-none tabular-nums"
            >
              +91 98260 44556
            </p>
          </div>

          <div>
            <p className="text-[14px] font-normal text-[var(--rahi-fg-muted)]">{addressLabel}</p>
            <p
              aria-hidden="true"
              className="mt-0.5 text-[16px] leading-[24px] font-normal text-[var(--rahi-fg)] blur-[5px] select-none pointer-events-none"
            >
              Plot 24, Scheme 54, Behind Main Market Lane
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLoginClick}
          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--rahi-surface-elevated)] px-4 text-[14.5px] font-semibold text-[var(--rahi-action-primary)] ring-1 ring-[var(--rahi-divider)] transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer"
        >
          <Lock size={15} strokeWidth={2} />
          <span>Sign in to view contact & exact address</span>
        </button>
      </div>
    </DetailSection>
  );
}

export function ContactDetailsBlock({
  phone,
  address,
  onCopyPhone,
}: {
  phone: string;
  address?: string;
  onCopyPhone: () => void;
}) {
  return (
    <DetailSection divider>
      <div className="rounded-[16px] border border-[var(--rahi-divider)] bg-[var(--rahi-canvas)] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[19px] leading-[24px] font-bold text-[var(--rahi-fg)]">
            Contact Details
          </h2>
          <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--rahi-success)]">
            <CheckCircle2 size={16} />
            Unlocked
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[14px] font-normal text-[var(--rahi-fg-muted)]">Phone</p>
            <p className="text-[16px] font-medium text-[var(--rahi-fg)] tabular-nums">
              +91 {phone}
            </p>
          </div>
          <button
            type="button"
            onClick={onCopyPhone}
            aria-label="Copy phone number"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer"
          >
            <Copy size={19} strokeWidth={1.85} />
          </button>
        </div>

        {address && (
          <div>
            <p className="text-[14px] font-normal text-[var(--rahi-fg-muted)]">Address</p>
            <p className="mt-0.5 text-[16px] leading-[24px] font-normal text-[var(--rahi-fg)] break-words">
              {address}
            </p>
          </div>
        )}
      </div>
    </DetailSection>
  );
}

export interface DetailReviewItem {
  id: string;
  author: string;
  rating: number;
  date: string;
  verified: boolean;
  text: string;
}

export function ReviewSection({
  ratingAverage,
  reviewCount,
  attributionLabel,
  reviews,
  onSeeAll,
  onGiveReview,
}: {
  ratingAverage: number;
  reviewCount: number;
  attributionLabel: string;
  reviews: DetailReviewItem[];
  onSeeAll: () => void;
  onGiveReview?: () => void;
}) {
  return (
    <DetailSection
      title="Reviews"
      rightMeta={`★ ${ratingAverage.toFixed(1)} · ${reviewCount} reviews`}
      divider
    >
      <p className="text-[14.5px] text-[var(--rahi-fg-muted)]">{attributionLabel}</p>

      {reviews.length === 0 ? (
        <div className="space-y-3">
          <p className="text-[15px] text-[var(--rahi-fg-muted)]">No reviews yet.</p>
          {onGiveReview && (
            <button
              type="button"
              onClick={onGiveReview}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[12px] border border-[var(--rahi-divider)] bg-[var(--rahi-canvas)] px-4 text-[15px] font-semibold text-[var(--rahi-action-primary)] hover:bg-[var(--rahi-surface)] cursor-pointer"
            >
              Give Review
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="divide-y divide-[var(--rahi-divider)]">
            {reviews.slice(0, 2).map((rev) => (
              <div key={rev.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--rahi-canvas)] text-[15px] font-semibold text-[var(--rahi-fg)]">
                      {rev.author.slice(0, 1)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[16px] font-semibold text-[var(--rahi-fg)]">
                        {rev.author}
                      </p>
                      <p className="text-[14px] text-[var(--rahi-fg-muted)]">
                        {rev.date}
                        {rev.verified ? ' · Verified' : ''}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 text-[15px] font-semibold text-[var(--rahi-fg)]">
                    <Star size={16} className="fill-[#F59E0B] text-[#F59E0B]" />
                    {rev.rating.toFixed(1)}
                  </span>
                </div>

                <p className="mt-2.5 text-[15.5px] leading-[24px] font-normal text-[var(--rahi-fg)]">
                  {rev.text}
                </p>
              </div>
            ))}
          </div>

          <div className={reviewCount > 2 && onGiveReview ? 'grid grid-cols-2 gap-3' : 'space-y-2'}>
            {reviewCount > 2 && (
              <button
                type="button"
                onClick={onSeeAll}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[12px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-4 text-[15px] font-semibold text-[var(--rahi-fg)] hover:bg-[var(--rahi-canvas)] cursor-pointer"
              >
                See All ({reviewCount})
              </button>
            )}
            {onGiveReview && (
              <button
                type="button"
                onClick={onGiveReview}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[12px] bg-[var(--rahi-surface-alt)] px-4 text-[15px] font-semibold text-[var(--rahi-action-primary)] hover:opacity-90 cursor-pointer"
              >
                Give Review
              </button>
            )}
          </div>
        </div>
      )}
    </DetailSection>
  );
}

export function StickyContactBar({
  isGuest = false,
  isUnlocked,
  isUnavailable,
  unlockFeeFormatted,
  accentColor,
  isPhoneFrame,
  onLogin,
  onUnlock,
  onCall,
  onChat,
}: {
  isGuest?: boolean;
  isUnlocked: boolean;
  isUnavailable: boolean;
  unlockFeeFormatted: string;
  accentColor: string;
  isPhoneFrame: boolean;
  onLogin?: () => void;
  onUnlock: () => void;
  onCall: () => void;
  onChat: () => void;
}) {
  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 border-t border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-4 pt-3 shadow-[0_-2px_12px_rgba(15,23,42,0.05)]',
        isPhoneFrame ? 'pb-4' : 'pb-3 safe-bottom',
      )}
    >
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        {isGuest ? (
          <>
            <div className="min-w-0 shrink-0">
              <p className="text-[15px] font-semibold leading-tight text-[var(--rahi-fg)]">
                Details hidden
              </p>
              <p className="text-[13px] font-normal text-[var(--rahi-fg-muted)]">
                Sign in to view all
              </p>
            </div>
            <Button
              fullWidth
              size="lg"
              className="min-h-[52px]"
              style={{ backgroundColor: accentColor }}
              onClick={onLogin}
            >
              <LogIn size={19} strokeWidth={2} />
              Login
            </Button>
          </>
        ) : isUnlocked ? (
          <>
            <Button
              variant="secondary"
              size="lg"
              className="flex-1 min-h-[52px]"
              onClick={onCall}
            >
              <Phone size={20} strokeWidth={2} />
              Call
            </Button>
            <Button
              size="lg"
              className="flex-1 min-h-[52px]"
              style={{ backgroundColor: accentColor }}
              onClick={onChat}
            >
              <MessageCircle size={20} strokeWidth={2} />
              Chat
            </Button>
          </>
        ) : (
          <>
            <div className="shrink-0">
              <p className="text-[22px] font-bold leading-tight text-[var(--rahi-fg)] tabular-nums">
                {unlockFeeFormatted}
              </p>
              <p className="text-[14px] font-normal text-[var(--rahi-fg-muted)]">Contact Fee</p>
            </div>
            <Button
              fullWidth
              size="lg"
              disabled={isUnavailable}
              className="min-h-[52px]"
              style={isUnavailable ? undefined : { backgroundColor: accentColor }}
              onClick={onUnlock}
            >
              {isUnavailable ? 'Unavailable' : `Unlock Contact · ${unlockFeeFormatted}`}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
