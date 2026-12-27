import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import type { ServiceCategory } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { BannerVectorIllustrations } from '@/features/discovery/BannerVectorIllustrations';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { cn } from '@/utils/cn';
import { WizardShell } from './WizardShell';

const CATEGORY_CARDS: Array<{
  id: ServiceCategory;
  title: string;
  subtitle: string;
  cardBgClass: string;
  selectedBorderClass: string;
  gradientCss: string;
}> = [
  {
    id: 'food',
    title: 'Food',
    subtitle: 'Offer homemade or prepared meals.',
    cardBgClass: 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/25',
    selectedBorderClass: 'border-[#2563EB] dark:border-[#60A5FA]',
    gradientCss: 'var(--raahi-primary-gradient)',
  },
  {
    id: 'ride',
    title: 'Ride',
    subtitle: 'Share rides and available seats.',
    cardBgClass: 'bg-[#F5F3FF] dark:bg-[#4C1D95]/30',
    selectedBorderClass: 'border-[#7C3AED] dark:border-[#A78BFA]',
    gradientCss: 'var(--raahi-ride-gradient)',
  },
  {
    id: 'stay',
    title: 'Stay',
    subtitle: 'Offer rooms or accommodation.',
    cardBgClass: 'bg-[#FFF1F2] dark:bg-[#BE185D]/25',
    selectedBorderClass: 'border-[#E11D48] dark:border-[#FB7185]',
    gradientCss: 'var(--raahi-stay-gradient)',
  },
];

export function AddServiceCategoryPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<ServiceCategory>('food');
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const activeTheme = SERVICE_THEMES[selected];

  return (
    <WizardShell
      title="Add Service"
      questionHeading="What service are you offering?"
      backTo="/provider"
      stepNumber={1}
      totalSteps={4}
      onSaveAndExit={() => navigate('/provider')}
      accentHex={activeTheme.primaryHex}
      onNextStep={() => navigate(`/provider/services/new/${selected}`)}
      nextLabel="Continue"
      cleanWhiteSurface
    >
      <div role="radiogroup" aria-label="Service category" className="space-y-3">
        {CATEGORY_CARDS.map((card) => {
          const isSelected = selected === card.id;
          return (
            <motion.button
              key={card.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${card.title} — ${card.subtitle}`}
              whileTap={reducedMotion ? undefined : { scale: 0.99 }}
              transition={{ duration: 0.14 }}
              onClick={() => setSelected(card.id)}
              className={cn(
                'relative flex h-[120px] w-full items-center justify-between overflow-hidden rounded-[18px] border-[1.5px] pl-4 pr-3 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rahi-focus-ring)]',
                card.cardBgClass,
                isSelected ? card.selectedBorderClass : 'border-transparent',
              )}
            >
              <div className="min-w-0 flex-1 pr-2">
                <p className="text-[20px] leading-[26px] font-semibold tracking-[-0.015em] text-[var(--rahi-fg)]">
                  {card.title}
                </p>
                <p className="mt-1 text-[14px] leading-[20px] text-[var(--rahi-fg-muted)]">
                  {card.subtitle}
                </p>
              </div>

              <div className="h-[92px] w-[108px] shrink-0 pt-2">
                <BannerVectorIllustrations
                  category={card.id}
                  tone="onCard"
                  reducedMotion={reducedMotion}
                />
              </div>

              <span
                aria-hidden="true"
                style={isSelected ? { backgroundImage: card.gradientCss } : undefined}
                className={cn(
                  'absolute right-3 top-3 flex h-5.5 w-5.5 items-center justify-center rounded-full border-[1.5px] transition-all duration-150',
                  isSelected
                    ? 'border-transparent text-white'
                    : 'border-[#CBD5E1] bg-white/85 dark:border-slate-600 dark:bg-slate-800/80',
                )}
              >
                {isSelected && <Check size={12.5} strokeWidth={2.75} />}
              </span>
            </motion.button>
          );
        })}
      </div>
    </WizardShell>
  );
}
