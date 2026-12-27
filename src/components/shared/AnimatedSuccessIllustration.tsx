import { motion } from 'motion/react';
import { cn } from '@/utils/cn';

const DEFAULT_PARTICLES = [
  { id: 'p1', angle: -90, dist: 62, r: 4, colorKey: 'green' as const, delay: 0.42 },
  { id: 'p2', angle: -42, dist: 64, r: 3.5, colorKey: 'accent' as const, delay: 0.46 },
  { id: 'p3', angle: 8, dist: 60, r: 4, colorKey: 'amber' as const, delay: 0.48 },
  { id: 'p4', angle: 50, dist: 64, r: 3, colorKey: 'accent' as const, delay: 0.44 },
  { id: 'p5', angle: 128, dist: 60, r: 3.5, colorKey: 'accent' as const, delay: 0.49 },
  { id: 'p6', angle: 175, dist: 62, r: 4, colorKey: 'green' as const, delay: 0.45 },
  { id: 'p7', angle: -138, dist: 64, r: 3, colorKey: 'amber' as const, delay: 0.47 },
  { id: 'p8', angle: -18, dist: 54, r: 2.5, colorKey: 'green' as const, delay: 0.51 },
];

export function AnimatedSuccessIllustration({
  reducedMotion,
  accentHex = '#1E3A8A',
  sizeClass = 'h-[156px] w-[156px]',
}: {
  reducedMotion: boolean;
  accentHex?: string;
  sizeClass?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn('relative flex shrink-0 items-center justify-center', sizeClass)}
    >
      <svg viewBox="0 0 160 160" className="h-full w-full overflow-visible" fill="none">
        {/* Soft circular halo scales 0 -> 100% */}
        <motion.circle
          cx="80"
          cy="80"
          r="56"
          className="fill-[#ECFDF5] dark:fill-emerald-950/55"
          initial={reducedMotion ? false : { scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
          }
          style={{ transformOrigin: '80px 80px' }}
        />

        {/* Subtle decorative outer ring */}
        <motion.circle
          cx="80"
          cy="80"
          r="46"
          fill={accentHex}
          fillOpacity={0.08}
          initial={reducedMotion ? false : { scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { delay: 0.08, duration: 0.34, ease: [0.22, 1, 0.36, 1] }
          }
          style={{ transformOrigin: '80px 80px' }}
        />

        {/* Single-play celebratory particles */}
        {!reducedMotion &&
          DEFAULT_PARTICLES.map((pt) => {
            const rad = (pt.angle * Math.PI) / 180;
            const tx = 80 + Math.cos(rad) * pt.dist;
            const ty = 80 + Math.sin(rad) * pt.dist;
            const fill =
              pt.colorKey === 'green'
                ? '#16A34A'
                : pt.colorKey === 'amber'
                  ? '#F59E0B'
                  : accentHex;
            return (
              <motion.circle
                key={pt.id}
                r={pt.r}
                fill={fill}
                initial={{ cx: 80, cy: 80, opacity: 0, scale: 0.3 }}
                animate={{
                  cx: [80, tx, tx + Math.cos(rad) * 4],
                  cy: [80, ty, ty + Math.sin(rad) * 4],
                  opacity: [0, 0.95, 0],
                  scale: [0.4, 1.15, 0.7],
                }}
                transition={{
                  delay: pt.delay,
                  duration: 0.68,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            );
          })}

        {/* Main green success circle */}
        <motion.circle
          cx="80"
          cy="80"
          r="34"
          fill="#16A34A"
          initial={reducedMotion ? false : { scale: 0.25, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  delay: 0.16,
                  type: 'spring',
                  stiffness: 340,
                  damping: 20,
                }
          }
          style={{ transformOrigin: '80px 80px' }}
        />

        {/* Self-drawing checkmark */}
        <motion.path
          d="M65.5 80.5 L75.5 90.5 L95.5 70.5"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { delay: 0.38, duration: 0.38, ease: [0.22, 1, 0.36, 1] }
          }
        />
      </svg>
    </div>
  );
}
