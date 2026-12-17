import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { PROVIDER_PLANS } from '@/features/provider-services/providerPlans';
import { cn } from '@/utils/cn';

type SlideId = 'food' | 'ride' | 'stay';

interface CarouselSlide {
  id: SlideId;
  heading: string;
  priceLabel: string;
  ctaLabel: string;
  to: string;
  accentHex: string;
  meshBg: string;
}

const SLIDES: CarouselSlide[] = [
  {
    id: 'food',
    heading: 'Sell your homemade food.',
    priceLabel: `₹${Math.round(PROVIDER_PLANS.food.priceMinor / 100)} · ${PROVIDER_PLANS.food.validityDays} days`,
    ctaLabel: 'Add Service',
    to: '/provider/services/new/food',
    accentHex: '#1E3A8A',
    meshBg:
      'radial-gradient(circle at 82% 24%, rgba(147, 197, 253, 0.55) 0%, transparent 56%), radial-gradient(circle at 18% 82%, rgba(219, 234, 254, 0.72) 0%, transparent 58%), linear-gradient(155deg, #FFFFFF 0%, #EFF6FF 100%)',
  },
  {
    id: 'ride',
    heading: 'Earn with your vehicle.',
    priceLabel: `₹${Math.round(PROVIDER_PLANS.ride.priceMinor / 100)} · ${PROVIDER_PLANS.ride.validityDays} days`,
    ctaLabel: 'Add Service',
    to: '/provider/services/new/ride',
    accentHex: '#7209B7',
    meshBg:
      'radial-gradient(circle at 82% 24%, rgba(216, 180, 254, 0.52) 0%, transparent 56%), radial-gradient(circle at 18% 82%, rgba(243, 232, 255, 0.72) 0%, transparent 58%), linear-gradient(155deg, #FFFFFF 0%, #FAF5FF 100%)',
  },
  {
    id: 'stay',
    heading: 'Rent your room or flat.',
    priceLabel: `₹${Math.round(PROVIDER_PLANS.stay.priceMinor / 100)} · ${PROVIDER_PLANS.stay.validityDays} days`,
    ctaLabel: 'Add Service',
    to: '/provider/services/new/stay',
    accentHex: '#DB2777',
    meshBg:
      'radial-gradient(circle at 82% 24%, rgba(251, 207, 232, 0.58) 0%, transparent 56%), radial-gradient(circle at 18% 82%, rgba(252, 231, 243, 0.72) 0%, transparent 58%), linear-gradient(155deg, #FFFFFF 0%, #FFF5F9 100%)',
  },
];

function FoodClocheSvg({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }) {
  return (
    <svg viewBox="0 0 220 132" className="h-[118px] w-auto overflow-visible" aria-hidden="true">
      {/* Subtle table shadow */}
      <ellipse cx="110" cy="116" rx="76" ry="9" fill="#1E3A8A" fillOpacity="0.1" />

      {/* Warm steam wisps rising smoothly when cloche lifts */}
      {[
        { d: 'M90 66 C86 52, 96 44, 91 30', delay: 0.45 },
        { d: 'M110 62 C115 48, 105 38, 112 24', delay: 0.6 },
        { d: 'M130 66 C126 53, 134 45, 130 32', delay: 0.75 },
      ].map((steam, idx) => (
        <motion.path
          key={idx}
          d={steam.d}
          fill="none"
          stroke="#1E3A8A"
          strokeOpacity="0.32"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={reducedMotion ? { opacity: 0.6 } : { opacity: 0, y: 10 }}
          animate={
            !active || reducedMotion
              ? { opacity: 0.5, y: 0 }
              : {
                  opacity: [0, 0.65, 0],
                  y: [8, -6, -16],
                }
          }
          transition={{
            duration: 2.8,
            delay: steam.delay,
            repeat: active && !reducedMotion ? Infinity : 0,
            ease: 'easeOut',
          }}
        />
      ))}

      {/* Plate base + subtle plated meal */}
      <motion.g
        initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <ellipse cx="110" cy="108" rx="68" ry="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <ellipse cx="110" cy="106" rx="52" ry="7" fill="#F1F5F9" />
        {/* Plated meal accents */}
        <circle cx="96" cy="104" r="7" fill="#F59E0B" fillOpacity="0.85" />
        <circle cx="113" cy="103" r="8" fill="#15803D" fillOpacity="0.75" />
        <circle cx="127" cy="105" r="6" fill="#EA580C" fillOpacity="0.8" />
      </motion.g>

      {/* Lifting Cloche Dome */}
      <motion.g
        initial={reducedMotion ? { y: -12 } : { y: 2 }}
        animate={active && !reducedMotion ? { y: -14 } : { y: -10 }}
        transition={{ duration: reducedMotion ? 0 : 0.75, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <circle cx="110" cy="43" r="6" fill="#1E3A8A" />
        <path
          d="M52 98 C52 63, 78 46, 110 46 C142 46, 168 63, 168 98 Z"
          fill="url(#rahiFoodDomeGrad)"
          stroke="#1E3A8A"
          strokeWidth="2"
        />
        <path
          d="M72 86 C76 67, 89 58, 102 56"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
        <rect x="46" y="96" width="128" height="6" rx="3" fill="#1E3A8A" />
      </motion.g>

      <defs>
        <linearGradient id="rahiFoodDomeGrad" x1="52" y1="46" x2="168" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function RideVehicleSvg({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <svg viewBox="0 0 220 132" className="h-[118px] w-auto overflow-visible" aria-hidden="true">
      {/* Clean Solid Road Line */}
      <line x1="20" y1="112" x2="200" y2="112" stroke="#7209B7" strokeOpacity="0.24" strokeWidth="2.5" strokeLinecap="round" />

      {/* Vehicle Entering Smoothly to Center */}
      <motion.g
        initial={reducedMotion ? false : { x: -42, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Ground shadow */}
        <ellipse cx="110" cy="111" rx="64" ry="5" fill="#7209B7" fillOpacity="0.14" />

        {/* Car Silhouette */}
        <path
          d="M44 92 L48 74 C50 68, 56 64, 64 62 L78 48 C83 43, 91 40, 102 40 L132 40 C142 40, 150 44, 158 56 L172 64 C178 67, 182 73, 182 81 L182 92 C182 95, 179 98, 174 98 L50 98 C46 98, 44 95, 44 92 Z"
          fill="url(#rahiRideCarGrad)"
        />
        {/* Cabin Windows */}
        <path
          d="M79 62 L89 49 C92 46, 97 45, 104 45 L112 45 L112 62 Z"
          fill="#F5F3FF"
          fillOpacity="0.92"
        />
        <path
          d="M117 45 L130 45 C137 45, 143 48, 149 57 L153 62 L117 62 Z"
          fill="#F5F3FF"
          fillOpacity="0.92"
        />
        {/* Subtle Headlight Accent */}
        <rect x="174" y="75" width="7" height="5" rx="2" fill="#FDE047" />
        <rect x="44" y="76" width="5" height="6" rx="2" fill="#F472B6" />

        {/* Front & Rear Rotating Wheels */}
        {[72, 150].map((cx) => (
          <g key={cx} transform={`translate(${cx}, 98)`}>
            <motion.g
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              initial={reducedMotion ? false : { rotate: -360 }}
              animate={{ rotate: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
            >
              <circle cx={0} cy={0} r="13" fill="#0F172A" />
              <circle cx={0} cy={0} r="6.5" fill="#E2E8F0" />
              <line x1={-4} y1={0} x2={4} y2={0} stroke="#475569" strokeWidth="1.5" />
              <line x1={0} y1={-4} x2={0} y2={4} stroke="#475569" strokeWidth="1.5" />
            </motion.g>
          </g>
        ))}
      </motion.g>

      <defs>
        <linearGradient id="rahiRideCarGrad" x1="44" y1="40" x2="182" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9333EA" />
          <stop offset="60%" stopColor="#7209B7" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function StayHomeSvg({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }) {
  return (
    <svg viewBox="0 0 220 132" className="h-[118px] w-auto overflow-visible" aria-hidden="true">
      {/* Ground Base Shadow */}
      <ellipse cx="110" cy="116" rx="70" ry="7" fill="#DB2777" fillOpacity="0.12" />

      <motion.g
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Side Extension */}
        <rect x="136" y="64" width="38" height="48" rx="4" fill="#FCE7F3" stroke="#DB2777" strokeWidth="1.5" />

        {/* Main House Facade */}
        <rect x="52" y="54" width="90" height="58" rx="5" fill="#FFFFFF" stroke="#DB2777" strokeWidth="1.75" />

        {/* Modern Pitched Roof */}
        <path
          d="M44 58 L97 22 L150 58 Z"
          fill="url(#rahiStayRoofGrad)"
          stroke="#9D174D"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Softly Illuminating Windows */}
        <motion.rect
          x="64"
          y="67"
          width="20"
          height="18"
          rx="3"
          stroke="#DB2777"
          strokeWidth="1.5"
          animate={
            active && !reducedMotion
              ? { fill: ['#F8FAFC', '#FDE68A', '#FEF08A'] }
              : { fill: '#FDE68A' }
          }
          transition={{ duration: 0.9, delay: 0.25 }}
        />
        <motion.rect
          x="146"
          y="76"
          width="18"
          height="18"
          rx="3"
          stroke="#DB2777"
          strokeWidth="1.5"
          animate={
            active && !reducedMotion
              ? { fill: ['#F8FAFC', '#FDE68A', '#FEF08A'] }
              : { fill: '#FDE68A' }
          }
          transition={{ duration: 0.9, delay: 0.4 }}
        />

        {/* Doorway with Subtle Opening Door Animation */}
        <rect x="102" y="76" width="24" height="36" rx="3" fill="#FEF3C7" />
        <g transform="translate(102, 76)">
          <motion.rect
            x={0}
            y={0}
            width="24"
            height="36"
            rx="3"
            fill="#DB2777"
            style={{ transformBox: 'fill-box', transformOrigin: 'left center' }}
            initial={reducedMotion ? { scaleX: 0.65 } : { scaleX: 1 }}
            animate={active && !reducedMotion ? { scaleX: 0.62 } : { scaleX: 0.72 }}
            transition={{ duration: 0.7, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          />
        </g>
        <circle cx="114" cy="95" r="1.8" fill="#FFFFFF" />
      </motion.g>

      <defs>
        <linearGradient id="rahiStayRoofGrad" x1="44" y1="22" x2="150" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function ProviderHeroCarousel({ compact = false }: { compact?: boolean }) {
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion]);

  const current = SLIDES[activeIndex]!;

  const goTo = (nextIdx: number, pauseAuto = false) => {
    setActiveIndex((nextIdx + SLIDES.length) % SLIDES.length);
    if (pauseAuto) setIsPaused(true);
  };

  return (
    <section
      aria-label="Add your first service"
      onMouseEnter={() => setIsPaused(true)}
      onTouchStart={() => setIsPaused(true)}
      className="relative"
    >
      <div
        style={{ backgroundColor: '#FFFFFF', backgroundImage: current.meshBg }}
        className={cn(
          'relative overflow-hidden rounded-[24px] shadow-[var(--rahi-shadow-card)] transition-colors duration-300',
          compact ? 'min-h-[248px]' : 'min-h-[304px]',
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id}
            drag={reducedMotion ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.16}
            onDragEnd={(_, info) => {
              if (info.offset.x < -36) goTo(activeIndex + 1, true);
              else if (info.offset.x > 36) goTo(activeIndex - 1, true);
            }}
            initial={reducedMotion ? false : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, x: -18 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'flex flex-col items-center justify-between px-5 text-center',
              compact ? 'py-5 space-y-3' : 'py-7 space-y-4',
            )}
          >
            {/* Large Centered Custom Animated SVG Illustration */}
            <div className="flex w-full items-center justify-center pt-1">
              {current.id === 'food' && (
                <FoodClocheSvg active={activeIndex === 0} reducedMotion={reducedMotion} />
              )}
              {current.id === 'ride' && (
                <RideVehicleSvg reducedMotion={reducedMotion} />
              )}
              {current.id === 'stay' && (
                <StayHomeSvg active={activeIndex === 2} reducedMotion={reducedMotion} />
              )}
            </div>

            {/* Crisp Heading, Configured Plan Fee/Validity & Compact Primary CTA */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: 0.1, duration: 0.26 }}
              className="space-y-1"
            >
              <h3 className="text-[18px] leading-[24px] font-semibold tracking-[-0.015em] text-[#0F172A]">
                {current.heading}
              </h3>
              <p className="text-[14px] leading-[20px] font-medium text-[#475569]">
                {current.priceLabel}
              </p>
            </motion.div>

            <div className="pt-1 pb-1">
              <Link
                to={current.to}
                style={{ backgroundColor: current.accentHex }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] px-5 text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(15,23,42,0.14)] transition-transform active:scale-95"
              >
                <Plus size={16} strokeWidth={2.5} />
                <span>{current.ctaLabel}</span>
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
