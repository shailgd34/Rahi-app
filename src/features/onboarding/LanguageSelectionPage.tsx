import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { loadLanguageFonts } from '@/locales/fontLoader';
import { LocationPermissionSheet } from './LocationPermissionSheet';
import { RoleSelectionSheet } from './RoleSelectionSheet';
import { cn } from '@/utils/cn';
import type { SupportedLanguage } from '@/types/domain';

interface LanguageGridOption {
  code: string;
  glyph: string;
  nativeName: string;
  englishName: string;
  fontVar: string;
  supported: boolean;
}

const LANGUAGE_GRID_OPTIONS: ReadonlyArray<LanguageGridOption> = [
  { code: 'en', glyph: 'Aa', nativeName: 'English', englishName: 'English', fontVar: 'var(--rahi-font-latin)', supported: true },
  { code: 'hi', glyph: 'अ', nativeName: 'हिन्दी', englishName: 'Hindi', fontVar: 'var(--rahi-font-devanagari)', supported: true },
  { code: 'mr', glyph: 'म', nativeName: 'मराठी', englishName: 'Marathi', fontVar: 'var(--rahi-font-devanagari)', supported: false },
  { code: 'ta', glyph: 'அ', nativeName: 'தமிழ்', englishName: 'Tamil', fontVar: 'var(--rahi-font-tamil)', supported: false },
  { code: 'te', glyph: 'అ', nativeName: 'తెలుగు', englishName: 'Telugu', fontVar: 'var(--rahi-font-telugu)', supported: false },
  { code: 'bn', glyph: 'অ', nativeName: 'বাংলা', englishName: 'Bengali', fontVar: 'var(--rahi-font-bengali)', supported: false },
];

export function LanguageSelectionPage({
  defaultLocationPopupOpen = false,
}: {
  defaultLocationPopupOpen?: boolean;
} = {}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { language, setLanguage, accessibility } = usePreferencesStore();
  const setLanguageSelected = useAuthStore((s) => s.setLanguageSelected);
  const systemReducedMotion = useReducedMotion();

  const [locationSheetOpen, setLocationSheetOpen] = useState(defaultLocationPopupOpen);
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);

  useEffect(() => {
    void loadLanguageFonts('hi');
    void loadLanguageFonts('ta');
    void loadLanguageFonts('te');
    void loadLanguageFonts('bn');
  }, []);

  const disableMotion = Boolean(
    accessibility.reducedMotion || systemReducedMotion || isFigmaExportActive(),
  );

  const handleContinue = () => {
    setLanguageSelected(true);
    navigate('/role');
  };

  const isHindi = language === 'hi';
  const primaryHeading = isHindi ? 'अपनी भाषा चुनें' : 'Choose your language';
  const secondaryHeading = isHindi ? 'Choose your language' : 'अपनी भाषा चुनें';

  return (
    <main
      id="main-content"
      className="flex min-h-full w-full flex-1 flex-col justify-between bg-white dark:bg-[var(--rahi-canvas)]"
    >
      {/* Compact Header & Two-Column Native-Script Grid (Fits comfortably inside 393 x 852) */}
      <div className="flex flex-1 flex-col px-4 pt-6 pb-4">
        <header className="flex flex-col items-start">
          <div
            aria-hidden="true"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-[#BFDBFE]/80 bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300"
          >
            <Languages size={22} strokeWidth={1.9} />
          </div>

          <h1
            style={{ fontFamily: 'var(--rahi-font-heading)' }}
            className="mt-4 text-[24px] leading-[32px] font-bold tracking-[-0.015em] text-[#0F172A] dark:text-[var(--rahi-fg)]"
          >
            {primaryHeading}
          </h1>
          <p className="mt-1 text-[15px] leading-[22px] font-medium text-[#475569] dark:text-[var(--rahi-fg-muted)]">
            {secondaryHeading}
          </p>
        </header>

        {/* Responsive 2-Column Grid of Uniform Language Cards */}
        <ul
          role="radiogroup"
          aria-label={primaryHeading}
          className="mt-6 grid grid-cols-2 gap-3"
        >
          {LANGUAGE_GRID_OPTIONS.map((item, idx) => {
            const isSelected = item.code === language;
            const isSupported = item.supported;

            return (
              <motion.li
                key={item.code}
                initial={disableMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  disableMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.24,
                        delay: idx * 0.045,
                        ease: [0.22, 1, 0.36, 1],
                      }
                }
              >
                <motion.button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={!isSupported}
                  whileTap={isSupported && !disableMotion ? { scale: 0.985 } : undefined}
                  onClick={() => {
                    if (isSupported) {
                      setLanguage(item.code as SupportedLanguage);
                    }
                  }}
                  className={cn(
                    'flex min-h-[112px] w-full flex-col justify-between rounded-[16px] border p-3.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]',
                    isSupported
                      ? isSelected
                        ? 'cursor-pointer border-[#1E3A8A] bg-[#EFF6FF] dark:border-blue-400 dark:bg-blue-950/35'
                        : 'cursor-pointer border-[#E2E8F0] bg-white hover:border-[#CBD5E1] dark:border-slate-700 dark:bg-[var(--rahi-surface-elevated)] dark:hover:border-slate-600'
                      : 'cursor-not-allowed border-[#E2E8F0]/80 bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900/50',
                  )}
                >
                  {/* Top Row: Large Native Script Glyph & Selection/Status Indicator */}
                  <div className="flex w-full items-start justify-between gap-2">
                    <span
                      aria-hidden="true"
                      style={{ fontFamily: item.fontVar }}
                      className={cn(
                        'text-[28px] leading-none font-bold select-none',
                        isSupported
                          ? isSelected
                            ? 'text-[#1E3A8A] dark:text-blue-300'
                            : 'text-[#0F172A] dark:text-slate-100'
                          : 'text-[#64748B] dark:text-slate-400',
                      )}
                    >
                      {item.glyph}
                    </span>

                    {isSupported ? (
                      <span
                        aria-hidden="true"
                        style={
                          isSelected
                            ? { backgroundImage: 'var(--raahi-primary-gradient)' }
                            : undefined
                        }
                        className={cn(
                          'inline-flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full border transition-all duration-150',
                          isSelected
                            ? 'border-transparent text-white'
                            : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                        )}
                      >
                        <motion.span
                          initial={false}
                          animate={{
                            scale: isSelected ? 1 : 0.4,
                            opacity: isSelected ? 1 : 0,
                          }}
                          transition={{ duration: disableMotion ? 0 : 0.16 }}
                          className="flex items-center justify-center"
                        >
                          <Check size={12} strokeWidth={3} />
                        </motion.span>
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-semibold tracking-wide text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
                        Coming Soon
                      </span>
                    )}
                  </div>

                  {/* Bottom Row: Native Script Name + Clear Accessible Sublabel */}
                  <div className="pt-2">
                    <p
                      style={{ fontFamily: item.fontVar }}
                      className={cn(
                        'text-[16px] leading-[22px] font-semibold',
                        isSupported
                          ? isSelected
                            ? 'text-[#1E3A8A] dark:text-blue-200'
                            : 'text-[#0F172A] dark:text-slate-100'
                          : 'text-[#475569] dark:text-slate-300',
                      )}
                    >
                      {item.nativeName}
                    </p>
                    {item.nativeName !== item.englishName && (
                      <p className="mt-0.5 text-[13px] leading-[18px] font-normal text-[#64748B] dark:text-slate-400">
                        {item.englishName}
                      </p>
                    )}
                  </div>
                </motion.button>
              </motion.li>
            );
          })}
        </ul>
      </div>

      {/* Sticky Bottom Continue CTA with Safe-Area Spacing */}
      <footer className="sticky bottom-0 z-20 w-full border-t border-[#E2E8F0]/80 bg-white/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-xs dark:border-slate-800 dark:bg-[var(--rahi-canvas)]/95">
        <motion.button
          type="button"
          whileTap={disableMotion ? undefined : { scale: 0.985 }}
          transition={{ duration: 0.12 }}
          onClick={handleContinue}
          style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
          className="inline-flex h-[52px] w-full items-center justify-center rounded-[14px] px-6 text-[16px] font-semibold text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] cursor-pointer"
        >
          {t('common.continue')}
        </motion.button>
      </footer>

      <LocationPermissionSheet
        open={locationSheetOpen}
        onOpenChange={setLocationSheetOpen}
        onLocationConfirmed={() => setRoleSheetOpen(true)}
      />

      <RoleSelectionSheet open={roleSheetOpen} onOpenChange={setRoleSheetOpen} />
    </main>
  );
}
