import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  AccessibilityPreferences,
  NotificationPreferences,
  SupportedLanguage,
  ThemePreference,
} from '@/types/domain';
import i18n from '@/locales/i18n';

interface PreferencesState {
  language: SupportedLanguage;
  theme: ThemePreference;
  accessibility: AccessibilityPreferences;
  notifications: NotificationPreferences;
  setLanguage: (lang: SupportedLanguage) => void;
  setTheme: (theme: ThemePreference) => void;
  updateAccessibility: (patch: Partial<AccessibilityPreferences>) => void;
  updateNotifications: (patch: Partial<NotificationPreferences>) => void;
  resetPreferences: () => void;
}

const DEFAULT_A11Y: AccessibilityPreferences = {
  textScale: 1,
  readAloudEnabled: true,
  speechRate: 1,
  preferredVoiceLang: 'en',
  reducedMotion: false,
  highContrast: false,
  longPressToRead: true,
  voiceAssistantAutoListen: false,
};

const DEFAULT_NOTIFS: NotificationPreferences = {
  nearbyFood: true,
  nearbyRide: true,
  nearbyStay: true,
  savedListingUpdates: true,
  messages: true,
  payments: true,
  providerUpdates: true,
  promotional: false,
  nearbyRadiusKm: 5,
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set, get) => ({
      language: 'en',
      theme: 'light',
      accessibility: DEFAULT_A11Y,
      notifications: DEFAULT_NOTIFS,
      setLanguage: (language) => {
        void i18n.changeLanguage(language);
        document.documentElement.lang = language;
        set({
          language,
          accessibility: {
            ...get().accessibility,
            preferredVoiceLang: language,
          },
        });
      },
      setTheme: (theme) => set({ theme }),
      updateAccessibility: (patch) =>
        set({
          accessibility: {
            ...get().accessibility,
            ...patch,
          },
        }),
      updateNotifications: (patch) =>
        set({
          notifications: {
            ...get().notifications,
            ...patch,
          },
        }),
      resetPreferences: () =>
        set({
          language: 'en',
          theme: 'light',
          accessibility: DEFAULT_A11Y,
          notifications: DEFAULT_NOTIFS,
        }),
    }),
    {
      name: 'rahi-preferences-store',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
