import type { ServiceCategory } from '@/types/domain';

export interface ServiceThemeTokens {
  heroGradient: string;
  vignetteBorder: string;
  vignetteFade: string;
  topFade: string;
  waveHex: string;
  kickerHex: string;
  primaryHex: string;
  lightHex: string;
  pressedHex: string;
  subtleHex: string;
  borderHex: string;
  gradientCss: string;
  gradientHoverCss: string;
  primaryTextClass: string;
  hoverTextClass: string;
  tintPillClass: string;
  ringFocusClass: string;
}

export const SERVICE_THEMES: Record<ServiceCategory, ServiceThemeTokens> = {
  food: {
    heroGradient: 'bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)]',
    vignetteBorder: 'border-white/15',
    vignetteFade: 'via-[#1E3A8A]/55 to-[#1E3A8A]',
    topFade: 'from-[#1E3A8A]/90',
    waveHex: '#BFDBFE',
    kickerHex: '#EFF6FF',
    primaryHex: '#1E3A8A',
    lightHex: '#2563EB',
    pressedHex: '#172554',
    subtleHex: '#EFF6FF',
    borderHex: '#BFDBFE',
    gradientCss: 'var(--raahi-primary-gradient)',
    gradientHoverCss: 'var(--rahi-grad-food-hover)',
    primaryTextClass: 'text-[#1E3A8A] dark:text-[#93C5FD]',
    hoverTextClass: 'group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD]',
    tintPillClass:
      'border-b-2 border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] font-semibold dark:border-[#60A5FA] dark:bg-[#1E3A8A]/30 dark:text-[#DBEAFE]',
    ringFocusClass: 'border-[#2563EB] focus-within:ring-[#2563EB]/20',
  },
  ride: {
    heroGradient: 'bg-[#4C1D95] [background-image:var(--raahi-ride-gradient)]',
    vignetteBorder: 'border-white/15',
    vignetteFade: 'via-[#4C1D95]/55 to-[#4C1D95]',
    topFade: 'from-[#4C1D95]/90',
    waveHex: '#DDD6FE',
    kickerHex: '#F5F3FF',
    primaryHex: '#4C1D95',
    lightHex: '#7C3AED',
    pressedHex: '#3B0764',
    subtleHex: '#F5F3FF',
    borderHex: '#DDD6FE',
    gradientCss: 'var(--raahi-ride-gradient)',
    gradientHoverCss: 'var(--rahi-grad-ride-hover)',
    primaryTextClass: 'text-[#4C1D95] dark:text-[#C4B5FD]',
    hoverTextClass: 'group-hover:text-[#4C1D95] dark:group-hover:text-[#C4B5FD]',
    tintPillClass:
      'border-b-2 border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95] font-semibold dark:border-[#A78BFA] dark:bg-[#4C1D95]/30 dark:text-[#EDE9FE]',
    ringFocusClass: 'border-[#7C3AED] focus-within:ring-[#7C3AED]/20',
  },
  stay: {
    heroGradient: 'bg-[#BE185D] [background-image:var(--raahi-stay-gradient)]',
    vignetteBorder: 'border-white/15',
    vignetteFade: 'via-[#BE185D]/55 to-[#BE185D]',
    topFade: 'from-[#BE185D]/90',
    waveHex: '#FECDD3',
    kickerHex: '#FFF1F2',
    primaryHex: '#BE185D',
    lightHex: '#E11D48',
    pressedHex: '#9D174D',
    subtleHex: '#FFF1F2',
    borderHex: '#FECDD3',
    gradientCss: 'var(--raahi-stay-gradient)',
    gradientHoverCss: 'var(--rahi-grad-stay-hover)',
    primaryTextClass: 'text-[#BE185D] dark:text-[#FDA4AF]',
    hoverTextClass: 'group-hover:text-[#BE185D] dark:group-hover:text-[#FDA4AF]',
    tintPillClass:
      'border-b-2 border-[#BE185D] bg-[#FFF1F2] text-[#BE185D] font-semibold dark:border-[#FB7185] dark:bg-[#BE185D]/30 dark:text-[#FFE4E6]',
    ringFocusClass: 'border-[#E11D48] focus-within:ring-[#E11D48]/20',
  },
};
