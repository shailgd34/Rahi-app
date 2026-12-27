import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft } from '@phosphor-icons/react';
import { BedDouble, Car, Check, HelpCircle, Utensils, X } from 'lucide-react';
import type { ServiceCategory, UserRole } from '@/types/domain';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { Button } from '@/components/ui/Button';
import { GradientIcon } from '@/components/ui/GradientIcon';
import { cn } from '@/utils/cn';

/** 3D-style transparent SVG illustration: friendly user holding a smartphone with Food, Ride & Stay bubbles */
function UserRoleCardIllustration({
  selected,
  className = 'h-[88px] w-[88px]',
}: {
  selected: boolean;
  className?: string;
}) {
  const uid = useId();
  return (
    <svg viewBox="0 0 112 112" fill="none" className={cn('shrink-0', className)} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-phone`} x1="34" y1="18" x2="78" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id={`${uid}-screen`} x1="40" y1="22" x2="72" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EFF6FF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id={`${uid}-shirt`} x1="16" y1="62" x2="64" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={`${uid}-skin`} x1="22" y1="30" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft Contact Ground Shadow */}
      <ellipse cx="56" cy="99" rx="40" ry="7.5" fill={`url(#${uid}-shadow)`} />

      {/* Subtle Soft Halo Behind Elements */}
      <circle
        cx="56"
        cy="56"
        r="44"
        fill={selected ? '#DBEAFE' : '#F1F5F9'}
        fillOpacity={selected ? '0.68' : '0.72'}
      />

      {/* Smartphone Mockup on Right */}
      <rect x="48" y="18" width="40" height="72" rx="9" fill={`url(#${uid}-phone)`} />
      <rect x="51" y="21" width="34" height="66" rx="6.5" fill={`url(#${uid}-screen)`} />
      <rect x="61" y="22.5" width="14" height="3" rx="1.5" fill="#1E293B" />

      {/* Mini UI Rows inside Smartphone */}
      <rect x="55" y="30" width="26" height="10" rx="3" fill="#FFFFFF" />
      <rect x="58" y="33" width="12" height="4" rx="2" fill="#2563EB" />
      <rect x="55" y="44" width="26" height="10" rx="3" fill="#FFFFFF" />
      <rect x="58" y="47" width="15" height="4" rx="2" fill="#7C3AED" />
      <rect x="55" y="58" width="26" height="10" rx="3" fill="#FFFFFF" />
      <rect x="58" y="61" width="10" height="4" rx="2" fill="#E11D48" />
      <rect x="55" y="74" width="26" height="7" rx="3.5" fill="#2563EB" />

      {/* Friendly User Character Holding Smartphone */}
      <path
        d="M16 93C16 74 26 64 40 64C48 64 55 68 59 74V93H16Z"
        fill={`url(#${uid}-shirt)`}
      />
      {/* Friendly Hand Touching Screen */}
      <ellipse cx="52" cy="70" rx="7" ry="4.5" transform="rotate(-18 52 70)" fill="#FBBF24" />
      {/* Neck & Smiling Face */}
      <rect x="33" y="55" width="9" height="10" rx="4" fill="#F59E0B" />
      <circle cx="38" cy="44" r="13.5" fill={`url(#${uid}-skin)`} />
      {/* Hair */}
      <path
        d="M25 42C25 33.5 31 28 38.5 28C45.5 28 51 33 51.5 40C47 36.5 38 35.5 29 40L25 42Z"
        fill="#0F172A"
      />
      {/* Eyes & Warm Smile */}
      <circle cx="34.5" cy="44" r="1.6" fill="#0F172A" />
      <circle cx="43.5" cy="44" r="1.6" fill="#0F172A" />
      <path d="M35 49.5C37 51.5 41 51.5 43 49.5" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" />

      {/* Floating Category Mini-Badges: Stay (Pink Top Right), Ride (Purple Top Left), Food (Blue Mid Right) */}
      <g>
        <circle cx="88" cy="24" r="10.5" fill="#FFF1F2" stroke="#FECDD3" strokeWidth="1.2" />
        <path d="M82.5 25L88 20L93.5 25V29.5H82.5V25Z" fill="#E11D48" />
        <rect x="86.5" y="25.5" width="3" height="4" rx="0.6" fill="#FFFFFF" />
      </g>
      <g>
        <circle cx="23" cy="26" r="10" fill="#F5F3FF" stroke="#DDD6FE" strokeWidth="1.2" />
        <rect x="17" y="24" width="12" height="5" rx="2.2" fill="#7C3AED" />
        <circle cx="19.5" cy="29.5" r="1.6" fill="#3B0764" />
        <circle cx="26.5" cy="29.5" r="1.6" fill="#3B0764" />
      </g>
      <g>
        <circle cx="92" cy="70" r="10.5" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="1.2" />
        <circle cx="92" cy="70" r="5.5" fill="#2563EB" />
        <circle cx="90.5" cy="69" r="1.6" fill="#FDE047" />
        <circle cx="93.5" cy="71" r="1.5" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

/** 3D-style transparent SVG illustration: modern vendor storefront counter with rupee earnings coin */
function ProviderRoleCardIllustration({
  selected,
  className = 'h-[88px] w-[88px]',
}: {
  selected: boolean;
  className?: string;
}) {
  const uid = useId();
  return (
    <svg viewBox="0 0 112 112" fill="none" className={cn('shrink-0', className)} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-awning`} x1="18" y1="22" x2="88" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={`${uid}-wall`} x1="22" y1="42" x2="82" y2="94" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id={`${uid}-coin`} x1="70" y1="18" x2="100" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft Contact Ground Shadow */}
      <ellipse cx="56" cy="99" rx="40" ry="7.5" fill={`url(#${uid}-shadow)`} />

      {/* Clean Circle Halo */}
      <circle
        cx="56"
        cy="56"
        r="44"
        fill={selected ? '#DBEAFE' : '#F1F5F9'}
        fillOpacity={selected ? '0.68' : '0.72'}
      />

      {/* Storefront Base Plinth */}
      <rect x="19" y="88" width="64" height="6.5" rx="3" fill="#93C5FD" />

      {/* Storefront Body */}
      <rect x="23" y="44" width="56" height="45" rx="5" fill={`url(#${uid}-wall)`} stroke="#BFDBFE" strokeWidth="1.2" />

      {/* Friendly Provider Behind Counter Window */}
      <rect x="28" y="49" width="29" height="23" rx="3.5" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1" />
      <circle cx="42.5" cy="57" r="4.8" fill="#F59E0B" />
      <path d="M35 72C35 66.5 38.5 63.5 42.5 63.5C46.5 63.5 50 66.5 50 72H35Z" fill="#2563EB" />
      {/* Serving Counter Shelf */}
      <rect x="26" y="70" width="33" height="4" rx="2" fill="#1E3A8A" />

      {/* Entrance Door */}
      <rect x="61" y="51" width="13" height="38" rx="2.5" fill="#1E3A8A" />
      <circle cx="64.5" cy="70" r="1.4" fill="#FDE047" />

      {/* 3D Striped Awning Canopy */}
      <path
        d="M17 31C17 28 19.5 26 22.5 26H79.5C82.5 26 85 28 85 31L88 44C88 47 85.5 49 82.5 49H19.5C16.5 49 14 47 14 44L17 31Z"
        fill={`url(#${uid}-awning)`}
      />
      <path d="M29 26L27 49M43 26V49M58 26V49M72 26L74 49" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="2.4" />

      {/* Floating Earnings Rupee Coin Badge */}
      <g>
        <circle cx="85" cy="34" r="14" fill="#ECFDF5" />
        <circle cx="85" cy="34" r="11.5" fill={`url(#${uid}-coin)`} stroke="#FFFFFF" strokeWidth="1.8" />
        <text
          x="85"
          y="39"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="14"
          fontWeight="700"
          fontFamily="sans-serif"
        >
          ₹
        </text>
      </g>
    </svg>
  );
}

const ROLE_CARDS: Array<{
  id: UserRole;
  title: string;
  subtitle: string;
  sheetHeading: string;
  ctaLabel: string;
  bullets: Array<{ category: ServiceCategory; text: string }>;
}> = [
  {
    id: 'customer',
    title: 'User',
    subtitle: 'Find food, book rides and discover stays.',
    sheetHeading: 'Explore with Raahi',
    ctaLabel: 'Start Exploring',
    bullets: [
      { category: 'food', text: 'Discover fresh meals nearby.' },
      { category: 'ride', text: 'Find and book shared rides.' },
      { category: 'stay', text: 'Explore comfortable stays.' },
    ],
  },
  {
    id: 'provider',
    title: 'Service Provider',
    subtitle: 'Offer food, rides or stays and start earning.',
    sheetHeading: 'Start earning with Raahi',
    ctaLabel: 'Become a Provider',
    bullets: [
      { category: 'food', text: 'Offer homemade or restaurant meals.' },
      { category: 'ride', text: 'Share rides and available seats.' },
      { category: 'stay', text: 'Host guests in your available space.' },
    ],
  },
];

export function RoleSelectionPage() {
  const navigate = useNavigate();
  const { currentUser, isAuthenticated, intendedRole, setIntendedRole, setIntendedDestination } =
    useAuthStore();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const sysReduced = useReducedMotion();
  const { portalContainer } = useMobileFrame();
  const disableMotion = Boolean(reducedMotion || sysReduced || isFigmaExportActive());

  const [selectedRole, setSelectedRole] = useState<UserRole>(intendedRole ?? 'customer');
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const activeConfig = ROLE_CARDS.find((r) => r.id === selectedRole) ?? ROLE_CARDS[0]!;

  const proceedWithRole = (roleToUse: UserRole) => {
    setIntendedRole(roleToUse);
    setRoleSheetOpen(false);

    if (roleToUse === 'customer') {
      setIntendedDestination('/app');
      navigate('/app');
      return;
    }

    if (isAuthenticated && currentUser) {
      const dest = currentUser.providerOnboardingCompleted ? '/provider' : '/provider/register';
      setIntendedDestination(dest);
      navigate(dest);
      return;
    }

    setIntendedDestination('/provider/register');
    navigate('/auth');
  };

  const handleCardSelect = (roleId: UserRole) => {
    setSelectedRole(roleId);
    setIntendedRole(roleId);
    setRoleSheetOpen(true);
  };

  return (
    <main
      id="main-content"
      className="flex min-h-full w-full flex-1 flex-col justify-between bg-white px-4 pt-3 pb-4 dark:bg-[var(--rahi-canvas)]"
    >
      <motion.div
        initial={disableMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={disableMotion ? { duration: 0 } : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Top Bar: Back Button Left + Contextual Help Button Right */}
        <header className="flex h-11 items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/language')}
            aria-label="Back to language selection"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rahi-border)] bg-white text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer dark:bg-[var(--rahi-surface-elevated)]"
          >
            <ArrowLeft className="h-5 w-5" weight="bold" />
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Help choosing a role"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rahi-border)] bg-white text-[var(--rahi-fg)] transition-colors hover:bg-[var(--rahi-surface)] cursor-pointer dark:bg-[var(--rahi-surface-elevated)]"
          >
            <HelpCircle className="h-5.5 w-5.5" strokeWidth={2} />
          </button>
        </header>

        {/* Heading & Description */}
        <section className="mt-5">
          <h1
            style={{ fontFamily: 'var(--rahi-font-heading)' }}
            className="text-[24px] leading-[32px] font-bold tracking-[-0.015em] text-[#0F172A] dark:text-[var(--rahi-fg)]"
          >
            How would you like to use Raahi?
          </h1>
          <p className="mt-1.5 text-[15px] leading-[22px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
            You can switch roles anytime.
          </p>
        </section>

        {/* Two Spacious Horizontal Selectable Cards (Text Left, 3D-Style Illustration Right, Zero Default Shadows) */}
        <section
          role="radiogroup"
          aria-label="How would you like to use Raahi?"
          className="mt-5 space-y-3.5"
        >
          {ROLE_CARDS.map((card, idx) => {
            const isSelected = selectedRole === card.id;
            return (
              <motion.button
                key={card.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                initial={disableMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                whileTap={disableMotion ? undefined : { scale: 0.988 }}
                transition={
                  disableMotion
                    ? { duration: 0 }
                    : { duration: 0.28, delay: idx * 0.07, ease: [0.22, 1, 0.36, 1] }
                }
                onClick={() => handleCardSelect(card.id)}
                className={cn(
                  'relative flex min-h-[128px] w-full items-center justify-between gap-3 rounded-[18px] border px-4 py-3.5 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]',
                  isSelected
                    ? 'border-[1.5px] border-[#1E3A8A] bg-[#EFF6FF] dark:border-[#60A5FA] dark:bg-[#1E3A8A]/25'
                    : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1] dark:border-slate-700 dark:bg-[var(--rahi-surface-elevated)]',
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col justify-center">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      style={
                        isSelected
                          ? { backgroundImage: 'var(--raahi-primary-gradient)' }
                          : undefined
                      }
                      className={cn(
                        'flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full border transition-all duration-150',
                        isSelected
                          ? 'border-transparent text-white'
                          : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                      )}
                    >
                      {isSelected && <Check size={12} strokeWidth={3} />}
                    </span>
                    <p
                      className={cn(
                        'text-[17px] leading-[23px] font-bold tracking-[-0.01em]',
                        isSelected
                          ? 'text-[#1E3A8A] dark:text-blue-200'
                          : 'text-[#0F172A] dark:text-[var(--rahi-fg)]',
                      )}
                    >
                      {card.title}
                    </p>
                  </div>
                  <p className="mt-1.5 pl-8 text-[14px] leading-[20px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                    {card.subtitle}
                  </p>
                </div>

                <motion.div
                  animate={
                    disableMotion ? undefined : { scale: isSelected ? 1.04 : 1 }
                  }
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  className="shrink-0"
                >
                  {card.id === 'customer' ? (
                    <UserRoleCardIllustration selected={isSelected} className="h-[88px] w-[88px]" />
                  ) : (
                    <ProviderRoleCardIllustration
                      selected={isSelected}
                      className="h-[88px] w-[88px]"
                    />
                  )}
                </motion.div>
              </motion.button>
            );
          })}
        </section>
      </motion.div>

      {/* Fixed Bottom Dynamic Primary CTA + Helper Text */}
      <footer className="sticky bottom-0 z-20 mt-4 space-y-2.5 bg-white/95 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xs dark:bg-[var(--rahi-canvas)]/95">
        <Button
          fullWidth
          size="lg"
          onClick={() => proceedWithRole(selectedRole)}
          className="h-[54px] rounded-[14px] text-[16px]"
        >
          {activeConfig.ctaLabel}
        </Button>

        <p className="text-center text-[13.5px] leading-[19px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
          You can switch roles anytime.
        </p>
      </footer>

      {/* Role-Specific Bottom Sheet */}
      <DialogPrimitive.Root
        open={roleSheetOpen}
        modal={!isFigmaExportActive()}
        onOpenChange={setRoleSheetOpen}
      >
        <AnimatePresence>
          {roleSheetOpen && (
            <DialogPrimitive.Portal container={portalContainer ?? undefined} forceMount>
              <DialogPrimitive.Overlay asChild>
                <motion.div
                  initial={disableMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={disableMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: disableMotion ? 0 : 0.22 }}
                  className="fixed inset-0 z-50 bg-slate-950/45"
                />
              </DialogPrimitive.Overlay>

              <DialogPrimitive.Content
                asChild
                onOpenAutoFocus={(e) => {
                  if (isFigmaExportActive()) e.preventDefault();
                }}
              >
                <motion.section
                  aria-label={activeConfig.sheetHeading}
                  initial={disableMotion ? false : { y: '100%' }}
                  animate={{ y: 0 }}
                  exit={disableMotion ? undefined : { y: '100%' }}
                  transition={
                    disableMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 360, damping: 32 }
                  }
                  drag={disableMotion ? false : 'y'}
                  dragDirectionLock
                  dragConstraints={{ top: 0, bottom: 260 }}
                  dragElastic={0.08}
                  onDragEnd={(_, info) => {
                    if (info.offset.y > 70 || info.velocity.y > 300) {
                      setRoleSheetOpen(false);
                    }
                  }}
                  className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-xl rounded-t-[24px] bg-[var(--rahi-surface-elevated)] px-4 pt-3 pb-6 shadow-[var(--rahi-shadow-sheet)] focus:outline-none safe-bottom"
                >
                  <div
                    className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--rahi-border-strong)]"
                    aria-hidden="true"
                  />

                  <div className="flex items-start justify-between gap-3">
                    <DialogPrimitive.Title
                      style={{ fontFamily: 'var(--rahi-font-heading)' }}
                      className="text-[22px] leading-[28px] font-semibold tracking-[-0.015em] text-[var(--rahi-fg)]"
                    >
                      {activeConfig.sheetHeading}
                    </DialogPrimitive.Title>

                    <DialogPrimitive.Close
                      aria-label="Close role overview"
                      className="inline-flex h-10 w-10 -mr-2 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] transition-colors hover:bg-[var(--rahi-surface)] hover:text-[var(--rahi-fg)] cursor-pointer"
                    >
                      <X size={20} strokeWidth={2} />
                    </DialogPrimitive.Close>
                  </div>
                  <DialogPrimitive.Description className="sr-only">
                    {activeConfig.subtitle}
                  </DialogPrimitive.Description>

                  <div className="mt-4 divide-y divide-[var(--rahi-border)]">
                    {activeConfig.bullets.map((item) => {
                      const CatIcon =
                        item.category === 'food'
                          ? Utensils
                          : item.category === 'ride'
                            ? Car
                            : BedDouble;
                      const bgTint =
                        item.category === 'food'
                          ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/25'
                          : item.category === 'ride'
                            ? 'bg-[#F5F3FF] dark:bg-[#4C1D95]/30'
                            : 'bg-[#FFF1F2] dark:bg-[#BE185D]/25';
                      return (
                        <div key={item.category} className="flex items-center gap-3.5 py-3.5">
                          <span
                            className={cn(
                              'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                              bgTint,
                            )}
                          >
                            <GradientIcon icon={CatIcon} variant={item.category} size={20} strokeWidth={2} />
                          </span>
                          <p className="text-[15px] leading-[21px] font-medium text-[var(--rahi-fg)]">
                            {item.text}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 space-y-3">
                    <p className="text-center text-[13.5px] leading-[19px] text-[var(--rahi-fg-muted)]">
                      You can switch roles anytime.
                    </p>

                    <Button
                      fullWidth
                      size="lg"
                      onClick={() => proceedWithRole(selectedRole)}
                      className="h-[52px] rounded-[14px] text-[16px]"
                    >
                      {activeConfig.ctaLabel}
                    </Button>
                  </div>
                </motion.section>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          )}
        </AnimatePresence>
      </DialogPrimitive.Root>

      {/* General Help Bottom Sheet (top-right Help icon only) */}
      <DialogPrimitive.Root open={helpOpen} modal={!isFigmaExportActive()} onOpenChange={setHelpOpen}>
        <AnimatePresence>
          {helpOpen && (
            <DialogPrimitive.Portal container={portalContainer ?? undefined} forceMount>
              <DialogPrimitive.Overlay asChild>
                <motion.div
                  initial={disableMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={disableMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: disableMotion ? 0 : 0.22 }}
                  className="fixed inset-0 z-50 bg-slate-950/45"
                />
              </DialogPrimitive.Overlay>

              <DialogPrimitive.Content
                asChild
                onOpenAutoFocus={(e) => {
                  if (isFigmaExportActive()) e.preventDefault();
                }}
              >
                <motion.section
                  aria-label="Role guide"
                  initial={disableMotion ? false : { y: '100%' }}
                  animate={{ y: 0 }}
                  exit={disableMotion ? undefined : { y: '100%' }}
                  transition={
                    disableMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 360, damping: 32 }
                  }
                  drag={disableMotion ? false : 'y'}
                  dragDirectionLock
                  dragConstraints={{ top: 0, bottom: 260 }}
                  dragElastic={0.08}
                  onDragEnd={(_, info) => {
                    if (info.offset.y > 70 || info.velocity.y > 300) {
                      setHelpOpen(false);
                    }
                  }}
                  className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-xl rounded-t-[24px] bg-[var(--rahi-surface-elevated)] px-4 pt-3 pb-6 shadow-[var(--rahi-shadow-sheet)] focus:outline-none safe-bottom"
                >
                  <div
                    className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--rahi-border-strong)]"
                    aria-hidden="true"
                  />

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <DialogPrimitive.Title
                        style={{ fontFamily: 'var(--rahi-font-heading)' }}
                        className="text-[22px] leading-[28px] font-semibold tracking-[-0.015em] text-[var(--rahi-fg)]"
                      >
                        Choosing your role
                      </DialogPrimitive.Title>
                      <DialogPrimitive.Description className="mt-1 text-[14.5px] leading-[20px] text-[var(--rahi-fg-muted)]">
                        Pick the option that fits how you want to use Raahi today.
                      </DialogPrimitive.Description>
                    </div>

                    <DialogPrimitive.Close
                      aria-label="Close help"
                      className="inline-flex h-10 w-10 -mr-2 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] transition-colors hover:bg-[var(--rahi-surface)] hover:text-[var(--rahi-fg)] cursor-pointer"
                    >
                      <X size={20} strokeWidth={2} />
                    </DialogPrimitive.Close>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[#E2E8F0] bg-[#EFF6FF]/60 p-3.5 dark:border-slate-700 dark:bg-[#1E3A8A]/20">
                      <div className="min-w-0 flex-1">
                        <p className="text-[16px] leading-[22px] font-bold text-[#1E3A8A] dark:text-blue-200">
                          User
                        </p>
                        <p className="mt-0.5 text-[14px] leading-[20px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                          Find food, book rides and discover stays.
                        </p>
                      </div>
                      <UserRoleCardIllustration selected className="h-[64px] w-[64px]" />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-[16px] border border-[#E2E8F0] bg-[#EFF6FF]/60 p-3.5 dark:border-slate-700 dark:bg-[#1E3A8A]/20">
                      <div className="min-w-0 flex-1">
                        <p className="text-[16px] leading-[22px] font-bold text-[#1E3A8A] dark:text-blue-200">
                          Service Provider
                        </p>
                        <p className="mt-0.5 text-[14px] leading-[20px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                          Offer food, rides or stays and start earning.
                        </p>
                      </div>
                      <ProviderRoleCardIllustration selected className="h-[64px] w-[64px]" />
                    </div>
                  </div>

                  <div className="mt-3 space-y-3">
                    <p className="text-center text-[13.5px] leading-[19px] text-[var(--rahi-fg-muted)]">
                      You can switch roles anytime.
                    </p>

                    <Button
                      fullWidth
                      size="lg"
                      onClick={() => setHelpOpen(false)}
                      className="h-[52px] rounded-[14px] text-[16px]"
                    >
                      Got it
                    </Button>
                  </div>
                </motion.section>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          )}
        </AnimatePresence>
      </DialogPrimitive.Root>
    </main>
  );
}
