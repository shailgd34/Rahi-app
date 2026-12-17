import type { ServiceCategory } from '@/types/domain';

export interface ServiceThemeTokens {
  heroGradient: string;
  vignetteBorder: string;
  vignetteFade: string;
  topFade: string;
  waveHex: string;
  kickerHex: string;
  primaryHex: string;
  primaryTextClass: string;
  hoverTextClass: string;
  tintPillClass: string;
  ringFocusClass: string;
}

export const SERVICE_THEMES: Record<ServiceCategory, ServiceThemeTokens> = {
  food: {
    heroGradient: 'bg-[#1E3A8A]',
    vignetteBorder: 'border-white/15',
    vignetteFade: 'via-[#1E3A8A]/55 to-[#1E3A8A]',
    topFade: 'from-[#1E3A8A]/90',
    waveHex: '#06B6D4',
    kickerHex: '#E5E7EB',
    primaryHex: '#1E3A8A',
    primaryTextClass: 'text-[#1E3A8A]',
    hoverTextClass: 'group-hover:text-[#1E3A8A]',
    tintPillClass: 'border-b-2 border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] font-semibold',
    ringFocusClass: 'border-[#1E3A8A] focus-within:ring-[#1E3A8A]/20',
  },
  ride: {
    heroGradient: 'bg-[#7209B7]',
    vignetteBorder: 'border-white/15',
    vignetteFade: 'via-[#7209B7]/55 to-[#7209B7]',
    topFade: 'from-[#7209B7]/90',
    waveHex: '#E0AAFF',
    kickerHex: '#F3E8FF',
    primaryHex: '#7209B7',
    primaryTextClass: 'text-[#7209B7]',
    hoverTextClass: 'group-hover:text-[#7209B7]',
    tintPillClass: 'border-b-2 border-[#7209B7] bg-[#F5F3FF] text-[#7209B7] font-semibold',
    ringFocusClass: 'border-[#7209B7] focus-within:ring-[#7209B7]/20',
  },
  stay: {
    heroGradient: 'bg-[#DB2777]',
    vignetteBorder: 'border-white/15',
    vignetteFade: 'via-[#DB2777]/55 to-[#DB2777]',
    topFade: 'from-[#DB2777]/90',
    waveHex: '#FBCFE8',
    kickerHex: '#FCE7F3',
    primaryHex: '#DB2777',
    primaryTextClass: 'text-[#DB2777]',
    hoverTextClass: 'group-hover:text-[#DB2777]',
    tintPillClass: 'border-b-2 border-[#DB2777] bg-[#FDF2F8] text-[#BE185D] font-semibold',
    ringFocusClass: 'border-[#DB2777] focus-within:ring-[#DB2777]/20',
  },
};
