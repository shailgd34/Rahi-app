import { useEffect, useId, useState } from 'react';
import { LottieSvg } from 'lottie-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import tataNeuAiAssistAnimation from '@/assets/animations/tata-neu-ai-assist.json';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

interface FloatingAIButtonProps {
  /** Kept optional for wizard compatibility; circular button remains pure white */
  accentHex?: string;
  onClick: () => void;
  listening?: boolean;
  ariaLabel?: string;
  bottomOffsetPx?: number;
  showBubbleOnMount?: boolean;
}

/**
 * Custom animated Aurora Intelligence Orb SVG (viewBox 0 0 48 48).
 * Features independent organic morphing colour layers (pink, magenta, purple, cyan),
 * shifting gradient coordinates, a breathing luminous centre, a strictly stationary
 * outer circular boundary, and a smooth transition into audio waves when listening.
 */
export function AuroraOrbIcon({
  disableMotion,
  listening = false,
  gradientId,
  sizeClassName = 'h-[38px] w-[38px]',
}: {
  disableMotion: boolean;
  listening?: boolean;
  gradientId?: string;
  sizeClassName?: string;
}) {
  const reactId = useId().replace(/:/g, '');
  const uid = gradientId ? `${gradientId}-${reactId}` : `rahi-aurora-${reactId}`;

  // Organic 4-segment closed cubic Bezier loops with identical command structure for smooth morphing
  const cyanPaths = [
    'M16 7C25 4 36 8 38 17C40 25 32 30 22 29C13 28 7 22 9 14C10 10 12 8 16 7Z',
    'M19 6C29 6 38 12 37 21C36 29 27 32 18 28C10 25 6 18 10 11C12 8 15 6 19 6Z',
    'M14 9C23 4 34 6 39 15C42 23 34 31 24 30C15 29 6 23 8 15C9 12 11 10 14 9Z',
    'M16 7C25 4 36 8 38 17C40 25 32 30 22 29C13 28 7 22 9 14C10 10 12 8 16 7Z',
  ];

  const purplePaths = [
    'M10 19C14 11 26 10 34 16C41 22 40 34 31 39C22 44 10 40 7 31C5 26 7 22 10 19Z',
    'M13 17C20 11 31 12 37 20C42 27 38 38 28 41C19 43 8 37 7 28C6 23 9 20 13 17Z',
    'M8 22C12 13 24 9 33 15C40 20 41 32 33 38C25 44 12 42 7 33C5 28 6 25 8 22Z',
    'M10 19C14 11 26 10 34 16C41 22 40 34 31 39C22 44 10 40 7 31C5 26 7 22 10 19Z',
  ];

  const magentaPinkPaths = [
    'M23 12C33 11 41 19 40 29C39 38 29 43 20 40C12 37 11 27 14 19C16 14 19 12 23 12Z',
    'M20 14C30 10 40 16 41 26C42 35 33 42 23 41C14 39 10 30 13 22C15 17 17 15 20 14Z',
    'M25 11C35 12 42 21 39 31C36 40 26 44 18 39C11 35 11 25 15 18C18 13 21 11 25 11Z',
    'M23 12C33 11 41 19 40 29C39 38 29 43 20 40C12 37 11 27 14 19C16 14 19 12 23 12Z',
  ];

  const waveBars = [
    { x: 14.5, baseH: 7, peakH: 13, dur: 0.62, delay: 0.0 },
    { x: 18.8, baseH: 11, peakH: 20, dur: 0.54, delay: 0.1 },
    { x: 23.1, baseH: 14, peakH: 24, dur: 0.48, delay: 0.18 },
    { x: 27.4, baseH: 10, peakH: 18, dur: 0.58, delay: 0.08 },
    { x: 31.7, baseH: 7, peakH: 12, dur: 0.66, delay: 0.14 },
  ];

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={cn('block shrink-0 select-none', sizeClassName)}
      aria-hidden="true"
    >
      <defs>
        {/* Strictly stationary outer circular boundary */}
        <clipPath id={`${uid}-clip`}>
          <circle cx="24" cy="24" r="22" />
        </clipPath>

        {/* Soft aurora diffusion without harsh edges */}
        <filter id={`${uid}-blur`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>

        {/* Bright pearlescent base interior (no dark background) */}
        <radialGradient id={`${uid}-base`} cx="46%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="48%" stopColor="#FAF5FF" />
          <stop offset="78%" stopColor="#FCE7F3" />
          <stop offset="100%" stopColor="#E0F7FA" />
        </radialGradient>

        {/* Cyan aurora layer gradient */}
        <motion.linearGradient
          id={`${uid}-cyan`}
          gradientUnits="userSpaceOnUse"
          initial={{ x1: 6, y1: 6, x2: 38, y2: 30 }}
          animate={
            disableMotion
              ? undefined
              : {
                  x1: [6, 12, 4, 6],
                  y1: [6, 10, 14, 6],
                  x2: [38, 34, 42, 38],
                  y2: [30, 36, 26, 30],
                }
          }
          transition={
            disableMotion
              ? undefined
              : { duration: 8.4, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#22D3EE" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.18" />
        </motion.linearGradient>

        {/* Purple aurora layer gradient */}
        <motion.linearGradient
          id={`${uid}-purple`}
          gradientUnits="userSpaceOnUse"
          initial={{ x1: 10, y1: 38, x2: 38, y2: 12 }}
          animate={
            disableMotion
              ? undefined
              : {
                  x1: [10, 16, 6, 10],
                  y1: [38, 32, 40, 38],
                  x2: [38, 42, 32, 38],
                  y2: [12, 18, 10, 12],
                }
          }
          transition={
            disableMotion
              ? undefined
              : { duration: 9.2, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <stop offset="0%" stopColor="#9333EA" stopOpacity="0.82" />
          <stop offset="52%" stopColor="#A855F7" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#C084FC" stopOpacity="0.18" />
        </motion.linearGradient>

        {/* Pink & Magenta aurora layer gradient */}
        <motion.linearGradient
          id={`${uid}-magenta`}
          gradientUnits="userSpaceOnUse"
          initial={{ x1: 38, y1: 14, x2: 14, y2: 40 }}
          animate={
            disableMotion
              ? undefined
              : {
                  x1: [38, 34, 42, 38],
                  y1: [14, 20, 12, 14],
                  x2: [14, 20, 10, 14],
                  y2: [40, 36, 42, 40],
                }
          }
          transition={
            disableMotion
              ? undefined
              : { duration: 7.4, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <stop offset="0%" stopColor="#F472B6" stopOpacity="0.88" />
          <stop offset="48%" stopColor="#EC4899" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#C02678" stopOpacity="0.72" />
        </motion.linearGradient>

        {/* Subtle luminous centre core */}
        <radialGradient id={`${uid}-core`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="42%" stopColor="#FDF4FF" stopOpacity="0.58" />
          <stop offset="76%" stopColor="#CFFAFE" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        {/* Soft glass depth sheen */}
        <linearGradient id={`${uid}-sheen`} x1="12" y1="5" x2="30" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
          <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Everything rendered inside the stationary circular boundary */}
      <g clipPath={`url(#${uid}-clip)`}>
        {/* Soft pearlescent light base */}
        <circle cx="24" cy="24" r="22" fill={`url(#${uid}-base)`} />

        {/* Organic diffused aurora layers */}
        <g filter={`url(#${uid}-blur)`}>
          {/* Layer 1: Purple depth ribbon */}
          <motion.path
            d={purplePaths[0]}
            fill={`url(#${uid}-purple)`}
            animate={
              disableMotion
                ? undefined
                : {
                    d: purplePaths,
                    rotate: [0, 14, -8, 0],
                    scale: listening ? [1, 1.08, 0.98, 1] : [0.97, 1.04, 0.99, 0.97],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : {
                    duration: listening ? 3.8 : 9.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            style={{ transformOrigin: '24px 24px' }}
          />

          {/* Layer 2: Cyan upper aurora sweep */}
          <motion.path
            d={cyanPaths[0]}
            fill={`url(#${uid}-cyan)`}
            animate={
              disableMotion
                ? undefined
                : {
                    d: cyanPaths,
                    x: [-1, 2.2, -1.5, -1],
                    y: [-0.8, 1.6, -1.2, -0.8],
                    rotate: [0, -12, 10, 0],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : {
                    duration: listening ? 3.2 : 8.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            style={{ transformOrigin: '24px 20px' }}
          />

          {/* Layer 3: Pink & Magenta warm aurora veil */}
          <motion.path
            d={magentaPinkPaths[0]}
            fill={`url(#${uid}-magenta)`}
            animate={
              disableMotion
                ? undefined
                : {
                    d: magentaPinkPaths,
                    x: [1.2, -2, 1.5, 1.2],
                    y: [0.8, -1.4, 1.2, 0.8],
                    scale: [0.96, 1.05, 0.98, 0.96],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : {
                    duration: listening ? 2.8 : 6.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            style={{ transformOrigin: '26px 26px' }}
          />
        </g>

        {/* Subtle breathing luminous centre */}
        <motion.circle
          cx="24"
          cy="24"
          r="15"
          fill={`url(#${uid}-core)`}
          animate={
            disableMotion
              ? { opacity: listening ? 0.52 : 0.82 }
              : listening
                ? { scale: [0.94, 1.08, 0.94], opacity: [0.46, 0.68, 0.46] }
                : { scale: [0.92, 1.1, 0.92], opacity: [0.68, 0.94, 0.68] }
          }
          transition={
            disableMotion
              ? { duration: 0.35 }
              : {
                  duration: listening ? 1.6 : 6.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          style={{ transformOrigin: '24px 24px' }}
        />

        {/* Subtle spherical depth highlight near top */}
        <ellipse
          cx="21"
          cy="11.5"
          rx="12.5"
          ry="5.5"
          transform="rotate(-14 21 11.5)"
          fill={`url(#${uid}-sheen)`}
        />

        {/* Smooth responsive audio-wave transition when microphone is active */}
        <AnimatePresence>
          {listening && (
            <motion.g
              key="aurora-audio-wave"
              initial={disableMotion ? { opacity: 1 } : { opacity: 0, scale: 0.72 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={disableMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72 }}
              transition={{ duration: disableMotion ? 0 : 0.32, ease: 'easeOut' }}
              style={{ transformOrigin: '24px 24px' }}
            >
              {/* Soft voice ripple halo */}
              {!disableMotion && (
                <motion.circle
                  cx="24"
                  cy="24"
                  r="14"
                  stroke="#FFFFFF"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                  initial={{ scale: 0.75, opacity: 0.55 }}
                  animate={{ scale: [0.78, 1.18], opacity: [0.55, 0] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                  style={{ transformOrigin: '24px 24px' }}
                />
              )}

              {/* 5 fluid luminous white audio-wave bars */}
              {waveBars.map((bar) => (
                <motion.rect
                  key={bar.x}
                  x={bar.x}
                  width="2.4"
                  rx="1.2"
                  fill="#FFFFFF"
                  fillOpacity="0.95"
                  initial={{
                    y: 24 - bar.baseH / 2,
                    height: bar.baseH,
                  }}
                  animate={
                    disableMotion
                      ? { y: 24 - (bar.baseH + 3) / 2, height: bar.baseH + 3 }
                      : {
                          y: [
                            24 - bar.baseH / 2,
                            24 - bar.peakH / 2,
                            24 - bar.baseH / 2,
                          ],
                          height: [bar.baseH, bar.peakH, bar.baseH],
                        }
                  }
                  transition={
                    disableMotion
                      ? undefined
                      : {
                          duration: bar.dur,
                          delay: bar.delay,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                  }
                />
              ))}
            </motion.g>
          )}
        </AnimatePresence>
      </g>
    </svg>
  );
}

/** Backwards-compatible alias preserved for existing imports */
export const AnimatedAIIcon = AuroraOrbIcon;

export function FloatingAIButton({
  onClick,
  ariaLabel = 'Add with AI',
  bottomOffsetPx = 82,
  showBubbleOnMount = false,
}: FloatingAIButtonProps) {
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const sysReduced = useReducedMotion();
  const disableMotion = Boolean(reducedMotion || sysReduced || isFigmaExportActive());

  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [introVisible, setIntroVisible] = useState(showBubbleOnMount);

  useEffect(() => {
    if (!showBubbleOnMount || isFigmaExportActive()) return;
    const timer = window.setTimeout(() => {
      setIntroVisible(false);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [showBubbleOnMount]);

  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;

    const updateOffset = () => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(inset > 80 ? Math.round(inset) : 0);
    };

    vv.addEventListener('resize', updateOffset);
    vv.addEventListener('scroll', updateOffset);
    return () => {
      vv.removeEventListener('resize', updateOffset);
      vv.removeEventListener('scroll', updateOffset);
    };
  }, []);

  return (
    <div
      style={{
        bottom: `calc(env(safe-area-inset-bottom, 0px) + ${bottomOffsetPx}px + ${keyboardOffset}px)`,
      }}
      className="pointer-events-none fixed inset-x-0 z-20 px-4 transition-[bottom] duration-150"
    >
      <div className="mx-auto flex max-w-2xl justify-end">
        <div className="pointer-events-auto relative inline-flex flex-col items-end">
          <AnimatePresence>
            {introVisible && (
              <motion.div
                role="status"
                initial={disableMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={disableMotion ? undefined : { opacity: 0, y: 4 }}
                transition={{ duration: disableMotion ? 0 : 0.18, ease: 'easeOut' }}
                className="pointer-events-none absolute right-0 bottom-full mb-2 flex items-center rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 dark:border-[#334155] dark:bg-[#1E293B]"
              >
                <span className="whitespace-nowrap text-[12.5px] leading-[16px] font-medium text-[#111827] dark:text-[#F8FAFC]">
                  Hi! Ask Raahi
                </span>
                <span
                  aria-hidden="true"
                  className="absolute -bottom-[4px] right-[20px] h-2 w-2 rotate-45 border-r border-b border-[#E2E8F0] bg-white dark:border-[#334155] dark:bg-[#1E293B]"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            type="button"
            onClick={() => {
              if (introVisible) setIntroVisible(false);
              onClick();
            }}
            aria-label={ariaLabel}
            whileTap={disableMotion ? undefined : { scale: 0.92 }}
            transition={{ duration: 0.12 }}
            className="relative flex h-[48px] w-[48px] items-center justify-center overflow-hidden rounded-full border border-[#E2E8F0] bg-white shadow-[0_6px_18px_rgba(15,23,42,0.10)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:border-white/80 dark:bg-white"
          >
            <div aria-hidden="true" className="pointer-events-none flex h-[46px] w-[46px] items-center justify-center">
              <LottieSvg
                src={tataNeuAiAssistAnimation}
                autoplay={!disableMotion}
                speed={1}
                className="h-full w-full"
              />
            </div>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
