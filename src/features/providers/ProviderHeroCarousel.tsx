import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Plus } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

type CategoryId = 'food' | 'stay' | 'ride';

interface StackedCategoryCard {
  id: CategoryId;
  label: string;
  to: string;
  cardClass: string;
  badgeClass: string;
}

const CATEGORIES: StackedCategoryCard[] = [
  {
    id: 'food',
    label: 'Food',
    to: '/provider/services/new/food',
    cardClass:
      'bg-[#EFF6FF] border-[#BFDBFE] dark:bg-[#172554] dark:border-[#3B82F6]/45',
    badgeClass:
      'bg-white text-[#1E3A8A] dark:bg-[#0F172A] dark:text-[#93C5FD]',
  },
  {
    id: 'stay',
    label: 'Stay',
    to: '/provider/services/new/stay',
    cardClass:
      'bg-[#FFF1F2] border-[#FECDD3] dark:bg-[#4C0519] dark:border-[#E11D48]/45',
    badgeClass:
      'bg-white text-[#BE185D] dark:bg-[#0F172A] dark:text-[#FECDD3]',
  },
  {
    id: 'ride',
    label: 'Ride',
    to: '/provider/services/new/ride',
    cardClass:
      'bg-[#F5F3FF] border-[#DDD6FE] dark:bg-[#2E1065] dark:border-[#7C3AED]/45',
    badgeClass:
      'bg-white text-[#4C1D95] dark:bg-[#0F172A] dark:text-[#DDD6FE]',
  },
];

// Fan-shaped arrangement: 0 = Front Center (larger), 1 = Right Back, 2 = Left Back
const FAN_SLOTS = [
  { x: 0, y: 0, rotate: 0, scale: 1, zIndex: 30 },
  { x: 86, y: 14, rotate: 10, scale: 0.85, zIndex: 20 },
  { x: -86, y: 14, rotate: -10, scale: 0.85, zIndex: 10 },
] as const;

function FoodHeroIllustration() {
  return (
    <svg viewBox="0 0 144 122" fill="none" className="h-[116px] w-[136px]" aria-hidden="true">
      <defs>
        <linearGradient id="rahiStackFoodDome" x1="32" y1="36" x2="114" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
      </defs>

      {/* Soft table shadow */}
      <ellipse cx="72" cy="106" rx="52" ry="8" fill="#1E3A8A" fillOpacity="0.14" />

      {/* Warm steam ribbons */}
      <path
        d="M54 32 C51 24, 58 18, 54 10"
        stroke="#1E3A8A"
        strokeOpacity="0.42"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M72 28 C76 20, 69 13, 73 5"
        stroke="#2563EB"
        strokeOpacity="0.5"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M90 32 C87 24, 93 18, 89 10"
        stroke="#1E3A8A"
        strokeOpacity="0.42"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Ceramic thali plate */}
      <ellipse cx="72" cy="95" rx="52" ry="13" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.8" />
      <ellipse cx="72" cy="93.5" rx="41" ry="8.5" fill="#F8FAFC" />

      {/* Plated homemade food */}
      <circle cx="51" cy="89" r="11" fill="#FDE68A" stroke="#F59E0B" strokeWidth="1.4" />
      <circle cx="72" cy="87" r="11.5" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.4" />
      <circle cx="92" cy="90" r="9.5" fill="#FED7AA" stroke="#EA580C" strokeWidth="1.4" />
      <circle cx="62" cy="94" r="5" fill="#FEF3C7" />

      {/* Royal Blue cloche dome lifted subtly to reveal meal */}
      <circle cx="72" cy="36" r="5" fill="#1E3A8A" />
      <path
        d="M28 78 C28 50, 48 38, 72 38 C96 38, 116 50, 116 78 Z"
        fill="url(#rahiStackFoodDome)"
      />
      <path
        d="M44 68 C48 53, 58 46, 68 45"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <rect x="23" y="76" width="98" height="6.5" rx="3.25" fill="#172554" />
    </svg>
  );
}

function StayHeroIllustration() {
  return (
    <svg viewBox="0 0 144 122" fill="none" className="h-[116px] w-[136px]" aria-hidden="true">
      <defs>
        <linearGradient id="rahiStackStayRoof" x1="20" y1="20" x2="106" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#BE185D" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="72" cy="107" rx="52" ry="8" fill="#BE185D" fillOpacity="0.14" />

      {/* Cozy garden bush accents */}
      <circle cx="24" cy="97" r="9" fill="#86EFAC" />
      <circle cx="122" cy="98" r="8" fill="#86EFAC" />

      {/* Side room / balcony wing */}
      <rect
        x="90"
        y="57"
        width="28"
        height="44"
        rx="4.5"
        fill="#FFF1F2"
        stroke="#BE185D"
        strokeWidth="1.8"
      />
      <rect x="97" y="66" width="14" height="14" rx="2.5" fill="#FEF08A" stroke="#BE185D" strokeWidth="1.4" />
      <line x1="104" y1="66" x2="104" y2="80" stroke="#BE185D" strokeWidth="1.2" />

      {/* Main sunlit residence */}
      <rect
        x="28"
        y="49"
        width="66"
        height="52"
        rx="5"
        fill="#FFFFFF"
        stroke="#BE185D"
        strokeWidth="2"
      />

      {/* Chimney */}
      <rect x="74" y="25" width="10" height="16" rx="2" fill="#9D174D" />

      {/* Pitched roof */}
      <path
        d="M21 53 L61 20 L101 53 Z"
        fill="url(#rahiStackStayRoof)"
        stroke="#9D174D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Large warm window */}
      <rect x="37" y="61" width="19" height="17" rx="3" fill="#FEF08A" stroke="#BE185D" strokeWidth="1.5" />
      <line x1="46.5" y1="61" x2="46.5" y2="78" stroke="#BE185D" strokeWidth="1.2" />
      <line x1="37" y1="69.5" x2="56" y2="69.5" stroke="#BE185D" strokeWidth="1.2" />

      {/* Welcoming doorway */}
      <rect x="65" y="68" width="20" height="33" rx="3.5" fill="#BE185D" />
      <circle cx="80.5" cy="85" r="2" fill="#FEF08A" />
      <rect x="61" y="100" width="28" height="3.5" rx="1.75" fill="#FECDD3" />
    </svg>
  );
}

function RideHeroIllustration() {
  return (
    <svg viewBox="0 0 144 122" fill="none" className="h-[116px] w-[136px]" aria-hidden="true">
      <defs>
        <linearGradient id="rahiStackRideCar" x1="20" y1="42" x2="128" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="55%" stopColor="#7209B7" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
      </defs>

      {/* Road line & ground shadow */}
      <line
        x1="12"
        y1="104"
        x2="132"
        y2="104"
        stroke="#7209B7"
        strokeOpacity="0.24"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <ellipse cx="72" cy="102" rx="48" ry="5.5" fill="#7209B7" fillOpacity="0.16" />

      {/* Subtle curved route dash behind pin */}
      <path
        d="M32 38 C45 20, 62 18, 72 22"
        stroke="#9333EA"
        strokeOpacity="0.38"
        strokeWidth="2"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />

      {/* Location pin floating above car */}
      <path
        d="M72 11 C64.2 11, 58 17, 58 24.5 C58 34.2, 72 44, 72 44 C72 44, 86 34.2, 86 24.5 C86 17, 79.8 11, 72 11 Z"
        fill="#7209B7"
      />
      <circle cx="72" cy="24" r="5" fill="#FFFFFF" />

      {/* Modern hatchback/crossover silhouette */}
      <path
        d="M21 88 L25 73 C26.5 67, 32 64, 38 62.5 L49 51 C53 47, 60 45, 70 45 L91 45 C99 45, 105 48.5, 112 58 L122 64 C127 67, 130 72, 130 79 L130 88 C130 91.5, 127.5 94, 123 94 L27 94 C23 94, 21 91.5, 21 88 Z"
        fill="url(#rahiStackRideCar)"
      />

      {/* Panoramic side windows */}
      <path
        d="M50 63 L57 52 C59.5 49.5, 63 49, 68 49 L73 49 L73 63 Z"
        fill="#F5F3FF"
      />
      <path
        d="M78 49 L89 49 C95 49, 99 51.5, 104 58.5 L107 63 L78 63 Z"
        fill="#F5F3FF"
      />

      {/* Headlight & Taillight */}
      <rect x="122" y="72" width="6.5" height="4.5" rx="2" fill="#FDE047" />
      <rect x="21" y="73" width="4.5" height="5.5" rx="1.8" fill="#F472B6" />

      {/* Alloy Wheels */}
      {[44, 103].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="94" r="10.5" fill="#0F172A" />
          <circle cx={cx} cy="94" r="5" fill="#E2E8F0" />
          <circle cx={cx} cy="94" r="2" fill="#64748B" />
        </g>
      ))}
    </svg>
  );
}

export function ProviderHeroCarousel({ compact = false }: { compact?: boolean }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentUser = useAuthStore((s) => s.currentUser);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const sysReduced = useReducedMotion();
  const disableMotion = Boolean(reducedMotion || sysReduced || isFigmaExportActive());

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || disableMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % CATEGORIES.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isPaused, disableMotion]);

  const handleProtectedNav = (
    e: React.MouseEvent<HTMLAnchorElement>,
    to: string,
  ) => {
    if (!isAuthenticated || !currentUser) {
      e.preventDefault();
      openAuthSheet(to);
    }
  };

  return (
    <section
      aria-label="Offer Food, Stay or Ride services"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      className="relative"
    >
      <div
        className={cn(
          'relative text-center',
          compact ? 'py-2 space-y-3' : 'py-2.5 space-y-3.5',
        )}
      >
        {/* 1. Large Fan-Shaped Three-Category Illustration Stack (~75% of content area) */}
        <div
          className={cn(
            'relative mx-auto flex w-full max-w-[344px] items-center justify-center',
            compact ? 'h-[214px]' : 'h-[240px]',
          )}
        >
          {CATEGORIES.map((cat, idx) => {
            const slotIdx = (idx - activeIndex + CATEGORIES.length) % CATEGORIES.length;
            const slot = FAN_SLOTS[slotIdx]!;
            const isFront = slotIdx === 0;
            const badgeAlignment =
              slotIdx === 2
                ? 'self-start'
                : slotIdx === 1
                  ? 'self-end'
                  : 'self-center';

            return (
              <motion.div
                key={cat.id}
                animate={{
                  x: slot.x,
                  y: slot.y,
                  rotate: slot.rotate,
                  scale: slot.scale,
                  zIndex: slot.zIndex,
                }}
                transition={
                  disableMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 215, damping: 24, mass: 0.92 }
                }
                style={{ zIndex: slot.zIndex }}
                className="absolute"
              >
                <Link
                  to={cat.to}
                  onClick={(e) => handleProtectedNav(e, cat.to)}
                  aria-label={`Add ${cat.label} service`}
                  className={cn(
                    'flex w-[166px] flex-col items-center justify-between rounded-[22px] border p-3 transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rahi-focus-ring)]',
                    compact ? 'h-[188px]' : 'h-[208px]',
                    cat.cardClass,
                    isFront
                      ? 'shadow-[0_16px_32px_rgba(15,23,42,0.13)]'
                      : 'shadow-[0_10px_22px_rgba(15,23,42,0.08)]',
                  )}
                >
                  <motion.span
                    layout={!disableMotion}
                    className={cn(
                      'inline-flex items-center rounded-full px-3 py-1 text-[13px] font-bold shadow-[0_1px_4px_rgba(15,23,42,0.08)]',
                      badgeAlignment,
                      cat.badgeClass,
                    )}
                  >
                    {cat.label}
                  </motion.span>

                  <div className="flex flex-1 items-center justify-center">
                    {cat.id === 'food' && <FoodHeroIllustration />}
                    {cat.id === 'stay' && <StayHeroIllustration />}
                    {cat.id === 'ride' && <RideHeroIllustration />}
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>

        {/* 2. Single Short Supporting Line + Stationary Primary CTA */}
        <p className="text-[14.5px] leading-[20px] font-medium text-[var(--rahi-fg-muted)]">
          Food, Stay or Ride — your choice.
        </p>

        <Link
          to="/provider/services/new"
          onClick={(e) => handleProtectedNav(e, '/provider/services/new')}
          style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#1E3A8A] px-5 text-[15.5px] font-semibold text-white shadow-[0_6px_16px_rgba(30,58,138,0.22)] transition-all active:scale-[0.98] hover:opacity-95"
        >
          <Plus size={18} strokeWidth={2.5} />
          <span>Add Service</span>
        </Link>
      </div>
    </section>
  );
}
