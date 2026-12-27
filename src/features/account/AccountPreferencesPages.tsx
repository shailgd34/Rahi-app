import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import type { SupportedLanguage, ThemePreference } from '@/types/domain';
import { AccountPageHeader } from './AccountPageHeader';
import { cn } from '@/utils/cn';

export function LanguageSettingsPage() {
  const { language, setLanguage } = usePreferencesStore();
  const addToast = useUIStore((s) => s.addToast);

  const options: Array<{ id: SupportedLanguage; title: string; subtitle: string }> = [
    { id: 'en', title: 'English', subtitle: 'Default application language' },
    { id: 'hi', title: 'हिन्दी (Hindi)', subtitle: 'हिंदी में उपयोग करें' },
  ];

  const handleSelect = (next: SupportedLanguage) => {
    setLanguage(next);
    addToast({
      title: next === 'hi' ? 'भाषा हिन्दी में बदल दी गई' : 'Language changed to English',
      variant: 'success',
    });
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12">
      <AccountPageHeader title="Language" />

      <div className="mx-auto max-w-2xl px-4 pt-5">
        <div
          role="radiogroup"
          aria-label="App language"
          className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]"
        >
          {options.map((opt) => {
            const selected = language === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => handleSelect(opt.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left hover:bg-[#F8FAFC] cursor-pointer"
              >
                <div>
                  <p className="text-[16px] font-semibold text-[#111827]">{opt.title}</p>
                  <p className="text-[14px] text-[#475569]">{opt.subtitle}</p>
                </div>

                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                    selected ? 'border-[#1E3A8A]' : 'border-[#9CA3AF]',
                  )}
                >
                  {selected && <span className="h-2.5 w-2.5 rounded-full bg-[#1E3A8A]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AppearanceSettingsPage() {
  const { theme, setTheme } = usePreferencesStore();
  const addToast = useUIStore((s) => s.addToast);

  const themes: Array<{
    id: ThemePreference;
    label: string;
    icon: typeof Sun;
    previewBg: string;
    previewCard: string;
  }> = [
    {
      id: 'light',
      label: 'Light',
      icon: Sun,
      previewBg: '#F5F6F8',
      previewCard: '#FFFFFF',
    },
    {
      id: 'dark',
      label: 'Dark',
      icon: Moon,
      previewBg: '#0F172A',
      previewCard: '#1E293B',
    },
    {
      id: 'system',
      label: 'System',
      icon: Monitor,
      previewBg: 'linear-gradient(135deg, #F5F6F8 50%, #0F172A 50%)',
      previewCard: '#FFFFFF',
    },
  ];

  const handleSelect = (next: ThemePreference) => {
    setTheme(next);
    addToast({ title: `Appearance set to ${next}`, variant: 'success' });
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-12 dark:bg-slate-950">
      <AccountPageHeader title="Appearance" />

      <div className="mx-auto max-w-2xl px-4 pt-5 space-y-3">
        <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Appearance theme">
          {themes.map((item) => {
            const Icon = item.icon;
            const selected = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => handleSelect(item.id)}
                className={cn(
                  'flex flex-col items-start rounded-[14px] border border-[#E2E8F0]/80 bg-white p-3 text-left shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all dark:border-slate-800 dark:bg-slate-900 cursor-pointer',
                  selected ? 'ring-2 ring-[#1E3A8A] dark:ring-[#60A5FA]' : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70',
                )}
              >
                <div
                  style={{ background: item.previewBg }}
                  className="mb-3 flex h-16 w-full items-center justify-center rounded-[10px] p-2"
                >
                  <div
                    style={{ backgroundColor: item.previewCard }}
                    className="h-8 w-full rounded-[6px] shadow-2xs"
                  />
                </div>
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#111827] dark:text-slate-100">
                    <Icon size={16} strokeWidth={1.75} />
                    {item.label}
                  </span>
                  {selected && <Check size={16} className="text-[#1E3A8A] dark:text-[#60A5FA]" />}
                </div>
              </button>
            );
          })}
        </div>

        <p className="px-1 text-[14px] text-[#475569] dark:text-slate-400">
          Selected appearance applies across the application.
        </p>
      </div>
    </div>
  );
}
