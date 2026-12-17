import { useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { rahiService } from '@/services/mock/rahiService';

/**
 * Dedicated `/preview` entry route supporting Mode A (Interactive iPhone 16 Preview)
 * and Mode C (Clean Design Export via `/preview?export=1&route=/app`).
 */
export function PreviewPage() {
  const [searchParams] = useSearchParams();
  const { setUser, isAuthenticated } = useAuthStore();
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);

  const targetRoute = searchParams.get('route') || '/splash?replay=1';
  const themeParam = searchParams.get('theme');
  const langParam = searchParams.get('lang');
  const exportFlag = searchParams.get('export');
  const chromeFlag = searchParams.get('chrome');

  useEffect(() => {
    if (themeParam === 'dark' || themeParam === 'light') {
      setTheme(themeParam);
    }
    if (langParam === 'en' || langParam === 'hi') {
      setLanguage(langParam);
    }
    if ((targetRoute.startsWith('/app') || targetRoute.startsWith('/provider')) && !isAuthenticated) {
      void rahiService
        .signInDemoUser(targetRoute.startsWith('/provider') ? 'provider' : 'customer')
        .then((u) => setUser(u));
    }
  }, [themeParam, langParam, targetRoute, isAuthenticated, setTheme, setLanguage, setUser]);

  const query = new URLSearchParams();
  if (exportFlag === '1') query.set('export', '1');
  if (chromeFlag === '0') query.set('chrome', '0');

  const separator = targetRoute.includes('?') ? '&' : '?';
  const dest = query.toString() ? `${targetRoute}${separator}${query.toString()}` : targetRoute;

  return <Navigate to={dest} replace />;
}
