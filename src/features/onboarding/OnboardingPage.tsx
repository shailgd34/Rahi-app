import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, CaretRight, Car, ForkKnife, House } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { cn } from '@/utils/cn';

interface OnboardingPageProps {
  initialSlide?: number;
  staticFrame?: boolean;
}

export function OnboardingPage({ initialSlide = 0, staticFrame = false }: OnboardingPageProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const completeOnboarding = useAuthStore((s) => s.completeOnboarding);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const [index, setIndex] = useState(initialSlide);

  const slides = [
    {
      id: 'food',
      kicker: 'Food nearby',
      title: t('onboarding.slide1Title'),
      description: t('onboarding.slide1Desc'),
      image: '/assets/2148734740.jpg',
      alt: 'Fresh Indian home-style thali meal with curries, dal, roti, and raita',
      icon: ForkKnife,
      accentBg: 'bg-[var(--rahi-cat-food-bg)] text-[var(--rahi-cat-food-fg)]',
    },
    {
      id: 'ride',
      kicker: 'Rides nearby',
      title: t('onboarding.slide2Title'),
      description: t('onboarding.slide2Desc'),
      image: '/assets/onboarding/onboarding-ride.jpg',
      alt: 'Indian commuters sharing a car ride along a sunlit city road',
      icon: Car,
      accentBg: 'bg-[var(--rahi-cat-ride-bg)] text-[var(--rahi-cat-ride-fg)]',
    },
    {
      id: 'stay',
      kicker: 'Stays nearby',
      title: t('onboarding.slide3Title'),
      description: t('onboarding.slide3Desc'),
      image: '/assets/10836.jpg',
      alt: 'Sunlit furnished Indian apartment room near a window',
      icon: House,
      accentBg: 'bg-[var(--rahi-cat-stay-bg)] text-[var(--rahi-cat-stay-fg)]',
    },
  ];

  const current = slides[index]!;
  const SlideIcon = current.icon;
  const isLast = index === slides.length - 1;
  const noAnim = staticFrame || reducedMotion;

  const finish = () => {
    if (staticFrame) return;
    completeOnboarding();
    navigate('/role-choice');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (staticFrame) return;
    if (e.key === 'ArrowRight') {
      if (isLast) finish();
      else setIndex((i) => i + 1);
    }
    if (e.key === 'ArrowLeft' && index > 0) setIndex((i) => i - 1);
  };

  return (
    <main
      id={staticFrame ? undefined : 'main-content'}
      tabIndex={staticFrame ? undefined : -1}
      onKeyDown={handleKeyDown}
      className="relative flex min-h-full flex-col bg-[var(--rahi-canvas)] focus:outline-none"
    >
      {/* Full-Bleed Top Lifestyle Photograph (absolute fill prevents flex height gaps) */}
      <div className="relative flex-1 min-h-[480px] w-full overflow-hidden bg-slate-900">
        <AnimatePresence mode="wait">
          <motion.img
            key={current.id}
            src={current.image}
            alt={current.alt}
            initial={noAnim ? false : { opacity: 0.4, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={noAnim ? undefined : { opacity: 0.4 }}
            transition={{ duration: noAnim ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </AnimatePresence>

        {/* Subtle Top Legibility Scrim behind controls */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/55 via-slate-950/20 to-transparent"
        />

        {/* Floating Top Controls positioned cleanly below 59px Dynamic Island */}
        <div className="absolute inset-x-0 top-[58px] z-20 flex items-center justify-between px-4">
          {index > 0 ? (
            <button
              type="button"
              onClick={() => !staticFrame && setIndex((i) => i - 1)}
              aria-label={t('common.previous')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-slate-900 shadow-sm backdrop-blur-xs hover:bg-white cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" weight="bold" />
            </button>
          ) : (
            <span />
          )}

          {!isLast && (
            <button
              type="button"
              onClick={finish}
              className="inline-flex min-h-[36px] items-center rounded-full bg-white/85 px-3.5 py-1 type-caption font-semibold text-slate-900 shadow-sm backdrop-blur-xs hover:bg-white cursor-pointer"
            >
              {t('common.skip')}
            </button>
          )}
        </div>
      </div>

      {/* Overlapping Rounded Bottom Content Sheet (snug fit around text & actions) */}
      <motion.section
        key={`sheet-${current.id}`}
        aria-live="polite"
        drag={staticFrame ? false : 'x'}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.12}
        onDragEnd={(_, info) => {
          if (info.offset.x < -50) {
            if (isLast) finish();
            else setIndex((i) => i + 1);
          }
          if (info.offset.x > 50 && index > 0) setIndex((i) => i - 1);
        }}
        className="relative z-10 -mt-7 shrink-0 rounded-t-[28px] bg-[var(--rahi-canvas)] px-6 pt-5 pb-7 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] space-y-5"
      >
        <div className="space-y-3 text-center">
          <div className="flex justify-center">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-[var(--rahi-radius-pill)] px-3 py-1 type-caption font-semibold',
                current.accentBg,
              )}
            >
              <SlideIcon className="h-4 w-4" weight="fill" />
              {current.kicker}
            </span>
          </div>

          <h1 className="type-h1 text-[var(--rahi-fg)]">{current.title}</h1>
          <p className="mx-auto max-w-[310px] type-body text-[var(--rahi-fg-muted)]">
            {current.description}
          </p>
        </div>

        {/* Bottom Navigation Row (consistent across all 3 slides) */}
        <footer className="pt-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Onboarding slides">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === index}
                  aria-label={t('onboarding.slideOf', { current: idx + 1, total: slides.length })}
                  onClick={() => !staticFrame && setIndex(idx)}
                  className={cn(
                    'h-2 rounded-full transition-all cursor-pointer',
                    idx === index
                      ? 'w-6 bg-[var(--rahi-action-primary)]'
                      : 'w-2 bg-[var(--rahi-border-strong)]',
                  )}
                />
              ))}
            </div>

            <button
              type="button"
              aria-label={isLast ? t('common.continue') : t('common.next')}
              onClick={() => {
                if (staticFrame) return;
                if (isLast) finish();
                else setIndex((i) => i + 1);
              }}
              className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--rahi-action-primary)] text-white shadow-sm hover:bg-[var(--rahi-action-primary-hover)] transition-colors cursor-pointer"
            >
              <CaretRight className="h-5 w-5" weight="bold" />
            </button>
          </div>
        </footer>
      </motion.section>
    </main>
  );
}
