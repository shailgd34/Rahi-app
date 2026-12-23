import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Check, MapPin } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import {
  FoodThaliIllustrationSvg,
  RideCarIllustrationSvg,
  StayHouseIllustrationSvg,
} from './OnboardingIllustrations';

interface OnboardingPageProps {
  initialSlide?: number;
  staticFrame?: boolean;
}

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

// Smooth curved route anchored from Near You badge -> Ride -> Stay -> Food
const CONNECTING_ROUTE_PATH =
  'M 96 326 C 74 268, 86 202, 108 176 C 150 132, 212 104, 280 96 C 306 158, 288 246, 266 322';

export function OnboardingPage({ staticFrame = false }: OnboardingPageProps) {
  const navigate = useNavigate();
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const prefReducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const systemReducedMotion = useReducedMotion();

  const disableMotion = Boolean(
    staticFrame || prefReducedMotion || systemReducedMotion || isFigmaExportActive(),
  );

  const finish = useCallback(() => {
    if (staticFrame) return;
    completeOnboarding();
    navigate('/language');
  }, [staticFrame, completeOnboarding, navigate]);

  return (
    <main
      id={staticFrame ? undefined : 'main-content'}
      className="relative flex min-h-full w-full flex-1 flex-col justify-between overflow-hidden bg-[#FCFDFF] px-4 pt-9 pb-6"
    >
      {/* Overhead Spotlight Beams + Radial Origin Glow (Behind Map Lines & Cards, Bottom Area Clean) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[470px] overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, black 12%, rgba(0,0,0,0.6) 54%, transparent 96%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, black 12%, rgba(0,0,0,0.6) 54%, transparent 96%)',
        }}
      >
        {/* Subtle Radial Glow at Top-Center Light Origin */}
        <motion.div
          animate={
            disableMotion
              ? undefined
              : {
                  opacity: [0.1, 0.16, 0.1],
                  scale: [1, 1.04, 1],
                }
          }
          transition={
            disableMotion
              ? undefined
              : {
                  duration: 9,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          style={{
            opacity: disableMotion ? 0.13 : undefined,
            background:
              'radial-gradient(ellipse 64% 52% at 50% 4%, rgba(37, 99, 235, 0.9) 0%, rgba(124, 58, 237, 0.45) 45%, rgba(252, 253, 255, 0) 80%)',
          }}
          className="absolute -top-10 left-1/2 h-[340px] w-[420px] -translate-x-1/2 blur-2xl"
        />

        {/* 4 Wide Translucent Light Rays Spreading Diagonally Downward */}
        <motion.div
          animate={
            disableMotion
              ? undefined
              : {
                  opacity: [0.08, 0.16, 0.08],
                }
          }
          transition={
            disableMotion
              ? undefined
              : {
                  duration: 9,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          style={{ opacity: disableMotion ? 0.12 : undefined }}
          className="absolute inset-0"
        >
          {/* Ray Pair A: Outer Sky-Blue Diagonal Beams (+22deg / -24deg) */}
          <motion.div
            animate={disableMotion ? undefined : { rotate: [-1.4, 1.4, -1.4] }}
            transition={
              disableMotion
                ? undefined
                : { duration: 9.5, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ transformOrigin: '50% 0%' }}
            className="absolute inset-0"
          >
            <div
              className="absolute -top-8 left-1/2 h-[440px] w-[110px] -translate-x-1/2 rotate-[24deg] blur-[18px]"
              style={{
                transformOrigin: '50% 0%',
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(37,99,235,0.88) 28%, rgba(56,189,248,0.45) 65%, transparent 100%)',
              }}
            />
            <div
              className="absolute -top-8 left-1/2 h-[450px] w-[118px] -translate-x-1/2 -rotate-[25deg] blur-[20px]"
              style={{
                transformOrigin: '50% 0%',
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(59,130,246,0.82) 28%, rgba(167,139,250,0.45) 66%, transparent 100%)',
              }}
            />
          </motion.div>

          {/* Ray Pair B: Inner Sky-Blue & Lavender Spotlight Beams (+8deg / -9deg) */}
          <motion.div
            animate={disableMotion ? undefined : { rotate: [1.3, -1.3, 1.3] }}
            transition={
              disableMotion
                ? undefined
                : { duration: 8.5, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ transformOrigin: '50% 0%' }}
            className="absolute inset-0"
          >
            <div
              className="absolute -top-8 left-1/2 h-[430px] w-[92px] -translate-x-1/2 rotate-[8deg] blur-[15px]"
              style={{
                transformOrigin: '50% 0%',
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(30,58,138,0.75) 26%, rgba(96,165,250,0.42) 64%, transparent 100%)',
              }}
            />
            <div
              className="absolute -top-8 left-1/2 h-[435px] w-[96px] -translate-x-1/2 -rotate-[9deg] blur-[16px]"
              style={{
                transformOrigin: '50% 0%',
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(124,58,237,0.72) 28%, rgba(147,197,253,0.42) 64%, transparent 100%)',
              }}
            />
          </motion.div>
        </motion.div>
      </div>

      {/* Illustration Stage with Abstract Map Streets & Animated Connecting Route */}
      <section
        aria-label="Raahi Food, Ride, and Stay services"
        className="relative z-10 mx-auto h-[428px] w-full max-w-[361px] shrink-0 select-none"
      >
        {/* Minimal Abstract Street-Map Pattern (Curved Streets, Blocks, Roundabouts) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          style={{
            maskImage: 'radial-gradient(ellipse 86% 84% at 50% 48%, black 38%, transparent 94%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 86% 84% at 50% 48%, black 38%, transparent 94%)',
          }}
        >
          <svg
            viewBox="0 0 361 428"
            className="h-full w-full opacity-[0.075]"
            fill="none"
          >
            {/* Neighbourhood Blocks & Parks */}
            <rect x="38" y="42" width="58" height="38" rx="12" fill="#94A3B8" fillOpacity="0.28" />
            <rect x="210" y="164" width="66" height="44" rx="14" fill="#94A3B8" fillOpacity="0.24" />
            <rect x="64" y="218" width="52" height="40" rx="12" fill="#94A3B8" fillOpacity="0.22" />
            <rect x="196" y="340" width="64" height="34" rx="11" fill="#94A3B8" fillOpacity="0.24" />

            {/* Organic Curved Arterial Streets */}
            <path d="M-16 102 C84 88, 174 58, 376 92" stroke="#1E3A8A" strokeWidth="2.4" />
            <path d="M-12 204 C98 188, 198 156, 378 214" stroke="#475569" strokeWidth="2" />
            <path d="M-14 314 C104 298, 214 274, 372 308" stroke="#1E3A8A" strokeWidth="2.2" />
            <path d="M72 -14 C96 108, 48 242, 62 442" stroke="#475569" strokeWidth="2" />
            <path d="M188 -12 C164 118, 218 248, 178 442" stroke="#1E3A8A" strokeWidth="2.4" />
            <path d="M294 -10 C276 112, 316 258, 286 440" stroke="#475569" strokeWidth="1.8" />

            {/* Subtle Secondary Curved Streets & Roundabout */}
            <path d="M112 36 C128 96, 124 148, 178 164" stroke="#64748B" strokeWidth="1.2" />
            <path d="M182 246 C228 244, 266 266, 304 254" stroke="#64748B" strokeWidth="1.2" />
            <circle cx="176" cy="176" r="14" stroke="#1E3A8A" strokeWidth="1.8" fill="#FFFFFF" />
            <circle cx="176" cy="176" r="5" fill="#1E3A8A" fillOpacity="0.35" />
            <circle cx="72" cy="306" r="9" stroke="#087F5B" strokeWidth="1.5" fill="#FFFFFF" />
          </svg>

          {/* Animated Connecting Dotted Route Linking Near You -> Ride -> Stay -> Food */}
          <svg viewBox="0 0 361 428" className="absolute inset-0 h-full w-full" fill="none">
            <motion.path
              d={CONNECTING_ROUTE_PATH}
              stroke="#087F5B"
              strokeOpacity="0.32"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeDasharray="5 7"
              animate={disableMotion ? undefined : { strokeDashoffset: [0, -24] }}
              transition={
                disableMotion
                  ? undefined
                  : { duration: 2.4, ease: 'linear', repeat: Infinity }
              }
            />
          </svg>
        </div>

        {/* Glowing Coloured Route Dot + Subtle Trail Travelling Smoothly Along Route */}
        {!disableMotion && (
          <motion.div
            aria-hidden="true"
            style={{
              offsetPath: `path("${CONNECTING_ROUTE_PATH}")`,
              offsetRotate: '0deg',
            }}
            animate={{
              offsetDistance: ['0%', '100%'],
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: 7,
              times: [0, 0.08, 0.92, 1],
              ease: 'easeInOut',
              repeat: Infinity,
            }}
            className="pointer-events-none absolute top-0 left-0 z-[5] flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          >
            <span className="absolute h-5 w-5 rounded-full bg-[#34D399]/40 blur-[2px]" />
            <span className="absolute h-3.5 w-3.5 rounded-full bg-[#087F5B]/35" />
            <span className="relative h-2.5 w-2.5 rounded-full border border-white bg-[#087F5B] shadow-[0_0_8px_rgba(8,127,91,0.55)]" />
          </motion.div>
        )}

        {/* 1. STAY CARD — Top Right (4s independent calm float + <=1deg sway) */}
        <motion.div
          initial={disableMotion ? false : { opacity: 0.88, y: -18, rotate: 6 }}
          animate={{ opacity: 1, y: 0, rotate: 6 }}
          transition={
            disableMotion
              ? { duration: 0 }
              : { duration: 0.38, delay: 0.04, ease: EASE_OUT_EXPO }
          }
          className="absolute top-2 right-2 z-10"
        >
          <motion.div
            animate={
              disableMotion
                ? undefined
                : {
                    y: [0, -5, 0],
                    rotate: [0, 0.8, 0],
                    boxShadow: [
                      '0 14px 28px -10px rgba(15, 23, 42, 0.12)',
                      '0 22px 36px -12px rgba(15, 23, 42, 0.18)',
                      '0 14px 28px -10px rgba(15, 23, 42, 0.12)',
                    ],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : { duration: 4, repeat: Infinity, ease: 'easeInOut' }
            }
            style={
              disableMotion
                ? { boxShadow: '0 14px 28px -10px rgba(15, 23, 42, 0.12)' }
                : undefined
            }
            className="flex w-[150px] flex-col rounded-[20px] bg-white p-1.5"
          >
            <div className="flex items-center justify-center gap-1.5 pt-0.5 pb-1.5">
              <span className="text-[13px] font-semibold tracking-[-0.01em] text-[#0F172A]">
                Stay
              </span>
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#DB2777] text-white">
                <Check size={10} strokeWidth={3} />
              </span>
            </div>
            <div className="aspect-square w-full overflow-hidden rounded-[16px] bg-[#FCE5EF] p-1.5">
              <StayHouseIllustrationSvg />
            </div>
          </motion.div>
        </motion.div>

        {/* 2. RIDE CARD — Middle Left (5s independent calm float + <=1deg sway) */}
        <motion.div
          initial={disableMotion ? false : { opacity: 0.88, x: -18, rotate: -7 }}
          animate={{ opacity: 1, x: 0, rotate: -7 }}
          transition={
            disableMotion
              ? { duration: 0 }
              : { duration: 0.38, delay: 0.16, ease: EASE_OUT_EXPO }
          }
          className="absolute top-[86px] left-3 z-20"
        >
          <motion.div
            animate={
              disableMotion
                ? undefined
                : {
                    y: [0, 5, 0],
                    rotate: [0, -0.8, 0],
                    boxShadow: [
                      '0 16px 32px -10px rgba(15, 23, 42, 0.13)',
                      '0 24px 40px -12px rgba(15, 23, 42, 0.19)',
                      '0 16px 32px -10px rgba(15, 23, 42, 0.13)',
                    ],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : { duration: 5, repeat: Infinity, ease: 'easeInOut' }
            }
            style={
              disableMotion
                ? { boxShadow: '0 16px 32px -10px rgba(15, 23, 42, 0.13)' }
                : undefined
            }
            className="flex w-[160px] flex-col rounded-[20px] bg-white p-1.5"
          >
            <div className="flex items-center justify-center gap-1.5 pt-0.5 pb-1.5">
              <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#0F172A]">
                Ride
              </span>
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#7C3AED] text-white">
                <Check size={10} strokeWidth={3} />
              </span>
            </div>
            <div className="aspect-square w-full overflow-hidden rounded-[16px] bg-[#EDE5FF] p-1.5">
              <RideCarIllustrationSvg />
            </div>
          </motion.div>
        </motion.div>

        {/* 3. FOOD CARD — Bottom Right (6s independent calm float + <=1deg sway) */}
        <motion.div
          initial={disableMotion ? false : { opacity: 0.88, x: 14, y: 18, rotate: 5 }}
          animate={{ opacity: 1, x: 0, y: 0, rotate: 5 }}
          transition={
            disableMotion
              ? { duration: 0 }
              : { duration: 0.4, delay: 0.28, ease: EASE_OUT_EXPO }
          }
          className="absolute right-1.5 bottom-3 z-30"
        >
          <motion.div
            animate={
              disableMotion
                ? undefined
                : {
                    y: [0, -5, 0],
                    rotate: [0, 0.7, 0],
                    boxShadow: [
                      '0 18px 36px -12px rgba(15, 23, 42, 0.14)',
                      '0 26px 44px -14px rgba(15, 23, 42, 0.21)',
                      '0 18px 36px -12px rgba(15, 23, 42, 0.14)',
                    ],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
            }
            style={
              disableMotion
                ? { boxShadow: '0 20px 40px -12px rgba(15, 23, 42, 0.15)' }
                : undefined
            }
            className="flex w-[172px] flex-col rounded-[20px] bg-white p-1.5"
          >
            <div className="flex items-center justify-center gap-1.5 pt-0.5 pb-1.5">
              <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#0F172A]">
                Food
              </span>
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#1E3A8A] text-white">
                <Check size={10} strokeWidth={3} />
              </span>
            </div>
            <div className="aspect-square w-full overflow-hidden rounded-[16px] bg-[#E3EDFF] p-1.5">
              <FoodThaliIllustrationSvg />
            </div>
          </motion.div>
        </motion.div>

        {/* Deep Emerald Green Near You Badge Connected Directly to Route Origin */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[310px] left-[32px] z-40 flex items-center"
        >
          <span className="relative inline-flex items-center gap-1.5 rounded-full bg-[#087F5B] py-1.5 pr-3.5 pl-2 text-[12.5px] font-semibold text-white shadow-[0_10px_24px_rgba(8,127,91,0.32)]">
            <span className="relative flex h-5 w-5 items-center justify-center">
              {!disableMotion && (
                <>
                  <motion.span
                    animate={{ scale: [1, 2.3], opacity: [0.55, 0] }}
                    transition={{ duration: 2.3, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full bg-[#6EE7B7]"
                  />
                  <motion.span
                    animate={{ scale: [1, 2.3], opacity: [0.5, 0] }}
                    transition={{
                      duration: 2.3,
                      delay: 1.15,
                      repeat: Infinity,
                      ease: 'easeOut',
                    }}
                    className="absolute inset-0 rounded-full bg-[#34D399]"
                  />
                </>
              )}
              <span className="relative z-10 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white text-[#087F5B]">
                <MapPin size={10} strokeWidth={2.7} />
              </span>
            </span>
            <span>Near You</span>
          </span>
        </div>
      </section>

      {/* Preserved Bottom Copy & Full-Width Get Started CTA */}
      <section className="relative z-30 shrink-0 pt-2 text-center">
        <div className="mx-auto max-w-[360px] space-y-2.5">
          <h1
            style={{ fontFamily: 'var(--rahi-font-heading)' }}
            className="text-[clamp(24px,7.1vw,28px)] leading-[35px] font-bold tracking-[-0.025em] text-[#0F172A]"
          >
            <span className="block whitespace-nowrap">Find Food, Rides &amp; Stays.</span>
            <span className="block whitespace-nowrap text-[#1E3A8A]">Easily with Raahi.</span>
          </h1>
          <p className="mx-auto max-w-[320px] text-[15px] leading-[22px] font-medium text-[#475569]">
            Discover nearby services, all in one app.
          </p>
        </div>

        <motion.div
          initial={disableMotion ? false : { opacity: 0.9 }}
          animate={{ opacity: 1 }}
          transition={{ duration: disableMotion ? 0 : 0.25, delay: 0.16, ease: 'easeOut' }}
          className="mt-6 w-full"
        >
          <motion.button
            type="button"
            whileTap={disableMotion ? undefined : { scale: 0.985 }}
            transition={{ duration: 0.12 }}
            onClick={finish}
            className="inline-flex h-[54px] w-full items-center justify-center rounded-[16px] bg-[#1E3A8A] px-6 text-[16px] font-semibold text-white shadow-[0_10px_24px_rgba(30,58,138,0.22)] transition-colors hover:bg-[#172E6E] cursor-pointer"
          >
            Get Started
          </motion.button>
        </motion.div>
      </section>
    </main>
  );
}
