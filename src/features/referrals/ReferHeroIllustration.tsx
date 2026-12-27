import { useId } from 'react';
import { motion } from 'motion/react';

/**
 * Large continuous animated Gift Box + Floating Rupee Coins + Ribbons & Sparkles SVG
 * designed for Raahi's deep royal-blue Refer & Earn hero.
 */
export function ReferHeroIllustration({
  disableMotion = false,
}: {
  disableMotion?: boolean;
}) {
  const uid = useId().replace(/:/g, '');

  const coins = [
    { cx: 58, cy: 62, r: 17, fontSize: 16, yKeyframes: [-5, 5, -5], rotKeyframes: [-8, 8, -8], dur: 4.4, delay: 0 },
    { cx: 224, cy: 58, r: 16, fontSize: 15, yKeyframes: [5, -6, 5], rotKeyframes: [7, -7, 7], dur: 4.8, delay: 0.45 },
    { cx: 40, cy: 118, r: 13, fontSize: 12.5, yKeyframes: [-4, 4, -4], rotKeyframes: [-6, 7, -6], dur: 3.9, delay: 0.8 },
    { cx: 242, cy: 116, r: 13.5, fontSize: 13, yKeyframes: [4, -5, 4], rotKeyframes: [6, -6, 6], dur: 4.2, delay: 0.25 },
    { cx: 140, cy: 26, r: 14.5, fontSize: 14, yKeyframes: [-4, 3, -4], rotKeyframes: [-5, 5, -5], dur: 3.7, delay: 0.6 },
  ];

  const sparkles = [
    { x: 88, y: 38, size: 7, dur: 2.8, delay: 0.1 },
    { x: 194, y: 34, size: 6.5, dur: 3.1, delay: 0.7 },
    { x: 96, y: 122, size: 5.5, dur: 2.6, delay: 1.1 },
    { x: 186, y: 120, size: 6, dur: 3.0, delay: 0.4 },
    { x: 140, y: 56, size: 5, dur: 2.5, delay: 0.9 },
  ];

  return (
    <svg
      viewBox="0 0 280 184"
      fill="none"
      className="mx-auto h-[168px] w-full max-w-[270px] select-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="56%" r="50%">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.34" />
          <stop offset="52%" stopColor="#FBBF24" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-box-front`} x1="94" y1="86" x2="186" y2="162" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={`${uid}-box-lid`} x1="88" y1="68" x2="192" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={`${uid}-ribbon`} x1="140" y1="68" x2="140" y2="162" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="48%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Soft ambient light behind gift */}
      <ellipse cx="140" cy="108" rx="112" ry="68" fill={`url(#${uid}-halo)`} />

      {/* Ground shadow */}
      <ellipse cx="140" cy="166" rx="64" ry="8" fill="#0B1B42" fillOpacity="0.45" />

      {/* Flowing celebratory ribbons emerging from box */}
      <motion.path
        d="M114 82 C96 64, 80 62, 68 74"
        stroke="#FDE68A"
        strokeOpacity="0.72"
        strokeWidth="2.6"
        strokeLinecap="round"
        animate={disableMotion ? undefined : { pathLength: [0.85, 1, 0.85], opacity: [0.55, 0.85, 0.55] }}
        transition={disableMotion ? undefined : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.path
        d="M166 82 C184 64, 200 62, 212 74"
        stroke="#FDE68A"
        strokeOpacity="0.72"
        strokeWidth="2.6"
        strokeLinecap="round"
        animate={disableMotion ? undefined : { pathLength: [0.85, 1, 0.85], opacity: [0.55, 0.85, 0.55] }}
        transition={disableMotion ? undefined : { duration: 4.5, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Continuous Gently Breathing Gift Box Assembly */}
      <motion.g
        animate={disableMotion ? undefined : { y: [-2.5, 2.5, -2.5] }}
        transition={
          disableMotion ? undefined : { duration: 4.6, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        {/* Inner golden glow peeking from under lid */}
        <ellipse cx="140" cy="86" rx="38" ry="8" fill="#FDE047" fillOpacity="0.55" />

        {/* Gift Box Body */}
        <rect
          x="94"
          y="88"
          width="92"
          height="74"
          rx="12"
          fill={`url(#${uid}-box-front)`}
          stroke="#93C5FD"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />

        {/* Subtle sheen highlight */}
        <rect x="98" y="92" width="12" height="66" rx="6" fill="#FFFFFF" fillOpacity="0.14" />

        {/* Center Gold Ribbon Vertical & Horizontal */}
        <rect x="132" y="88" width="16" height="74" fill={`url(#${uid}-ribbon)`} />
        <rect x="94" y="118" width="92" height="14" fill={`url(#${uid}-gold)`} fillOpacity="0.92" />
        <rect x="132" y="118" width="16" height="14" fill="#F59E0B" />

        {/* Slightly Lifted Floating Lid + Bow */}
        <motion.g
          animate={disableMotion ? undefined : { y: [0, -3.5, 0], rotate: [0, -1.2, 0] }}
          transition={
            disableMotion ? undefined : { duration: 3.8, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{ transformOrigin: '140px 78px' }}
        >
          {/* Lid Base */}
          <rect
            x="87"
            y="68"
            width="106"
            height="22"
            rx="7"
            fill={`url(#${uid}-box-lid)`}
            stroke="#BFDBFE"
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          <rect x="132" y="68" width="16" height="22" fill={`url(#${uid}-gold)`} />

          {/* Gold Bow Loops */}
          <path
            d="M140 68 C124 68, 110 56, 114 45 C118 35, 134 45, 140 68 Z"
            fill={`url(#${uid}-gold)`}
          />
          <path
            d="M140 68 C156 68, 170 56, 166 45 C162 35, 146 45, 140 68 Z"
            fill="#F59E0B"
          />
          <circle cx="140" cy="64" r="7" fill="#FEF08A" stroke="#D97706" strokeWidth="1.5" />
        </motion.g>
      </motion.g>

      {/* Staggered Floating Rupee Coins */}
      {coins.map((coin, idx) => (
        <motion.g
          key={idx}
          animate={
            disableMotion
              ? undefined
              : {
                  y: coin.yKeyframes,
                  rotate: coin.rotKeyframes,
                }
          }
          transition={
            disableMotion
              ? undefined
              : {
                  duration: coin.dur,
                  delay: coin.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          style={{ transformOrigin: `${coin.cx}px ${coin.cy}px` }}
        >
          <circle
            cx={coin.cx}
            cy={coin.cy}
            r={coin.r}
            fill={`url(#${uid}-gold)`}
            stroke="#FEF9C3"
            strokeWidth="2"
          />
          <circle
            cx={coin.cx}
            cy={coin.cy}
            r={coin.r - 3.5}
            stroke="#D97706"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <text
            x={coin.cx}
            y={coin.cy + coin.fontSize * 0.36}
            textAnchor="middle"
            fill="#78350F"
            fontSize={coin.fontSize}
            fontWeight="700"
            fontFamily="'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', sans-serif"
          >
            ₹
          </text>
        </motion.g>
      ))}

      {/* Subtle Animated Sparkles */}
      {sparkles.map((sp, idx) => {
        const s = sp.size;
        const d = `M${sp.x} ${sp.y - s} C${sp.x + s * 0.15} ${sp.y - s * 0.15}, ${sp.x + s * 0.15} ${sp.y - s * 0.15}, ${sp.x + s} ${sp.y} C${sp.x + s * 0.15} ${sp.y + s * 0.15}, ${sp.x + s * 0.15} ${sp.y + s * 0.15}, ${sp.x} ${sp.y + s} C${sp.x - s * 0.15} ${sp.y + s * 0.15}, ${sp.x - s * 0.15} ${sp.y + s * 0.15}, ${sp.x - s} ${sp.y} C${sp.x - s * 0.15} ${sp.y - s * 0.15}, ${sp.x - s * 0.15} ${sp.y - s * 0.15}, ${sp.x} ${sp.y - s} Z`;
        return (
          <motion.path
            key={idx}
            d={d}
            fill="#FEF08A"
            animate={
              disableMotion
                ? { opacity: 0.85 }
                : {
                    scale: [0.6, 1.15, 0.6],
                    opacity: [0.35, 1, 0.35],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : {
                    duration: sp.dur,
                    delay: sp.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            style={{ transformOrigin: `${sp.x}px ${sp.y}px` }}
          />
        );
      })}
    </svg>
  );
}
