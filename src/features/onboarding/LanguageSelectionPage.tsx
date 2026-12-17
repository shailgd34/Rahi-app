import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Translate } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_OPTIONS } from '@/locales/i18n';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/Input';
import { cn } from '@/utils/cn';
import type { SupportedLanguage } from '@/types/domain';

export function LanguageSelectionPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { language, setLanguage } = usePreferencesStore();
  const setLanguageSelected = useAuthStore((s) => s.setLanguageSelected);

  const [query, setQuery] = useState('');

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
    navigate('/auth');
  };

  return (
    <main id="main-content" className="mx-auto flex min-h-full max-w-lg flex-col justify-between px-5 py-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo variant="horizontal" size="sm" />
          <span className="inline-flex items-center gap-1.5 rounded-[var(--rahi-radius-pill)] bg-[var(--rahi-surface-alt)] px-3 py-1 type-caption font-semibold text-[var(--rahi-action-primary)]">
            <Translate className="h-4 w-4" />
            {language === 'hi' ? 'हिन्दी' : 'English'}
          </span>
        </div>

        <div>
          <h1 className="type-h1 text-[var(--rahi-fg)]">{t('language.title')}</h1>
          <p className="mt-1.5 type-body text-[var(--rahi-fg-muted)]">{t('language.subtitle')}</p>
        </div>

        <SearchInput
          placeholder={t('language.searchPlaceholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery('')}
          aria-label={t('language.searchPlaceholder')}
        />

        <ul role="radiogroup" aria-label={t('language.title')} className="divide-y divide-[var(--rahi-border)] rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] overflow-hidden">
          {filtered.map((lang) => {
            const isSelected = lang.code === language;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={!lang.supported}
                  onClick={() => {
                    if (lang.supported) {
                      setLanguage(lang.code as SupportedLanguage);
                    }
                  }}
                  className={cn(
                    'flex min-h-[56px] w-full items-center justify-between px-4 py-3 text-left transition-colors',
                    lang.supported ? 'cursor-pointer hover:bg-[var(--rahi-surface)]' : 'cursor-not-allowed bg-[var(--rahi-disabled-bg)] text-[var(--rahi-disabled-fg)]',
                    isSelected && 'bg-[var(--rahi-surface-alt)]',
                  )}
                >
                  <div>
                    <p className="type-body-lg font-semibold text-[var(--rahi-fg)]">{lang.nativeName}</p>
                    <p className="type-caption text-[var(--rahi-fg-muted)]">{lang.englishName}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!lang.supported ? (
                      <span className="rounded-[var(--rahi-radius-badge)] bg-[var(--rahi-surface)] px-2.5 py-0.5 type-caption text-[var(--rahi-fg-muted)]">
                        {t('language.plannedBadge')}
                      </span>
                    ) : isSelected ? (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--rahi-action-primary)] text-white">
                        <Check className="h-3.5 w-3.5" weight="bold" />
                      </span>
                    ) : (
                      <span className="h-5 w-5 rounded-full border border-[var(--rahi-border-strong)]" />
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="pt-3 border-t border-[var(--rahi-border)] sticky bottom-0 bg-[var(--rahi-canvas)] pb-4">
        <Button fullWidth size="lg" onClick={handleContinue}>
          {t('common.continue')}
        </Button>
      </div>
    </main>
  );
}
