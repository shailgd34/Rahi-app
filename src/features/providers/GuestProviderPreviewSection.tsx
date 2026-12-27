import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CalendarCheck, Eye } from 'lucide-react';
import { SAMPLE_PROVIDER_LISTINGS } from '@/features/listings/sampleProviderListings';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { formatCurrencyMinor } from '@/utils/format';

function formatSamplePrice(category: 'food' | 'ride' | 'stay', priceMinor: number): string {
  const formatted = formatCurrencyMinor(priceMinor, 'INR', 'en');
  if (category === 'food') return `${formatted}/plate`;
  if (category === 'ride') return `${formatted}/seat`;
  return `${formatted}/month`;
}

/**
 * Custom cohesive 60x60 SVG: Step 01 — List your service (Soft blue palette)
 */
function StepListIllustrationSvg() {
  return (
    <svg viewBox="0 0 64 64" fill="none" className="h-[60px] w-[60px] shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#EFF6FF" />
      <rect x="14" y="13" width="32" height="38" rx="6" fill="#DBEAFE" />
      <rect x="18" y="17" width="24" height="12" rx="3.5" fill="#93C5FD" />
      <rect x="18" y="33" width="16" height="3.5" rx="1.75" fill="#1E3A8A" />
      <rect x="18" y="39.5" width="20" height="3" rx="1.5" fill="#60A5FA" />
      <circle cx="45" cy="43" r="9.5" fill="#1E3A8A" stroke="#EFF6FF" strokeWidth="2.5" />
      <path d="M45 39V47M41 43H49" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Custom cohesive 60x60 SVG: Step 02 — Verify your identity (Soft lavender palette)
 */
function StepVerifyIllustrationSvg() {
  return (
    <svg viewBox="0 0 64 64" fill="none" className="h-[60px] w-[60px] shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#F5F3FF" />
      <path
        d="M32 12L48 18.5V31.5C48 41.8 40.9 50.1 32 53C23.1 50.1 16 41.8 16 31.5V18.5L32 12Z"
        fill="#DDD6FE"
      />
      <path
        d="M32 16.5L44 21.5V31.2C44 39.2 38.6 45.8 32 48.2C25.4 45.8 20 39.2 20 31.2V21.5L32 16.5Z"
        fill="#7C3AED"
      />
      <path
        d="M26.5 32.2L30.2 35.8L38 28"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Custom cohesive 60x60 SVG: Step 03 — Connect & earn (Soft emerald green palette)
 */
function StepEarnIllustrationSvg() {
  return (
    <svg viewBox="0 0 64 64" fill="none" className="h-[60px] w-[60px] shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#ECFDF5" />
      {/* Wallet / Earning Card */}
      <rect x="13" y="21" width="34" height="26" rx="6" fill="#A7F3D0" />
      <rect x="16" y="25" width="32" height="22" rx="5.5" fill="#10B981" />
      <rect x="36" y="32.5" width="13" height="7" rx="3.5" fill="#065F46" />
      <circle cx="40.5" cy="36" r="1.5" fill="#ECFDF5" />
      {/* Rupee Coin Accent */}
      <circle cx="44" cy="20" r="9.5" fill="#059669" stroke="#ECFDF5" strokeWidth="2.5" />
      <text
        x="44"
        y="24"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11.5"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        ₹
      </text>
    </svg>
  );
}

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'List your service',
    desc: 'Add food, rides or stays and set your price.',
    renderSvg: () => <StepListIllustrationSvg />,
  },
  {
    num: '02',
    title: 'Verify your identity',
    desc: 'Complete a one-time identity verification.',
    renderSvg: () => <StepVerifyIllustrationSvg />,
  },
  {
    num: '03',
    title: 'Connect & earn',
    desc: 'Connect with nearby customers and start earning.',
    renderSvg: () => <StepEarnIllustrationSvg />,
  },
] as const;

interface GuestProviderPreviewSectionProps {
  showSamples?: boolean;
}

export function GuestProviderPreviewSection({ showSamples = true }: GuestProviderPreviewSectionProps) {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentUser = useAuthStore((s) => s.currentUser);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const sysReduced = useReducedMotion();

  const disableMotion = Boolean(reducedMotion || sysReduced || isFigmaExportActive());
  const isSignedIn = Boolean(isAuthenticated && currentUser);

  const sampleServices = SAMPLE_PROVIDER_LISTINGS.filter((item) => item.status === 'active').slice(
    0,
    3,
  );

  const handleStartListing = () => {
    if (isSignedIn) {
      navigate('/provider/services/new');
      return;
    }
    openAuthSheet('/provider/services/new');
  };

  return (
    <div className="space-y-4">
      {/* Sample Services Preview (Guest mode only) */}
      {showSamples && (
      <section aria-label="Sample services preview" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-[18px] leading-[24px] font-semibold tracking-[-0.015em] text-[var(--rahi-fg)]">
              Sample listings
            </h2>
            <span className="rounded-full bg-[var(--rahi-surface-alt)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--rahi-action-primary)]">
              Preview
            </span>
          </div>
          <button
            type="button"
            onClick={handleStartListing}
            className="inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--rahi-action-primary)] cursor-pointer"
          >
            <span>Create Listing</span>
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="space-y-2.5">
          {sampleServices.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={handleStartListing}
              className="flex w-full items-center gap-3 rounded-[16px] bg-[var(--rahi-surface-elevated)] p-3 text-left shadow-[var(--rahi-shadow-card)] transition-transform active:scale-[0.985] cursor-pointer"
            >
              <img
                src={item.images[0]}
                alt={item.title}
                className="h-16 w-16 shrink-0 rounded-[12px] object-cover bg-[var(--rahi-surface)]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[15px] font-semibold text-[var(--rahi-fg)]">
                    {item.title}
                  </p>
                  <span className="shrink-0 rounded-full bg-[var(--rahi-green-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--rahi-green-fg)]">
                    Sample
                  </span>
                </div>
                <p className="mt-0.5 text-[14px] font-bold text-[var(--rahi-fg)]">
                  {formatSamplePrice(item.category, item.priceMinor)}
                </p>
                <div className="mt-1 flex items-center gap-3 text-[13px] font-medium text-[var(--rahi-fg-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Eye size={14} />
                    {item.viewCount} views
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarCheck size={14} />
                    {item.unlockCount} bookings
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
      )}

      {/* 3-Step Visual How It Works Card */}
      <section
        aria-labelledby="how-it-works-heading"
        className="rounded-[18px] bg-[var(--rahi-surface-elevated)] p-4 shadow-[var(--rahi-shadow-card)]"
      >
        <div>
          <h2
            id="how-it-works-heading"
            style={{ fontFamily: 'var(--rahi-font-heading)' }}
            className="text-[22px] leading-[28px] font-semibold tracking-[-0.015em] text-[var(--rahi-fg)]"
          >
            How it works
          </h2>
          <p className="mt-1 text-[14px] leading-[20px] font-normal text-[var(--rahi-fg-muted)]">
            Get started in 3 simple steps.
          </p>
        </div>

        {/* Vertical Stepper Journey */}
        <div className="relative mt-5">
          {/* Animated Vertical Connecting Stepper Line */}
          <motion.div
            aria-hidden="true"
            initial={disableMotion ? false : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={
              disableMotion
                ? { duration: 0 }
                : { duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ transformOrigin: 'top' }}
            className="absolute top-6 bottom-8 left-[15px] w-[1.5px] bg-[var(--rahi-border-strong)]"
          />

          <ol className="space-y-5">
            {JOURNEY_STEPS.map((step, idx) => (
              <motion.li
                key={step.num}
                initial={disableMotion ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={
                  disableMotion
                    ? { duration: 0 }
                    : { duration: 0.32, delay: idx * 0.14, ease: [0.22, 1, 0.36, 1] }
                }
                className="relative flex items-start gap-3.5"
              >
                {/* Step Number Node */}
                <span className="relative z-10 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] text-[12px] font-semibold tabular-nums text-[var(--rahi-fg)]">
                  {step.num}
                </span>

                {/* Step Copy + Custom Illustration */}
                <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)]">
                      {step.title}
                    </p>
                    <p className="mt-1 text-[14px] leading-[20px] font-normal text-[var(--rahi-fg-muted)]">
                      {step.desc}
                    </p>
                  </div>

                  <motion.div
                    initial={disableMotion ? false : { opacity: 0, scale: 0.88 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={
                      disableMotion
                        ? { duration: 0 }
                        : { duration: 0.34, delay: idx * 0.14 + 0.06, ease: [0.22, 1, 0.36, 1] }
                    }
                    className="shrink-0"
                  >
                    {step.renderSvg()}
                  </motion.div>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>

        {/* Start Listing CTA & Helper Note */}
        <div className="mt-5 space-y-2">
          <motion.button
            type="button"
            whileTap={disableMotion ? undefined : { scale: 0.985 }}
            transition={{ duration: 0.12 }}
            onClick={handleStartListing}
            style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
            className="inline-flex h-[52px] w-full items-center justify-center rounded-[14px] bg-[#1E3A8A] px-5 text-[16px] font-semibold text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rahi-focus-ring)] cursor-pointer"
          >
            Start Listing
          </motion.button>
          {!isSignedIn && (
            <p className="text-center text-[13.5px] leading-[18px] text-[var(--rahi-fg-muted)]">
              Sign in to create your first listing.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
