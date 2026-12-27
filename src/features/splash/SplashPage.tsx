import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useAnimate } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/useAuthStore';
import { isProfileComplete } from '@/features/auth/profileCompleteness';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import {
  RAHI_MARK_LEG_PATH,
  RAHI_MARK_STEM_PATH,
  RAHI_MARK_TOP_PATH,
  RAHI_MARK_VIEWBOX,
} from '@/components/shared/BrandLogo';

interface SplashPageProps {
  /** When true (e.g. on Screen Board / Figma Export), renders the final aligned brand composition statically */
  staticFrame?: boolean;
}

const WORDMARK_LETTERS = ['R', 'a', 'a', 'h', 'i'] as const;
const TAGLINE_WORDS = ['Share.', 'Connect.', 'Care.'] as const;
const BOUNCY_BALLS = [0, 1, 2] as const;

let hasAnimatedLaunchSplash = false;

export function SplashPage({ staticFrame = false }: SplashPageProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const {
    isAuthenticated,
    currentUser,
    onboardingCompleted,
    languageSelected,
    selectedCategories,
    intendedRole,
  } = useAuthStore();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const isReplay = searchParams.get('replay') === '1';

  const [scope, animate] = useAnimate();

  const prefersReduced =
    reducedMotion ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (staticFrame) return;

    let cancelled = false;
    let activeControls: { stop: () => void; finished: Promise<unknown> } | null = null;

    const resolveDestination = () => {
      if (isReplay) return '/onboarding';
      if (isAuthenticated && currentUser) {
        if (!isProfileComplete(currentUser)) return '/complete-profile';
        return currentUser.activeRole === 'provider' ? '/provider' : '/app';
      }
      if (onboardingCompleted) {
        if (!languageSelected) return '/language';
        if (selectedCategories.length === 0) return '/role';
        return intendedRole === 'provider' ? '/provider' : '/app';
      }
      return '/onboarding';
    };

    const alreadyPlayedThisLaunch = hasAnimatedLaunchSplash && !isReplay;

    const runSplash = async () => {
      if (prefersReduced || alreadyPlayedThisLaunch) {
        activeControls = animate([
          ['[data-splash="favicon"]', { scale: 0.9, y: -48, opacity: 1 }, { duration: 0.25 }],
          ['[data-splash="part-top"]', { opacity: 1, x: 0, y: 0, scale: 1 }, { duration: 0.2, at: 0 }],
          ['[data-splash="part-stem"]', { opacity: 1, x: 0, y: 0, scale: 1 }, { duration: 0.2, at: 0 }],
          ['[data-splash="part-leg"]', { opacity: 1, x: 0, y: 0, scale: 1 }, { duration: 0.2, at: 0 }],
          ['[data-splash="char-0"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="char-1"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="char-2"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="char-3"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="char-4"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="word-0"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="word-1"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="word-2"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="loader"]', { opacity: 1 }, { duration: 0.25, at: 0.15 }],
          ['[data-splash="stage"]', { opacity: 1 }, { duration: 0.45, at: 0.25 }],
        ]);
      } else {
        activeControls = animate([
          // Stage 01 (0ms -> 840ms): 3 geometric strokes assemble crisply into the Raahi lettermark
          [
            '[data-splash="favicon"]',
            { opacity: [0.95, 1], scale: [0.92, 1], y: [0, 0] },
            { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
          ],
          [
            '[data-splash="part-top"]',
            { opacity: [0, 1], x: [-24, 0], y: [-8, 0], scale: [0.88, 1] },
            { duration: 0.56, ease: [0.22, 1, 0.36, 1], at: 0 },
          ],
          [
            '[data-splash="part-stem"]',
            { opacity: [0, 1], y: [22, 0], scale: [0.9, 1] },
            { duration: 0.56, ease: [0.22, 1, 0.36, 1], at: 0.14 },
          ],
          [
            '[data-splash="part-leg"]',
            { opacity: [0, 1], x: [-14, 0], y: [-14, 0], scale: [0.82, 1] },
            { duration: 0.52, ease: [0.22, 1, 0.36, 1], at: 0.28 },
          ],
          // Stage 02 (840ms -> 1460ms): Unified mark pulses smoothly and lifts for wordmark
          [
            '[data-splash="favicon"]',
            { scale: [1, 1.04, 0.9], y: [0, -6, -48] },
            { duration: 0.62, ease: [0.22, 1, 0.36, 1], at: 0.84 },
          ],
          // Stage 03 (1260ms start, 75ms stagger): R -> a -> a -> h -> i rise cleanly into position
          [
            '[data-splash="char-0"]',
            { opacity: [0, 1], y: [18, 0] },
            { duration: 0.38, ease: [0.22, 1, 0.36, 1], at: 1.26 },
          ],
          [
            '[data-splash="char-1"]',
            { opacity: [0, 1], y: [18, 0] },
            { duration: 0.38, ease: [0.22, 1, 0.36, 1], at: 1.335 },
          ],
          [
            '[data-splash="char-2"]',
            { opacity: [0, 1], y: [18, 0] },
            { duration: 0.38, ease: [0.22, 1, 0.36, 1], at: 1.41 },
          ],
          [
            '[data-splash="char-3"]',
            { opacity: [0, 1], y: [18, 0] },
            { duration: 0.38, ease: [0.22, 1, 0.36, 1], at: 1.485 },
          ],
          [
            '[data-splash="char-4"]',
            { opacity: [0, 1], y: [18, 0] },
            { duration: 0.38, ease: [0.22, 1, 0.36, 1], at: 1.56 },
          ],
          // Stage 04 (1880ms -> 2700ms): Sequential word-by-word tagline animation (200ms stagger)
          [
            '[data-splash="word-0"]',
            { opacity: [0, 1], y: [14, 0] },
            { duration: 0.42, ease: [0.22, 1, 0.36, 1], at: 1.88 },
          ],
          [
            '[data-splash="word-1"]',
            { opacity: [0, 1], y: [14, 0] },
            { duration: 0.42, ease: [0.22, 1, 0.36, 1], at: 2.08 },
          ],
          [
            '[data-splash="word-2"]',
            { opacity: [0, 1], y: [14, 0] },
            { duration: 0.42, ease: [0.22, 1, 0.36, 1], at: 2.28 },
          ],
          // Stage 05 (2620ms -> 4750ms): Reveal bouncy balls loader and hold while bouncing
          [
            '[data-splash="loader"]',
            { opacity: [0, 1] },
            { duration: 0.28, ease: 'easeOut', at: 2.62 },
          ],
          [
            '[data-splash="loader"]',
            { opacity: [1, 1] },
            { duration: 1.85, ease: 'linear', at: 2.9 },
          ],
        ]);
      }

      try {
        await activeControls.finished;
        if (!cancelled) {
          hasAnimatedLaunchSplash = true;
          navigate(resolveDestination(), { replace: true });
        }
      } catch {
        // Animation stopped cleanly on unmount
      }
    };

    void runSplash();

    return () => {
      cancelled = true;
      activeControls?.stop();
    };
  }, [
    staticFrame,
    animate,
    navigate,
    isReplay,
    isAuthenticated,
    currentUser,
    onboardingCompleted,
    languageSelected,
    selectedCategories.length,
    intendedRole,
    prefersReduced,
  ]);

  return (
    <main
      ref={scope}
      id={staticFrame ? undefined : 'main-content'}
      aria-label={t('splash.loadingLabel')}
      style={{
        background: 'linear-gradient(160deg, #2563EB 0%, #1E3A8A 100%)',
      }}
      className="relative flex flex-1 min-h-full w-full items-center justify-center px-5 select-none overflow-hidden"
    >
      {/* Fixed composition container preventing layout shift across all stages */}
      <div
        data-splash="stage"
        className="relative flex h-[270px] w-[280px] flex-col items-center justify-center"
      >

        {/* 3-Path Geometric Raahi Lettermark */}
        <div
          data-splash="favicon"
          style={{
            transformOrigin: 'center',
            transform: staticFrame ? 'translateY(-48px) scale(0.9)' : 'translateY(0px) scale(0.92)',
            opacity: 1,
          }}
          className="relative flex items-center justify-center"
        >
          <svg
            viewBox={RAHI_MARK_VIEWBOX}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Raahi"
            className="h-[116px] w-auto overflow-visible"
          >
            <path
              data-splash="part-top"
              d={RAHI_MARK_TOP_PATH}
              fill="#FFFFFF"
              style={{ transformOrigin: 'center', opacity: staticFrame ? 1 : 0 }}
            />
            <path
              data-splash="part-stem"
              d={RAHI_MARK_STEM_PATH}
              fill="#FFFFFF"
              style={{ transformOrigin: 'center', opacity: staticFrame ? 1 : 0 }}
            />
            <path
              data-splash="part-leg"
              d={RAHI_MARK_LEG_PATH}
              fill="#FFFFFF"
              style={{ transformOrigin: 'center', opacity: staticFrame ? 1 : 0 }}
            />
          </svg>
        </div>

        {/* Fixed anchor underneath settled mark for wordmark & tagline */}
        <div className="absolute inset-x-0 top-[148px] flex flex-col items-center text-center">
          <div
            aria-label="Raahi"
            className="flex items-baseline justify-center overflow-hidden"
            style={{ fontFamily: 'var(--rahi-font-heading)' }}
          >
            {WORDMARK_LETTERS.map((ch, idx) => (
              <span
                key={`${ch}-${idx}`}
                data-splash={`char-${idx}`}
                style={{
                  opacity: staticFrame ? 1 : 0,
                  transform: staticFrame ? 'translateY(0px)' : 'translateY(18px)',
                }}
                className="inline-block text-[46px] leading-[52px] font-extrabold tracking-[-0.03em] text-white"
              >
                {ch}
              </span>
            ))}
          </div>

          <div className="mt-1.5 overflow-hidden">
            <p
              data-splash="tagline"
              aria-label="Share. Connect. Care."
              className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[16px] leading-[24px] font-medium tracking-[0.015em] text-white"
            >
              {TAGLINE_WORDS.map((word, idx) => (
                <span
                  key={word}
                  data-splash={`word-${idx}`}
                  style={{
                    opacity: staticFrame ? 1 : 0,
                    transform: staticFrame ? 'translateY(0px)' : 'translateY(14px)',
                  }}
                  className="inline-block"
                >
                  {word}
                </span>
              ))}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Minimal White Sequential Wave Dots */}
      {!staticFrame && (
        <div
          data-splash="loader"
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="absolute inset-x-0 bottom-14 flex items-center justify-center gap-2"
        >
          {BOUNCY_BALLS.map((idx) => (
            <motion.span
              key={idx}
              className="h-2 w-2 rounded-full bg-white"
              animate={
                prefersReduced
                  ? undefined
                  : {
                      y: [0, -6, 0],
                      opacity: [0.45, 1, 0.45],
                    }
              }
              transition={
                prefersReduced
                  ? undefined
                  : {
                      duration: 0.9,
                      repeat: Infinity,
                      repeatDelay: 0.15,
                      delay: idx * 0.16,
                      ease: 'easeInOut',
                    }
              }
            />
          ))}
        </div>
      )}
    </main>
  );
}
