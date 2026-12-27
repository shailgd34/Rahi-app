import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight } from '@phosphor-icons/react';
import type { ServiceCategory, SupportedLanguage } from '@/types/domain';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { BannerVectorIllustrations } from './BannerVectorIllustrations';

interface CampaignSlide {
  id: string;
  headline: string;
  ctaLabel: string;
  accentHex: string;
  isProviderCta?: boolean;
}

const PROVIDER_SLIDE: Record<SupportedLanguage, CampaignSlide> = {
  en: {
    id: 'provider-campaign',
    headline: 'A helping hand. An earning opportunity.',
    ctaLabel: 'Start earning',
    accentHex: '#FDE68A',
    isProviderCta: true,
  },
  hi: {
    id: 'provider-campaign-hi',
    headline: 'मदद का हाथ। कमाई का अवसर।',
    ctaLabel: 'कमाई शुरू करें',
    accentHex: '#FDE68A',
    isProviderCta: true,
  },
};

const CAMPAIGNS: Record<ServiceCategory, Record<SupportedLanguage, CampaignSlide[]>> = {
  food: {
    en: [
      {
        id: 'food-1',
        headline: 'Ghar ka khana, closer to home.',
        ctaLabel: 'Explore meals',
        accentHex: '#FDE68A',
      },
      {
        id: 'food-2',
        headline: 'Fresh homemade meals near you.',
        ctaLabel: 'Order nearby',
        accentHex: '#A5F3FC',
      },
      {
        id: 'food-3',
        headline: 'Discover local home chefs.',
        ctaLabel: 'See kitchens',
        accentHex: '#FDE68A',
      },
    ],
    hi: [
      {
        id: 'food-hi-1',
        headline: 'घर का खाना, आपके घर के पास।',
        ctaLabel: 'भोजन देखें',
        accentHex: '#FDE68A',
      },
      {
        id: 'food-hi-2',
        headline: 'अपने पास ताज़ा घर का भोजन पाएं।',
        ctaLabel: 'रसोई खोजें',
        accentHex: '#A5F3FC',
      },
    ],
  },
  ride: {
    en: [
      {
        id: 'ride-1',
        headline: 'Your next ride starts here.',
        ctaLabel: 'Browse rides',
        accentHex: '#A5F3FC',
      },
      {
        id: 'ride-2',
        headline: 'Find a ride going your way.',
        ctaLabel: 'See routes',
        accentHex: '#FDE68A',
      },
      {
        id: 'ride-3',
        headline: 'Share your journey with Rahi.',
        ctaLabel: 'Explore seats',
        accentHex: '#A5F3FC',
      },
    ],
    hi: [
      {
        id: 'ride-hi-1',
        headline: 'आपकी अगली राइड यहाँ से शुरू।',
        ctaLabel: 'राइड देखें',
        accentHex: '#A5F3FC',
      },
      {
        id: 'ride-hi-2',
        headline: 'अपने रास्ते जाने वाली राइड खोजें।',
        ctaLabel: 'रूट खोजें',
        accentHex: '#FDE68A',
      },
    ],
  },
  stay: {
    en: [
      {
        id: 'stay-1',
        headline: 'Find your home away from home.',
        ctaLabel: 'Browse stays',
        accentHex: '#FDE68A',
      },
      {
        id: 'stay-2',
        headline: 'Discover comfortable stays nearby.',
        ctaLabel: 'See rooms',
        accentHex: '#A5F3FC',
      },
      {
        id: 'stay-3',
        headline: 'Find a space that feels right.',
        ctaLabel: 'Explore flats',
        accentHex: '#FDE68A',
      },
    ],
    hi: [
      {
        id: 'stay-hi-1',
        headline: 'घर से दूर, घर जैसा आराम।',
        ctaLabel: 'कमरे देखें',
        accentHex: '#FDE68A',
      },
      {
        id: 'stay-hi-2',
        headline: 'पास में आरामदायक कमरे खोजें।',
        ctaLabel: 'फ्लैट खोजें',
        accentHex: '#A5F3FC',
      },
    ],
  },
};

function segmentGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const SegmenterCtor = Intl.Segmenter as unknown as new (
      locale: string,
      options: { granularity: 'grapheme' },
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
    return Array.from(new SegmenterCtor('en', { granularity: 'grapheme' }).segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

function CharacterAnimatedHeadline({
  text,
  slideKey,
  reducedMotion,
}: {
  text: string;
  slideKey: string;
  reducedMotion: boolean;
}) {
  const words = useMemo(() => {
    let charIndex = 0;
    return text.split(' ').map((word) => {
      const chars = segmentGraphemes(word).map((ch) => ({
        ch,
        index: charIndex++,
      }));
      return { word, chars };
    });
  }, [text]);

  if (reducedMotion) {
    return (
      <h2 className="text-[20px] leading-[26px] font-semibold tracking-[-0.015em] text-white">
        {text}
      </h2>
    );
  }

  return (
    <h2
      aria-label={text}
      className="text-[20px] leading-[26px] font-semibold tracking-[-0.015em] text-white"
    >
      <span aria-hidden="true">
        {words.map((w, wIdx) => (
          <span key={`${slideKey}-w-${wIdx}`}>
            <span className="inline-block whitespace-nowrap">
              {w.chars.map((item) => (
                <motion.span
                  key={`${slideKey}-c-${item.index}`}
                  initial={{ opacity: 0, y: 8, filter: 'blur(2px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  transition={{
                    duration: 0.28,
                    delay: Math.min(0.45, item.index * 0.016),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="inline-block"
                >
                  {item.ch}
                </motion.span>
              ))}
            </span>
            {wIdx < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </h2>
  );
}

export function CampaignBannerCarousel({ category }: { category: ServiceCategory }) {
  const navigate = useNavigate();
  const { switchRole } = useAuthStore();
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);

  const slides: CampaignSlide[] = [
    ...CAMPAIGNS[category][language],
    PROVIDER_SLIDE[language],
  ];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [category]);

  useEffect(() => {
    if (reducedMotion || isFigmaExportActive()) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [category, slides.length, reducedMotion]);

  const safeIndex = index % slides.length;
  const activeSlide = slides[safeIndex]!;

  const handleCtaClick = () => {
    if (activeSlide.isProviderCta) {
      switchRole('provider');
      navigate('/provider/verification');
      return;
    }
    navigate(`/app/search?category=${category}`);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={`${category} featured campaigns`}
      className="relative min-h-[128px] w-full select-none"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSlide.id}
          initial={reducedMotion ? false : { opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reducedMotion ? undefined : { opacity: 0, x: -10 }}
          transition={{ duration: reducedMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          drag={reducedMotion ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.14}
          onDragEnd={(_, info) => {
            if (info.offset.x < -36) setIndex((prev) => (prev + 1) % slides.length);
            if (info.offset.x > 36) setIndex((prev) => (prev - 1 + slides.length) % slides.length);
          }}
          className="relative z-10 flex min-h-[128px] w-full items-center justify-between gap-3 px-4 py-4 cursor-grab active:cursor-grabbing"
        >
          <div className="min-w-0 flex-1 max-w-[238px] sm:max-w-[300px]">
            <CharacterAnimatedHeadline
              text={activeSlide.headline}
              slideKey={activeSlide.id}
              reducedMotion={reducedMotion}
            />

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.28, delay: reducedMotion ? 0 : 0.2 }}
              className="mt-2.5 flex items-center"
            >
              <button
                type="button"
                onClick={handleCtaClick}
                style={{ color: activeSlide.accentHex }}
                className="inline-flex min-h-[32px] items-center gap-1.5 text-[14.5px] font-semibold transition-all hover:gap-2 cursor-pointer"
              >
                <span>{activeSlide.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" weight="bold" />
              </button>
            </motion.div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none h-[104px] w-[108px] shrink-0"
          >
            <BannerVectorIllustrations
              category={category}
              reducedMotion={reducedMotion || isFigmaExportActive()}
            />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
