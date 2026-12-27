import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, MapPin } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import {
  FoodThaliIllustrationSvg,
  RideCarIllustrationSvg,
  StayHouseIllustrationSvg,
} from './OnboardingIllustrations';
import { DottedGlobeBackdrop } from './DottedGlobeBackdrop';

interface OnboardingPageProps {
  initialSlide?: number;
  staticFrame?: boolean;
}

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

// Smooth curved route anchored from Near You badge -> Ride -> Stay -> Food
const CONNECTING_ROUTE_PATH =
  'M 96 326 C 74 268, 86 202, 108 176 C 150 132, 212 104, 280 96 C 306 158, 288 246, 266 322';

const ONBOARDING_SLIDES = [
  {
    id: 'all',
    line1: 'Everything Nearby.',
    line2: 'Food, Rides & Stays.',
    subtitle: 'Trusted local services, all in one app.',
  },
  {
    id: 'daily',
    line1: 'Fresh Meals, Quick Rides.',
    line2: 'Comfortable Stays.',
    subtitle: 'Book verified kitchens, rides and rooms nearby.',
  },
  {
    id: 'raahi',
    line1: 'Explore, Book & Earn.',
    line2: 'Your Way with Raahi.',
    subtitle: 'Simple local discovery built around you.',
  },
] as const;

export function OnboardingPage({ staticFrame = false }: OnboardingPageProps) {
  const navigate = useNavigate();
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const prefReducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const systemReducedMotion = useReducedMotion();

  const disableMotion = Boolean(
    staticFrame || prefReducedMotion || systemReducedMotion || isFigmaExportActive(),
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  useEffect(() => {
    if (disableMotion) return;
    const timer = window.setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % ONBOARDING_SLIDES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [disableMotion]);

  const currentSlide = ONBOARDING_SLIDES[activeSlideIdx] ?? ONBOARDING_SLIDES[0];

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
      {/* Clean White Backdrop with Animated Polka-Dot Particle Wave & Transparent Dotted Globe */}
      <DottedGlobeBackdrop disableMotion={disableMotion} />

      {/* Illustration Stage with Thin Animated Curved Dotted Route Connecting Food, Ride & Stay */}
      <section
        aria-label="Raahi Food, Ride, and Stay services"
        className="relative z-10 mx-auto h-[424px] w-full max-w-[361px] shrink-0 select-none"
      >
        {/* Thin Animated Curved Dotted Route Behind Floating Cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <svg viewBox="0 0 361 428" className="h-full w-full" fill="none">
            <defs>
              <linearGradient id="onboarding-route-grad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="45%" stopColor="#7C3AED" />
                <stop offset="100%" stopColor="#E11D48" />
              </linearGradient>
            </defs>
            <motion.path
              d={CONNECTING_ROUTE_PATH}
              stroke="url(#onboarding-route-grad)"
              strokeOpacity="0.42"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="4 6"
              animate={disableMotion ? undefined : { strokeDashoffset: [0, -20] }}
              transition={
                disableMotion
                  ? undefined
                  : { duration: 2.2, ease: 'linear', repeat: Infinity }
              }
            />
          </svg>
        </div>

        {/* 1. STAY CARD — Top Right (Pink #FFF1F2 background, minimal border & gentle shadow) */}
        <motion.div
          initial={disableMotion ? false : { opacity: 0.9, y: -16, rotate: 6 }}
          animate={{ opacity: 1, y: 0, rotate: 6 }}
          transition={
            disableMotion
              ? { duration: 0 }
              : { duration: 0.4, delay: 0.04, ease: EASE_OUT_EXPO }
          }
          className="absolute top-2 right-2 z-10"
        >
          <motion.div
            animate={
              disableMotion
                ? undefined
                : {
                    y: [0, -5, 0],
                    rotate: [0, 0.7, 0],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : { duration: 4.2, delay: 0.1, repeat: Infinity, ease: 'easeInOut' }
            }
            className="flex w-[152px] flex-col rounded-[20px] border border-[#F1F5F9] bg-white p-1.5 shadow-[0_12px_26px_-12px_rgba(15,23,42,0.12)]"
          >
            <div className="flex items-center justify-center gap-1.5 pt-0.5 pb-1.5">
              <span className="text-[13px] font-semibold tracking-[-0.01em] text-[#0F172A]">
                Stay
              </span>
              <span
                style={{ backgroundImage: 'var(--raahi-stay-gradient)' }}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-white"
              >
                <Check size={10} strokeWidth={3} />
              </span>
            </div>
            <div className="aspect-square w-full overflow-hidden rounded-[16px] border border-[#FECDD3]/60 bg-[#FFF1F2] p-1">
              <StayHouseIllustrationSvg disableMotion={disableMotion} />
            </div>
          </motion.div>
        </motion.div>

        {/* 2. RIDE CARD — Middle Left (Purple #F5F3FF background, minimal border & gentle shadow) */}
        <motion.div
          initial={disableMotion ? false : { opacity: 0.9, x: -16, rotate: -7 }}
          animate={{ opacity: 1, x: 0, rotate: -7 }}
          transition={
            disableMotion
              ? { duration: 0 }
              : { duration: 0.4, delay: 0.16, ease: EASE_OUT_EXPO }
          }
          className="absolute top-[86px] left-2.5 z-20"
        >
          <motion.div
            animate={
              disableMotion
                ? undefined
                : {
                    y: [0, 5, 0],
                    rotate: [0, -0.7, 0],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : { duration: 5.2, delay: 0.45, repeat: Infinity, ease: 'easeInOut' }
            }
            className="flex w-[162px] flex-col rounded-[20px] border border-[#F1F5F9] bg-white p-1.5 shadow-[0_14px_28px_-12px_rgba(15,23,42,0.13)]"
          >
            <div className="flex items-center justify-center gap-1.5 pt-0.5 pb-1.5">
              <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#0F172A]">
                Ride
              </span>
              <span
                style={{ backgroundImage: 'var(--raahi-ride-gradient)' }}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-white"
              >
                <Check size={10} strokeWidth={3} />
              </span>
            </div>
            <div className="aspect-square w-full overflow-hidden rounded-[16px] border border-[#DDD6FE]/60 bg-[#F5F3FF] p-1">
              <RideCarIllustrationSvg disableMotion={disableMotion} />
            </div>
          </motion.div>
        </motion.div>

        {/* 3. FOOD CARD — Bottom Right (Blue #EFF6FF background, minimal border & gentle shadow) */}
        <motion.div
          initial={disableMotion ? false : { opacity: 0.9, x: 14, y: 16, rotate: 5 }}
          animate={{ opacity: 1, x: 0, y: 0, rotate: 5 }}
          transition={
            disableMotion
              ? { duration: 0 }
              : { duration: 0.42, delay: 0.28, ease: EASE_OUT_EXPO }
          }
          className="absolute right-1.5 bottom-3 z-30"
        >
          <motion.div
            animate={
              disableMotion
                ? undefined
                : {
                    y: [0, -5, 0],
                    rotate: [0, 0.65, 0],
                  }
            }
            transition={
              disableMotion
                ? undefined
                : { duration: 6.0, delay: 0.8, repeat: Infinity, ease: 'easeInOut' }
            }
            className="flex w-[172px] flex-col rounded-[20px] border border-[#F1F5F9] bg-white p-1.5 shadow-[0_16px_32px_-12px_rgba(15,23,42,0.14)]"
          >
            <div className="flex items-center justify-center gap-1.5 pt-0.5 pb-1.5">
              <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#0F172A]">
                Food
              </span>
              <span
                style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-white"
              >
                <Check size={10} strokeWidth={3} />
              </span>
            </div>
            <div className="aspect-square w-full overflow-hidden rounded-[16px] border border-[#BFDBFE]/60 bg-[#EFF6FF] p-1">
              <FoodThaliIllustrationSvg disableMotion={disableMotion} />
            </div>
          </motion.div>
        </motion.div>

        {/* Small Blue Location Pin with Gentle Radar Pulse Anchored to Route Origin */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[310px] left-[32px] z-[5] flex items-center"
        >
          <span
            style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
            className="relative inline-flex items-center gap-1.5 rounded-full py-1.5 pr-3.5 pl-2 text-[12.5px] font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.28)]"
          >
            <span className="relative flex h-5 w-5 items-center justify-center">
              {!disableMotion && (
                <>
                  <motion.span
                    animate={{ scale: [1, 2.3], opacity: [0.55, 0] }}
                    transition={{ duration: 2.3, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full bg-[#93C5FD]"
                  />
                  <motion.span
                    animate={{ scale: [1, 2.3], opacity: [0.5, 0] }}
                    transition={{
                      duration: 2.3,
                      delay: 1.15,
                      repeat: Infinity,
                      ease: 'easeOut',
                    }}
                    className="absolute inset-0 rounded-full bg-[#60A5FA]"
                  />
                </>
              )}
              <span className="relative z-10 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white text-[#1E3A8A]">
                <MapPin size={10} strokeWidth={2.7} />
              </span>
            </span>
            <span>Near You</span>
          </span>
        </div>
      </section>

      {/* Preserved Bottom Copy & Full-Width Get Started CTA */}
      <section className="relative z-30 shrink-0 pt-2 text-center">
        <div className="mx-auto max-w-[360px]">
          <div className="min-h-[118px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlide.id}
                initial={disableMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={disableMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{
                  duration: disableMotion ? 0 : 0.4,
                  ease: EASE_OUT_EXPO,
                }}
                className="space-y-2.5"
              >
                <h1
                  style={{ fontFamily: 'var(--rahi-font-heading)' }}
                  className="text-[clamp(22px,6.1vw,24px)] leading-[32px] font-bold tracking-[-0.015em] text-[#0F172A]"
                >
                  <span className="block whitespace-nowrap">{currentSlide.line1}</span>
                  <span className="block whitespace-nowrap text-[#1E3A8A]">
                    {currentSlide.line2}
                  </span>
                </h1>
                <p className="mx-auto max-w-[320px] text-[15px] leading-[22px] font-medium text-[#475569]">
                  {currentSlide.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div
            aria-label="Onboarding highlights"
            className="mt-2 flex items-center justify-center gap-1.5"
          >
            {ONBOARDING_SLIDES.map((slide, idx) => {
              const isActive = idx === activeSlideIdx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Show slide ${idx + 1}: ${slide.line1}`}
                  aria-pressed={isActive}
                  onClick={() => setActiveSlideIdx(idx)}
                  className="inline-flex h-5 cursor-pointer items-center justify-center px-0.5"
                >
                  <span
                    className={
                      isActive
                        ? 'h-1.5 w-4 rounded-full bg-[#1E3A8A] transition-all duration-300'
                        : 'h-1.5 w-1.5 rounded-full bg-[#CBD5E1] transition-all duration-300'
                    }
                  />
                </button>
              );
            })}
          </div>
        </div>

        <motion.div
          initial={disableMotion ? false : { opacity: 0.9 }}
          animate={{ opacity: 1 }}
          transition={{ duration: disableMotion ? 0 : 0.25, delay: 0.16, ease: 'easeOut' }}
          className="mt-5 w-full"
        >
          <motion.button
            type="button"
            whileTap={disableMotion ? undefined : { scale: 0.985 }}
            transition={{ duration: 0.12 }}
            onClick={finish}
            style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
            className="inline-flex h-[54px] w-full items-center justify-center rounded-[16px] px-6 text-[16px] font-semibold text-white shadow-[0_10px_24px_rgba(30,58,138,0.22)] transition-opacity hover:opacity-95 cursor-pointer"
          >
            Get Started
          </motion.button>
        </motion.div>
      </section>
    </main>
  );
}
