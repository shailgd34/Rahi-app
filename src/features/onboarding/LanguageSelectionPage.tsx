import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Check, MagnifyingGlass, Translate, X } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_OPTIONS } from '@/locales/i18n';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { LocationPermissionSheet } from './LocationPermissionSheet';
import { RoleSelectionSheet } from './RoleSelectionSheet';
import { cn } from '@/utils/cn';
import type { SupportedLanguage } from '@/types/domain';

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

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(defaultLocationPopupOpen);
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);

  const disableMotion = Boolean(
    accessibility.reducedMotion || systemReducedMotion || isFigmaExportActive(),
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGE_OPTIONS;
    return LANGUAGE_OPTIONS.filter(
      (item) =>
        item.englishName.toLowerCase().includes(q) ||
        item.nativeName.toLowerCase().includes(q),
    );
  }, [query]);

  const handleContinue = () => {
    setLanguageSelected(true);
    navigate('/role');
  };

  const searchPlaceholder =
    language === 'hi' ? t('language.searchPlaceholder') : 'Search language';

  return (
    <main
      id="main-content"
      className="flex min-h-full w-full flex-1 flex-col justify-between bg-[var(--rahi-canvas)]"
    >
      {/* Main Scrollable Content Area (Full Width with Exact 16px Side Padding) */}
      <div className="flex flex-1 flex-col px-4 pt-3 pb-6">
        {/* Compact Native Header (No repeated logo; language pill right-aligned) */}
        <header className="flex h-11 items-center justify-end">
          <span className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--rahi-surface-alt)] px-3.5 text-[14px] font-semibold text-[var(--rahi-action-primary)]">
            <Translate className="h-4 w-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{language === 'hi' ? 'हिन्दी' : 'English'}</span>
          </span>
        </header>

        {/* Heading & Description */}
        <section className="mt-4">
          <h1
            style={{ fontFamily: 'var(--rahi-font-heading)' }}
            className="text-[28px] leading-[34px] font-semibold tracking-[-0.02em] text-[var(--rahi-fg)]"
          >
            {t('language.title')}
          </h1>
          <p className="mt-2 text-[15px] leading-[22px] font-normal text-[var(--rahi-fg-muted)]">
            {t('language.subtitle')}
          </p>
        </section>

        {/* Full-Width 52px Search Field with Animated Focus Ring */}
        <motion.div
          animate={
            disableMotion
              ? undefined
              : {
                  scale: searchFocused ? 1.006 : 1,
                }
          }
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'mt-4 flex h-[52px] w-full items-center gap-2.5 rounded-[12px] border bg-[var(--rahi-surface-elevated)] px-3.5 transition-all duration-200',
            searchFocused
              ? 'border-[var(--rahi-action-primary)] ring-2 ring-[var(--rahi-action-primary)]/18 shadow-[0_4px_14px_rgba(30,58,138,0.08)]'
              : 'border-[var(--rahi-input-border)] shadow-[0_1px_3px_rgba(15,23,42,0.04)]',
          )}
        >
          <MagnifyingGlass
            className={cn(
              'h-5 w-5 shrink-0 transition-colors duration-200',
              searchFocused ? 'text-[var(--rahi-action-primary)]' : 'text-[var(--rahi-fg-muted)]',
            )}
            weight="bold"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-full w-full bg-transparent text-[15px] font-medium text-[var(--rahi-fg)] placeholder:font-normal placeholder:text-[var(--rahi-fg-subtle)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)] cursor-pointer"
            >
              <X className="h-4 w-4" weight="bold" />
            </button>
          )}
        </motion.div>

        {/* Individual Full-Width Language Cards (8px Spacing, 14px Radius, Subtle Shadow) */}
        <ul
          role="radiogroup"
          aria-label={t('language.title')}
          className="mt-4 flex flex-col gap-2"
        >
          {filtered.map((lang, idx) => {
            const isSelected = lang.code === language;
            const isSupported = lang.supported;

            return (
              <motion.li
                key={lang.code}
                initial={disableMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  disableMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.24,
                        delay: Math.min(idx * 0.04, 0.24),
                        ease: [0.22, 1, 0.36, 1],
                      }
                }
              >
                <motion.button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={!isSupported}
                  whileTap={isSupported && !disableMotion ? { scale: 0.99 } : undefined}
                  onClick={() => {
                    if (isSupported) {
                      setLanguage(lang.code as SupportedLanguage);
                    }
                  }}
                  className={cn(
                    'flex min-h-[64px] w-full items-center justify-between rounded-[14px] border px-4 py-3 text-left transition-all duration-200',
                    isSupported
                      ? isSelected
                        ? 'cursor-pointer border-[var(--rahi-action-primary)] bg-[var(--rahi-surface-alt)] shadow-[0_4px_14px_rgba(30,58,138,0.09)]'
                        : 'cursor-pointer border-[var(--rahi-border)]/70 bg-[var(--rahi-surface-elevated)] shadow-[0_2px_8px_rgba(15,23,42,0.04)] hover:border-[var(--rahi-border-strong)]'
                      : 'cursor-not-allowed border-[var(--rahi-border)]/50 bg-[var(--rahi-surface)]/80 shadow-none',
                  )}
                >
                  <div className="min-w-0 pr-3">
                    <p
                      className={cn(
                        'text-[16px] leading-[22px] font-semibold',
                        isSupported ? 'text-[var(--rahi-fg)]' : 'text-[var(--rahi-fg)]/80',
                      )}
                    >
                      {lang.nativeName}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-[18px] font-normal text-[var(--rahi-fg-muted)]">
                      {lang.englishName}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center">
                    {!isSupported ? (
                      <span className="inline-flex items-center rounded-full bg-[var(--rahi-canvas)] px-2.5 py-1 text-[12px] font-medium text-[var(--rahi-fg-muted)]">
                        {t('language.plannedBadge')}
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-200',
                          isSelected
                            ? 'border-[var(--rahi-action-primary)] bg-[var(--rahi-action-primary)] text-white'
                            : 'border-[var(--rahi-border-strong)] bg-transparent',
                        )}
                      >
                        <motion.span
                          initial={false}
                          animate={{
                            scale: isSelected ? 1 : 0.4,
                            opacity: isSelected ? 1 : 0,
                          }}
                          transition={{ duration: disableMotion ? 0 : 0.18 }}
                          className="flex items-center justify-center"
                        >
                          <Check className="h-3.5 w-3.5" weight="bold" />
                        </motion.span>
                      </span>
                    )}
                  </div>
                </motion.button>
              </motion.li>
            );
          })}
        </ul>
      </div>

      {/* Fixed Bottom Continue Button with 16px Horizontal Margins and Safe-Area Padding */}
      <footer className="sticky bottom-0 z-20 w-full border-t border-[var(--rahi-border)]/70 bg-[var(--rahi-canvas)]/95 px-4 pt-3 pb-4 backdrop-blur-xs">
        <motion.button
          type="button"
          whileTap={disableMotion ? undefined : { scale: 0.985 }}
          transition={{ duration: 0.12 }}
          onClick={handleContinue}
          className="inline-flex h-[54px] w-full items-center justify-center rounded-[14px] bg-[var(--rahi-action-primary)] px-6 text-[16px] font-semibold text-white shadow-[0_8px_20px_rgba(30,58,138,0.22)] transition-colors hover:bg-[var(--rahi-action-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rahi-focus-ring)] cursor-pointer"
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
