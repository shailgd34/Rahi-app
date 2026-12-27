import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { loadLanguageFonts } from '@/locales/fontLoader';
import i18n from '@/locales/i18n';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function AppProviders({ children }: { children: React.ReactNode }) {
  const { language, accessibility } = usePreferencesStore();
  const liveAnnouncement = useUIStore((s) => s.liveAnnouncement);

  useEffect(() => {
    void i18n.changeLanguage(language);
    document.documentElement.lang = language;
    void loadLanguageFonts(language);
  }, [language]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = 'light';
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty('--rahi-text-scale', String(accessibility.textScale));
    document.documentElement.setAttribute(
      'data-contrast',
      accessibility.highContrast ? 'high' : 'normal',
    );
    document.documentElement.setAttribute(
      'data-reduced-motion',
      accessibility.reducedMotion ? 'true' : 'false',
    );
  }, [accessibility.textScale, accessibility.highContrast, accessibility.reducedMotion]);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion={accessibility.reducedMotion ? 'always' : 'user'}>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div aria-live="polite" className="sr-only">
          {liveAnnouncement}
        </div>
        {children}
      </MotionConfig>
    </QueryClientProvider>
  );
}
