import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import type { ServiceCategory } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { cn } from '@/utils/cn';

const CARD_META: Array<{
  id: ServiceCategory;
  defaultLabel: string;
  defaultSubtitle: string;
  surfaceBg: string;
  accentTextHex: string;
  tiltClass: string;
}> = [
  {
    id: 'food',
    defaultLabel: 'Food',
    defaultSubtitle: 'Homemade meals & tiffins',
    surfaceBg:
      'radial-gradient(circle at 82% 28%, rgba(147, 197, 253, 0.55) 0%, transparent 56%), linear-gradient(135deg, #F5F9FF 0%, #DFEBFF 100%)',
    accentTextHex: '#1E3A8A',
    tiltClass: '-rotate-2',
  },
  {
    id: 'ride',
    defaultLabel: 'Ride',
    defaultSubtitle: 'Shared & local rides',
    surfaceBg:
      'radial-gradient(circle at 82% 28%, rgba(167, 139, 250, 0.45) 0%, transparent 56%), linear-gradient(135deg, #FAF8FF 0%, #EDE9FE 100%)',
    accentTextHex: '#4C1D95',
    tiltClass: 'rotate-1',
  },
  {
    id: 'stay',
    defaultLabel: 'Stay',
    defaultSubtitle: 'Rooms, flats & PGs',
    surfaceBg:
      'radial-gradient(circle at 82% 28%, rgba(254, 205, 211, 0.65) 0%, transparent 56%), linear-gradient(135deg, #FFF8F9 0%, #FFE4E6 100%)',
    accentTextHex: '#BE185D',
    tiltClass: '-rotate-1',
  },
];

function FoodTiffinSvg({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }) {
  return (
    <svg viewBox="0 0 210 144" className="h-[136px] w-[198px] overflow-visible" aria-hidden="true">
      <ellipse cx="108" cy="126" rx="64" ry="8" fill="#1E3A8A" fillOpacity="0.16" />

      {[
        { d: 'M90 48 C86 38, 94 31, 90 21', delay: 0.1 },
        { d: 'M108 45 C113 34, 104 26, 109 16', delay: 0.35 },
        { d: 'M125 49 C121 39, 128 32, 124 23', delay: 0.6 },
      ].map((wisp, idx) => (
        <motion.path
          key={idx}
          d={wisp.d}
          fill="none"
          stroke="#1E3A8A"
          strokeOpacity="0.34"
          strokeWidth="2.6"
          strokeLinecap="round"
          initial={{ opacity: 0.25, y: 0 }}
          animate={
            active && !reducedMotion
              ? { opacity: [0.15, 0.65, 0], y: [4, -5, -13] }
              : { opacity: 0.2, y: 0 }
          }
          transition={{
            duration: 2.3,
            delay: wisp.delay,
            repeat: active && !reducedMotion ? Infinity : 0,
            ease: 'easeOut',
          }}
        />
      ))}

      <g transform="translate(154, 78) rotate(22)">
        <rect x="-2.5" y="-26" width="5" height="46" rx="2.5" fill="url(#sharedTiffinSteel)" />
        <ellipse cx="0" cy="-29" rx="8.5" ry="12" fill="url(#sharedTiffinSpoon)" />
        <ellipse cx="-2" cy="-31" rx="3" ry="5" fill="#FFFFFF" fillOpacity="0.45" />
      </g>

      <rect x="64" y="92" width="84" height="31" rx="11" fill="url(#sharedTiffinBodyBlue)" />
      <rect x="64" y="92" width="84" height="8" rx="4" fill="#60A5FA" fillOpacity="0.45" />
      <rect x="74" y="98" width="12" height="20" rx="5" fill="#FFFFFF" fillOpacity="0.18" />

      <rect x="64" y="69" width="84" height="26" rx="10" fill="url(#sharedTiffinBodyMid)" />
      <motion.g
        animate={active && !reducedMotion ? { opacity: 1, y: -1 } : { opacity: 0.72, y: 2 }}
        transition={{ duration: reducedMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <ellipse cx="106" cy="69" rx="36" ry="6" fill="#FDE68A" />
        <circle cx="94" cy="68" r="5" fill="#EA580C" />
        <circle cx="108" cy="67" r="5.5" fill="#15803D" />
        <circle cx="120" cy="68" r="4.5" fill="#F59E0B" />
      </motion.g>

      <motion.g
        initial={false}
        animate={active && !reducedMotion ? { y: -8, rotate: -3 } : { y: 0, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 210, damping: 20 }}
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      >
        <rect x="57" y="64" width="6" height="44" rx="3" fill="#94A3B8" />
        <rect x="149" y="64" width="6" height="44" rx="3" fill="#94A3B8" />
        <path
          d="M84 55 C84 41, 128 41, 128 55"
          fill="none"
          stroke="#1E3A8A"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect x="62" y="53" width="88" height="17" rx="8.5" fill="url(#sharedTiffinLidGrad)" />
        <path
          d="M72 57 H140"
          stroke="#FFFFFF"
          strokeOpacity="0.55"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="106" cy="44" r="4.5" fill="#F59E0B" />
      </motion.g>

      <defs>
        <linearGradient id="sharedTiffinLidGrad" x1="62" y1="53" x2="150" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="60%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <linearGradient id="sharedTiffinBodyMid" x1="64" y1="69" x2="148" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EFF6FF" />
          <stop offset="55%" stopColor="#BFDBFE" />
          <stop offset="100%" stopColor="#93C5FD" />
        </linearGradient>
        <linearGradient id="sharedTiffinBodyBlue" x1="64" y1="92" x2="148" y2="123" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="65%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <linearGradient id="sharedTiffinSteel" x1="0" y1="-26" x2="5" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id="sharedTiffinSpoon" x1="-8" y1="-41" x2="8" y2="-17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function RideTaxiPinSvg({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }) {
  return (
    <svg viewBox="0 0 210 144" className="h-[136px] w-[198px] overflow-visible" aria-hidden="true">
      <path
        d="M18 118 C64 130, 146 96, 198 110"
        fill="none"
        stroke="url(#sharedRideRoadGrad)"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <path
        d="M28 118 C72 128, 144 98, 190 109"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.52"
        strokeWidth="2"
        strokeLinecap="round"
      />

      <motion.g
        initial={false}
        animate={active && !reducedMotion ? { y: [-2, -7, -2] } : { y: 0 }}
        transition={{
          duration: 2.4,
          repeat: active && !reducedMotion ? Infinity : 0,
          ease: 'easeInOut',
        }}
      >
        <ellipse cx="164" cy="100" rx="10" ry="3" fill="#4C1D95" fillOpacity="0.22" />
        <path
          d="M164 36 C153.5 36, 145 44.5, 145 55 C145 68.5, 164 89, 164 89 C164 89, 183 68.5, 183 55 C183 44.5, 174.5 36, 164 36 Z"
          fill="url(#sharedRidePinGrad)"
        />
        <circle cx="164" cy="54" r="7.5" fill="#FFFFFF" />
        <circle cx="164" cy="54" r="3" fill="#4C1D95" />
      </motion.g>

      <motion.g
        initial={false}
        animate={active && !reducedMotion ? { x: [0, 5, 0], y: [0, -1.5, 0] } : { x: 0, y: 0 }}
        transition={{ type: 'spring', stiffness: 160, damping: 18 }}
      >
        <ellipse cx="96" cy="112" rx="54" ry="5.5" fill="#4C1D95" fillOpacity="0.18" />
        <rect x="84" y="45" width="20" height="7" rx="3" fill="#FDE047" stroke="#7C3AED" strokeWidth="1" />
        <path
          d="M34 94 L38 77 C40 71, 46 67, 54 65 L67 52 C72 47, 80 45, 92 45 L114 45 C124 45, 132 49, 139 59 L152 67 C158 70, 161 75, 161 83 L161 94 C161 98, 158 100, 153 100 L41 100 C37 100, 34 98, 34 94 Z"
          fill="url(#sharedRideBodyGrad)"
        />
        <path d="M52 76 H144" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M68 65 L78 53 C81 50, 86 49, 93 49 L99 49 L99 65 Z" fill="url(#sharedRideGlassGrad)" />
        <path d="M104 49 L114 49 C120 49, 126 52, 131 60 L134 65 L104 65 Z" fill="url(#sharedRideGlassGrad)" />
        <rect x="153" y="77" width="8" height="6" rx="2.5" fill="#FEF08A" />
        <rect x="34" y="78" width="5" height="6" rx="2" fill="#C4B5FD" />

        {[61, 132].map((cx) => (
          <g key={cx} transform={`translate(${cx}, 100)`}>
            <circle cx={0} cy={0} r="12.5" fill="#0F172A" />
            <circle cx={0} cy={0} r="6.5" fill="#E2E8F0" />
            <circle cx={0} cy={0} r="2.5" fill="#4C1D95" />
          </g>
        ))}
      </motion.g>

      <defs>
        <linearGradient id="sharedRideRoadGrad" x1="18" y1="110" x2="198" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#C4B5FD" />
        </linearGradient>
        <linearGradient id="sharedRidePinGrad" x1="145" y1="36" x2="183" y2="89" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id="sharedRideBodyGrad" x1="34" y1="45" x2="161" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id="sharedRideGlassGrad" x1="0" y1="49" x2="0" y2="65" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F5F3FF" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function StayHomeKeySvg({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }) {
  return (
    <svg viewBox="0 0 210 144" className="h-[136px] w-[198px] overflow-visible" aria-hidden="true">
      <ellipse cx="106" cy="126" rx="68" ry="7.5" fill="#BE185D" fillOpacity="0.16" />

      <rect x="122" y="68" width="38" height="52" rx="7" fill="url(#sharedStayExtGrad)" />
      <rect x="133" y="82" width="16" height="16" rx="4" fill="#FEF3C7" stroke="#E11D48" strokeWidth="1.5" />

      <rect x="44" y="56" width="88" height="64" rx="9" fill="url(#sharedStayWallGrad)" />

      <path
        d="M35 61 L88 26 L141 61 Z"
        fill="url(#sharedStayRoofGrad)"
        stroke="#9D174D"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M48 56 L88 31 L128 56"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.32"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <rect x="57" y="73" width="21" height="20" rx="4.5" fill="#FEF08A" stroke="#E11D48" strokeWidth="1.5" />
      <line x1="67.5" y1="73" x2="67.5" y2="93" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="1.25" />

      <rect x="90" y="78" width="26" height="42" rx="4" fill="#FEF3C7" />
      <g transform="translate(90, 78)">
        <motion.rect
          x={0}
          y={0}
          width="26"
          height="42"
          rx="4"
          fill="url(#sharedStayDoorGrad)"
          style={{ transformBox: 'fill-box', transformOrigin: 'left center' }}
          initial={false}
          animate={active && !reducedMotion ? { scaleX: 0.56 } : { scaleX: 0.92 }}
          transition={{ type: 'spring', stiffness: 190, damping: 20 }}
        />
      </g>
      <circle cx="109" cy="100" r="2.2" fill="#FFFFFF" fillOpacity="0.9" />

      {/* House Key framed neatly inside card bounds (never clipped at top) */}
      <g transform="translate(154, 52)">
        <motion.g
          initial={false}
          animate={
            active && !reducedMotion
              ? { y: [0, -3, 0], rotate: [-12, -5, -12] }
              : { y: 0, rotate: -10 }
          }
          transition={{
            duration: 2.6,
            repeat: active && !reducedMotion ? Infinity : 0,
            ease: 'easeInOut',
          }}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        >
          <circle cx="0" cy="0" r="10.5" fill="url(#sharedStayKeyGrad)" />
          <circle cx="0" cy="0" r="4.2" fill="#FFF7FA" />
          <rect x="8.5" y="-2.5" width="19" height="5" rx="2.5" fill="url(#sharedStayKeyGrad)" />
          <rect x="20" y="2" width="3.8" height="5" rx="1.5" fill="url(#sharedStayKeyGrad)" />
          <rect x="25" y="2" width="3.2" height="3.8" rx="1.5" fill="url(#sharedStayKeyGrad)" />
        </motion.g>
      </g>

      <defs>
        <linearGradient id="sharedStayWallGrad" x1="44" y1="56" x2="132" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FFF1F2" />
        </linearGradient>
        <linearGradient id="sharedStayExtGrad" x1="122" y1="68" x2="160" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE4E6" />
          <stop offset="100%" stopColor="#FECDD3" />
        </linearGradient>
        <linearGradient id="sharedStayRoofGrad" x1="35" y1="26" x2="141" y2="61" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#BE185D" />
        </linearGradient>
        <linearGradient id="sharedStayDoorGrad" x1="0" y1="0" x2="26" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#9D174D" />
        </linearGradient>
        <linearGradient id="sharedStayKeyGrad" x1="-10" y1="-10" x2="28" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
    </svg>
  );
}

interface ServiceCategoryCardsProps {
  selected?: ServiceCategory | null;
  selectedCategories?: ServiceCategory[];
  onSelect: (category: ServiceCategory) => void;
  mode?: 'radio' | 'multi' | 'action';
  labels?: Partial<Record<ServiceCategory, string>>;
  subtitles?: Partial<Record<ServiceCategory, string>>;
  disabled?: boolean;
}

export function ServiceCategoryCards({
  selected,
  selectedCategories,
  onSelect,
  mode = 'radio',
  labels,
  subtitles,
  disabled = false,
}: ServiceCategoryCardsProps) {
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const showCheckbox = mode === 'radio' || mode === 'multi';

  return (
    <div
      role={mode === 'radio' ? 'radiogroup' : mode === 'multi' ? 'group' : undefined}
      aria-label="Choose service category"
      className="space-y-3.5"
    >
      {CARD_META.map((card, idx) => {
        const isSelected =
          mode === 'multi'
            ? (selectedCategories ?? []).includes(card.id)
            : selected === card.id;
        const theme = SERVICE_THEMES[card.id];
        const title = labels?.[card.id] ?? card.defaultLabel;
        const subtitle = subtitles?.[card.id] ?? card.defaultSubtitle;

        return (
          <motion.button
            key={card.id}
            type="button"
            disabled={disabled}
            role={mode === 'radio' ? 'radio' : mode === 'multi' ? 'checkbox' : undefined}
            aria-checked={showCheckbox ? isSelected : undefined}
            aria-label={`${title} — ${subtitle}`}
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.2,
              delay: reducedMotion ? 0 : idx * 0.03,
              ease: [0.22, 1, 0.36, 1],
            }}
            whileTap={reducedMotion ? undefined : { scale: 0.985 }}
            onClick={() => onSelect(card.id)}
            style={{
              backgroundImage: card.surfaceBg,
              boxShadow: isSelected
                ? `0 0 0 2px ${theme.primaryHex}, 0 12px 26px rgba(15, 23, 42, 0.09)`
                : '0 6px 20px rgba(15, 23, 42, 0.05)',
            }}
            className="group relative flex h-[144px] w-full items-center justify-between overflow-hidden rounded-[20px] pl-5 pr-2 text-left transition-shadow duration-200 cursor-pointer disabled:opacity-75"
          >
            <div
              className={cn(
                'relative z-10 flex h-full flex-col py-4 pr-2',
                showCheckbox ? 'justify-between' : 'justify-center',
              )}
            >
              {showCheckbox ? (
                <>
                  <span
                    aria-hidden="true"
                    style={
                      isSelected
                        ? {
                            backgroundColor: theme.primaryHex,
                            backgroundImage: theme.gradientCss,
                            borderColor: 'transparent',
                          }
                        : undefined
                    }
                    className={cn(
                      'flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors',
                      isSelected ? 'text-white' : 'border-[#CBD5E1] bg-white/80',
                    )}
                  >
                    {isSelected && <Check size={14} strokeWidth={2.75} />}
                  </span>

                  <div>
                    <p className="font-heading text-[24px] font-bold leading-[28px] tracking-[-0.02em] text-[#111827]">
                      {title}
                    </p>
                    <p
                      style={{ color: card.accentTextHex }}
                      className="mt-1 text-[14px] font-semibold leading-[20px]"
                    >
                      {subtitle}
                    </p>
                  </div>
                </>
              ) : (
                <div>
                  <p className="font-heading text-[24px] font-bold leading-[28px] tracking-[-0.02em] text-[#111827]">
                    {title}
                  </p>
                  <p
                    style={{ color: card.accentTextHex }}
                    className="mt-1 text-[14px] font-semibold leading-[20px]"
                  >
                    {subtitle}
                  </p>
                </div>
              )}
            </div>

            {mode === 'action' && (
              <span
                aria-hidden="true"
                style={{ color: card.accentTextHex }}
                className="absolute right-3.5 bottom-3.5 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-xs transition-transform group-hover:translate-x-0.5"
              >
                <ArrowRight size={15} />
              </span>
            )}

            <motion.div
              className={cn(
                'pointer-events-none flex h-full w-[56%] items-center justify-end pr-1 transition-transform duration-300',
                card.tiltClass,
                isSelected && !reducedMotion && 'scale-[1.03] -translate-x-1',
              )}
            >
              {card.id === 'food' && (
                <FoodTiffinSvg active={isSelected || mode === 'action'} reducedMotion={reducedMotion} />
              )}
              {card.id === 'ride' && (
                <RideTaxiPinSvg active={isSelected || mode === 'action'} reducedMotion={reducedMotion} />
              )}
              {card.id === 'stay' && (
                <StayHomeKeySvg active={isSelected || mode === 'action'} reducedMotion={reducedMotion} />
              )}
            </motion.div>
          </motion.button>
        );
      })}
    </div>
  );
}
