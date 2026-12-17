import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAnimate } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';

interface SplashPageProps {
  /** When true (e.g. on Screen Board), renders the final aligned brand composition statically */
  staticFrame?: boolean;
}

const WORDMARK_CHARS = [
  { key: 'R', clip: 'inset(0 71% 0 0%)' },
  { key: 'a', clip: 'inset(0 41.5% 0 29%)' },
  { key: 'h', clip: 'inset(0 12% 0 58.5%)' },
  { key: 'i', clip: 'inset(0 0% 0 88%)' },
] as const;

let hasAnimatedLaunchSplash = false;

export function SplashPage({ staticFrame = false }: SplashPageProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();
  const { isAuthenticated, currentUser, onboardingCompleted, languageSelected, intendedRole } = useAuthStore();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const isReplay = searchParams.get('replay') === '1';

  const [scope, animate] = useAnimate();
  const hasStartedRef = useRef(false);

  useEffect(() => {
    if (staticFrame) return;

    let cancelled = false;
    let activeControls: { stop: () => void; finished: Promise<unknown> } | null = null;

    const resolveDestination = () => {
      if (isReplay) return '/onboarding';
      if (isAuthenticated && currentUser) {
        if (!currentUser.profileCompleted) return '/setup';
        return currentUser.activeRole === 'provider' ? '/provider' : '/app';
      }
      if (onboardingCompleted) {
        if (!intendedRole) return '/role-choice';
        return languageSelected ? '/auth' : '/language';
      }
      return '/onboarding';
    };

    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const alreadyPlayedThisLaunch = hasAnimatedLaunchSplash && !isReplay;

    const runSplash = async () => {
      if (prefersReduced || alreadyPlayedThisLaunch) {
        activeControls = animate([
          ['[data-splash="favicon"]', { scale: 0.9, y: -50, opacity: 1 }, { duration: 0.25 }],
          ['[data-splash="char-0"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="char-1"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="char-2"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="char-3"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="tagline"]', { opacity: 1, y: 0 }, { duration: 0.25, at: 0 }],
          ['[data-splash="stage"]', { opacity: 1 }, { duration: 0.35, at: 0.25 }],
        ]);
      } else {
        hasStartedRef.current = true;
        activeControls = animate([
          // Stage 01 (0ms -> 750ms): Favicon grows cleanly from centre (scale 0 -> 1)
          [
            '[data-splash="favicon"]',
            { scale: [0, 1], y: 0, opacity: 1 },
            { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
          ],
          // Stage 02 (750ms -> 1450ms): Continuous scale down & upward shift
          [
            '[data-splash="favicon"]',
            { scale: 0.9, y: -50 },
            { duration: 0.7, ease: 'easeInOut', at: 0.75 },
          ],
          // Stage 03 (1250ms start, 100ms stagger, 450ms each): R -> a -> h -> i masked upward reveal
          [
            '[data-splash="char-0"]',
            { opacity: [0, 1], y: [14, 0] },
            { duration: 0.45, ease: [0.22, 1, 0.36, 1], at: 1.25 },
          ],
          [
            '[data-splash="char-1"]',
            { opacity: [0, 1], y: [14, 0] },
            { duration: 0.45, ease: [0.22, 1, 0.36, 1], at: 1.35 },
          ],
          [
            '[data-splash="char-2"]',
            { opacity: [0, 1], y: [14, 0] },
            { duration: 0.45, ease: [0.22, 1, 0.36, 1], at: 1.45 },
          ],
          [
            '[data-splash="char-3"]',
            { opacity: [0, 1], y: [14, 0] },
            { duration: 0.45, ease: [0.22, 1, 0.36, 1], at: 1.55 },
          ],
          // Stage 04 (2050ms -> 2600ms): "A Helping Hand" tagline gentle upward fade
          [
            '[data-splash="tagline"]',
            { opacity: [0, 1], y: [22, 0] },
            { duration: 0.55, ease: [0.22, 1, 0.36, 1], at: 2.05 },
          ],
          // Stage 05 (2600ms -> 5100ms): Hold brand composition & run white bottom loading circle for 2.5s
          [
            '[data-splash="loader"]',
            { opacity: [0, 1] },
            { duration: 0.3, ease: 'easeOut', at: 2.6 },
          ],
          [
            '[data-splash="spinner"]',
            { rotate: [0, 900] },
            { duration: 2.5, ease: 'linear', at: 2.6 },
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
    intendedRole,
    reducedMotion,
  ]);

  return (
    <main
      ref={scope}
      id={staticFrame ? undefined : 'main-content'}
      aria-label={t('splash.loadingLabel')}
      className="relative flex min-h-full w-full items-center justify-center bg-[#1E3A8A] px-5 select-none"
    >
      {/* Fixed composition container preventing layout shift across all 5 stages */}
      <div
        data-splash="stage"
        className="relative flex h-[260px] w-[260px] flex-col items-center justify-center"
      >
        {/* Original white favicon centered at t=0, settles at scale 0.9 / y -50px */}
        <img
          data-splash="favicon"
          src="/logo/rahi-icon-white.png"
          alt="Rahi"
          style={{
            transformOrigin: 'center',
            transform: staticFrame ? 'translateY(-50px) scale(0.9)' : 'translateY(0px) scale(0)',
            opacity: 1,
          }}
          className="h-[126px] w-auto object-contain"
        />

        {/* Fixed anchor underneath settled favicon for original wordmark & tagline */}
        <div className="absolute inset-x-0 top-[148px] flex flex-col items-center">
          {/* Original Rahi wordmark masked per character (R -> a -> h -> i) */}
          <div
            aria-label="Rahi"
            className="relative h-[62px] w-[164px] overflow-hidden"
          >
            {WORDMARK_CHARS.map((ch, idx) => (
              <img
                key={ch.key}
                data-splash={`char-${idx}`}
                src="/logo/rahi-wordmark-white.png"
                alt={idx === 0 ? 'Rahi' : ''}
                aria-hidden={idx > 0}
                style={{
                  clipPath: ch.clip,
                  opacity: staticFrame ? 1 : 0,
                  transform: staticFrame ? 'translateY(0px)' : 'translateY(14px)',
                }}
                className="absolute inset-0 h-full w-full object-contain"
              />
            ))}
          </div>

          {/* Tagline in Plus Jakarta Sans with overflow-hidden upward mask */}
          <div className="mt-2.5 overflow-hidden">
            <p
              data-splash="tagline"
              style={{
                opacity: staticFrame ? 1 : 0,
                transform: staticFrame ? 'translateY(0px)' : 'translateY(22px)',
              }}
              className="text-[16px] leading-[24px] font-medium tracking-[0.01em] text-white"
            >
              A Helping Hand
            </p>
          </div>
        </div>
      </div>

      {/* Bottom white circular loader appearing after the brand reveal */}
      {!staticFrame && (
        <div
          data-splash="loader"
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="absolute inset-x-0 bottom-14 flex justify-center"
        >
          <svg
            data-splash="spinner"
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            style={{ transformOrigin: 'center' }}
          >
            <circle
              cx="14"
              cy="14"
              r="11"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2.5"
            />
            <path
              d="M14 3a11 11 0 0 1 11 11"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      )}
    </main>
  );
}
