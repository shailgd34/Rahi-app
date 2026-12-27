import { useId } from 'react';
import { motion } from 'motion/react';
import type { ServiceCategory } from '@/types/domain';

interface BannerVectorProps {
  category: ServiceCategory;
  tone?: 'onBanner' | 'onCard';
  reducedMotion?: boolean;
}

function FoodVector({
  tone = 'onBanner',
  reducedMotion,
}: {
  tone?: 'onBanner' | 'onCard';
  reducedMotion: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const isCard = tone === 'onCard';

  return (
    <svg
      viewBox="0 0 132 118"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-full w-full overflow-visible"
    >
      <defs>
        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isCard ? '#1E3A8A' : '#0F172A'} stopOpacity="0.28" />
          <stop offset="100%" stopColor={isCard ? '#1E3A8A' : '#0F172A'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-thali-rim`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <radialGradient id={`${uid}-thali-inner`} cx="40%" cy="34%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#EFF6FF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </radialGradient>
        <radialGradient id={`${uid}-dal`} cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="70%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <radialGradient id={`${uid}-sabzi`} cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="68%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#9A3412" />
        </radialGradient>
        <linearGradient id={`${uid}-roti`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="60%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      {/* Gently rising vector steam paths */}
      {[
        { d: 'M46 33 C42 25, 49 19, 45 10', delay: 0 },
        { d: 'M66 29 C62 21, 70 15, 66 6', delay: 0.4 },
        { d: 'M86 33 C82 25, 89 19, 85 10', delay: 0.85 },
      ].map((steam, idx) => (
        <motion.path
          key={idx}
          d={steam.d}
          stroke={isCard ? '#2563EB' : '#FFFFFF'}
          strokeOpacity={isCard ? 0.65 : 0.9}
          strokeWidth="2.3"
          strokeLinecap="round"
          initial={reducedMotion ? { opacity: 0.6, y: 0 } : { opacity: 0.25, y: 4 }}
          animate={
            reducedMotion
              ? { opacity: 0.6, y: 0 }
              : {
                  opacity: [0.22, 0.85, 0.22],
                  y: [4, -4, 4],
                }
          }
          transition={{
            duration: 2.8,
            repeat: Infinity,
            delay: steam.delay,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Contact Shadow */}
      <ellipse cx="66" cy="96" rx="52" ry="15" fill={`url(#${uid}-shadow)`} />

      {/* 3/4 Steel Indian Thali Platter */}
      <ellipse cx="66" cy="70" rx="52" ry="30" fill={`url(#${uid}-thali-rim)`} />
      <ellipse cx="66" cy="68.5" rx="48" ry="27" fill="#FFFFFF" />
      <ellipse cx="66" cy="68.5" rx="44" ry="24" fill={`url(#${uid}-thali-inner)`} />
      <path
        d="M24 58 C34 45, 62 41, 90 45"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.9"
      />

      {/* Top Left Katori: Golden Tadka Dal */}
      <g>
        <ellipse cx="52" cy="56" rx="15" ry="9.8" fill="#CBD5E1" />
        <ellipse cx="52" cy="54.5" rx="13" ry="8" fill={`url(#${uid}-dal)`} />
        <path d="M47 54 C50 51.5, 55 51.5, 58 55" stroke="#DC2626" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="52" cy="54" r="1.8" fill="#16A34A" />
      </g>

      {/* Top Right: Fluffy Jeera Rice Mound with Coriander Leaf */}
      <g>
        <ellipse cx="86" cy="60" rx="15" ry="9.5" fill="#E2E8F0" />
        <path d="M72 60 C74 49, 80 45, 86 45 C92 45, 98 49, 100 60 C94 66, 78 66, 72 60 Z" fill="#FFFFFF" />
        <path d="M81 52 L84 50 M89 51 L92 53 M85 57 L89 56" stroke="#CBD5E1" strokeWidth="1.3" strokeLinecap="round" />
        <ellipse cx="86" cy="46.5" rx="3.2" ry="1.8" transform="rotate(-15 86 46.5)" fill="#16A34A" />
      </g>

      {/* Bottom Right Katori: Spiced Sabzi Curry */}
      <g>
        <ellipse cx="87" cy="79" rx="14.5" ry="9.5" fill="#CBD5E1" />
        <ellipse cx="87" cy="77.5" rx="12.5" ry="7.8" fill={`url(#${uid}-sabzi)`} />
        <rect x="82" y="75" width="4" height="3.2" rx="0.9" fill="#FEF3C7" />
        <rect x="89" y="77" width="3.8" height="3.2" rx="0.9" fill="#FDE68A" />
        <circle cx="86" cy="73.5" r="1.6" fill="#16A34A" />
      </g>

      {/* Bottom Left Foreground: Soft Warm Folded Chapatis / Rotis */}
      <g>
        <ellipse cx="47" cy="79" rx="18" ry="10.5" transform="rotate(-9 47 79)" fill="#B45309" />
        <ellipse cx="47" cy="77.5" rx="17" ry="9.8" transform="rotate(-9 47 77.5)" fill={`url(#${uid}-roti)`} />
        <path
          d="M32 72 C35 64, 48 61, 60 66 C66 69, 68 74, 64 79 C58 84, 41 85, 34 79 C32 77, 31 74, 32 72 Z"
          fill={`url(#${uid}-roti)`}
          stroke="#92400E"
          strokeWidth="0.8"
          strokeOpacity="0.4"
        />
        <circle cx="43" cy="70" r="1.8" fill="#78350F" fillOpacity="0.55" />
        <circle cx="52" cy="69" r="2" fill="#78350F" fillOpacity="0.5" />
        <circle cx="49" cy="76" r="1.6" fill="#78350F" fillOpacity="0.45" />
      </g>

      {/* Fresh Cucumber & Lemon Garnish */}
      <circle cx="67" cy="87" r="4.2" fill="#86EFAC" stroke="#16A34A" strokeWidth="1" />
      <circle cx="72.5" cy="85.5" r="3.5" fill="#FDE047" />
    </svg>
  );
}

function RideVector({
  tone = 'onBanner',
  reducedMotion,
}: {
  tone?: 'onBanner' | 'onCard';
  reducedMotion: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const isCard = tone === 'onCard';

  return (
    <svg
      viewBox="0 0 132 118"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-full w-full overflow-visible"
    >
      <defs>
        <radialGradient id={`${uid}-ground`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isCard ? '#4C1D95' : '#0F172A'} stopOpacity="0.28" />
          <stop offset="100%" stopColor={isCard ? '#4C1D95' : '#0F172A'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-body`} x1="15%" y1="15%" x2="85%" y2="85%">
          <stop offset="0%" stopColor={isCard ? '#A78BFA' : '#FFFFFF'} />
          <stop offset="55%" stopColor={isCard ? '#7C3AED' : '#EDE9FE'} />
          <stop offset="100%" stopColor={isCard ? '#4C1D95' : '#C4B5FD'} />
        </linearGradient>
        <linearGradient id={`${uid}-pin`} x1="20%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={isCard ? '#8B5CF6' : '#FDE68A'} />
          <stop offset="100%" stopColor={isCard ? '#4C1D95' : '#F59E0B'} />
        </linearGradient>
      </defs>

      {/* Road Surface & Moving Dashes */}
      <ellipse cx="66" cy="96" rx="52" ry="9" fill={`url(#${uid}-ground)`} />
      <motion.line
        x1="14"
        y1="95"
        x2="118"
        y2="95"
        stroke={isCard ? '#7C3AED' : '#FFFFFF'}
        strokeOpacity={isCard ? 0.45 : 0.7}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="9 9"
        animate={reducedMotion ? undefined : { strokeDashoffset: [0, -18] }}
        transition={{ duration: 1.15, repeat: Infinity, ease: 'linear' }}
      />

      {/* Floating Dimensional Pin Above Car */}
      <motion.g
        animate={reducedMotion ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path
          d="M72 10 C64.2 10, 58 16.2, 58 24 C58 33.8, 72 44, 72 44 C72 44, 86 33.8, 86 24 C86 16.2, 79.8 10, 72 10 Z"
          fill={`url(#${uid}-pin)`}
        />
        <circle cx="72" cy="23.5" r="5.4" fill="#FFFFFF" />
        <circle cx="72" cy="23.5" r="2.6" fill={isCard ? '#4C1D95' : '#4C1D95'} />
      </motion.g>

      {/* Modern 3/4 Sleek Passenger Car */}
      <motion.g
        animate={reducedMotion ? undefined : { x: [-2, 2, -2], y: [0, -0.8, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Underbody Shadow Shell */}
        <path d="M18 79 C18 85, 24 89, 34 89 L80 92 C104 93, 118 86, 118 76 V71 L18 79 Z" fill="#2E1065" />

        {/* Sculpted Car Body */}
        <path
          d="M17 71 C17 64, 22 59, 30 57 L48 43 C53 39, 61 38, 71 38 H84 C93 38, 100 42, 105 50 L113 60 C116 65, 118 70, 116 76 C114 83, 106 87, 92 89 L39 86 C24 85, 17 79, 17 71 Z"
          fill={`url(#${uid}-body)`}
        />

        {/* Roof Highlight */}
        <path
          d="M42 47 C48 41, 57 38, 71 38 H84 C91 38, 96 41, 100 47 L85 49 H47 L42 47 Z"
          fill="#FFFFFF"
          fillOpacity="0.88"
        />

        {/* Windshield & Side Glass */}
        <path d="M46 47 L68 47.5 L62 62 H32 L46 47 Z" fill="#1E1B4B" />
        <path d="M47 49 L53 49 L44 60 H38 L47 49 Z" fill="#FFFFFF" fillOpacity="0.25" />
        <path d="M72 47.5 L98 47 L105 58 L70 62 L72 47.5 Z" fill="#1E1B4B" />

        {/* Headlights */}
        <path d="M20 66 C24 64.5, 31 65, 33 69 C30.5 71, 23.5 71, 19.5 68.5 L20 66 Z" fill="#FEF08A" />
        <path d="M51 67 C56 65.5, 62.5 66, 65 70 C61.5 72, 54.5 72, 50.5 69.5 L51 67 Z" fill="#FEF9C3" />

        {/* Grille */}
        <rect x="34" y="72" width="16" height="6.5" rx="3.2" fill="#1E1B4B" />

        {/* Front & Rear Alloy Wheels */}
        <g transform="translate(72, 85)">
          <circle cx="0" cy="0" r="11.5" fill="#0F172A" />
          <circle cx="0" cy="0" r="7.4" fill="#FFFFFF" />
          <motion.g
            animate={reducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
          >
            <line x1="-5" y1="0" x2="5" y2="0" stroke="#4C1D95" strokeWidth="1.7" strokeLinecap="round" />
            <line x1="0" y1="-5" x2="0" y2="5" stroke="#4C1D95" strokeWidth="1.7" strokeLinecap="round" />
          </motion.g>
        </g>

        <g transform="translate(105, 78)">
          <circle cx="0" cy="0" r="9.8" fill="#0F172A" />
          <circle cx="0" cy="0" r="6.2" fill="#FFFFFF" />
          <motion.g
            animate={reducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
          >
            <line x1="-4.2" y1="0" x2="4.2" y2="0" stroke="#4C1D95" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="0" y1="-4.2" x2="0" y2="4.2" stroke="#4C1D95" strokeWidth="1.6" strokeLinecap="round" />
          </motion.g>
        </g>
      </motion.g>
    </svg>
  );
}

function StayVector({
  tone = 'onBanner',
  reducedMotion,
}: {
  tone?: 'onBanner' | 'onCard';
  reducedMotion: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const isCard = tone === 'onCard';

  return (
    <svg
      viewBox="0 0 132 118"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-full w-full overflow-visible"
    >
      <defs>
        <radialGradient id={`${uid}-ground`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isCard ? '#BE185D' : '#0F172A'} stopOpacity="0.25" />
          <stop offset="100%" stopColor={isCard ? '#BE185D' : '#0F172A'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-duvet`} x1="15%" y1="15%" x2="85%" y2="85%">
          <stop offset="0%" stopColor={isCard ? '#FB7185' : '#FFFFFF'} />
          <stop offset="100%" stopColor={isCard ? '#BE185D' : '#FFE4E6'} />
        </linearGradient>
        <linearGradient id={`${uid}-headboard`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={isCard ? '#FECDD3' : '#FFFFFF'} stopOpacity={isCard ? '1' : '0.45'} />
          <stop offset="100%" stopColor={isCard ? '#FDA4AF' : '#FFE4E6'} stopOpacity={isCard ? '1' : '0.25'} />
        </linearGradient>
      </defs>

      {/* Floor Shadow */}
      <ellipse cx="66" cy="96" rx="50" ry="7.5" fill={`url(#${uid}-ground)`} />

      {/* Warm Glowing Bedside Lamp Aura */}
      <motion.circle
        cx="104"
        cy="42"
        r="21"
        fill="#FDE68A"
        animate={
          reducedMotion
            ? { opacity: 0.28, scale: 1 }
            : { opacity: [0.2, 0.44, 0.2], scale: [0.95, 1.08, 0.95] }
        }
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '104px 42px' }}
      />

      {/* Bedside Nightstand + Glowing Lamp */}
      <rect
        x="95"
        y="68"
        width="18"
        height="22"
        rx="4"
        fill={isCard ? '#FECDD3' : '#FFFFFF'}
        fillOpacity={isCard ? 0.95 : 0.35}
      />
      <rect x="102.5" y="51" width="3" height="17" rx="1.5" fill={isCard ? '#BE185D' : '#FFFFFF'} />
      <path d="M94 51 L114 51 L109.5 36 L98.5 36 Z" fill={isCard ? '#FBBF24' : '#FEF08A'} />

      {/* Sculpted Cozy Bed Headboard */}
      <rect x="16" y="34" width="72" height="39" rx="9" fill={`url(#${uid}-headboard)`} />

      {/* Plush Plump Pillows (Gentle Float) */}
      <motion.g
        animate={reducedMotion ? undefined : { y: [0, -1.4, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="22" y="45" width="27" height="14" rx="6.5" fill="#FFFFFF" />
        <rect x="55" y="45" width="27" height="14" rx="6.5" fill="#FFFFFF" />
        <path d="M25 51 H45" stroke="#FECDD3" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M58 51 H78" stroke="#FECDD3" strokeWidth="1.4" strokeLinecap="round" />
      </motion.g>

      {/* Cozy Duvet & Layered Blanket */}
      <rect x="13" y="58" width="78" height="27" rx="7" fill={`url(#${uid}-duvet)`} />
      <path
        d="M13 68 C34 63.5, 68 63.5, 91 68 V80 C91 83.2, 88.2 86, 85 86 H19 C15.8 86, 13 83.2, 13 80 Z"
        fill={isCard ? '#BE185D' : '#FFE4E6'}
      />
      <path
        d="M13 68 C34 63, 68 63, 91 68"
        stroke={isCard ? '#FFE4E6' : '#E11D48'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity={isCard ? 0.65 : 0.45}
      />

      {/* Bed Frame Legs */}
      <rect x="19" y="86" width="5.5" height="6.5" rx="2.2" fill={isCard ? '#9D174D' : '#FFFFFF'} fillOpacity="0.9" />
      <rect x="79" y="86" width="5.5" height="6.5" rx="2.2" fill={isCard ? '#9D174D' : '#FFFFFF'} fillOpacity="0.9" />
    </svg>
  );
}

export function BannerVectorIllustrations({
  category,
  tone = 'onBanner',
  reducedMotion = false,
}: BannerVectorProps) {
  if (category === 'ride') return <RideVector tone={tone} reducedMotion={reducedMotion} />;
  if (category === 'stay') return <StayVector tone={tone} reducedMotion={reducedMotion} />;
  return <FoodVector tone={tone} reducedMotion={reducedMotion} />;
}
