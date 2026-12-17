import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en/translation.json';
import hi from './hi/translation.json';

export const LANGUAGE_OPTIONS = [
  { code: 'en', nativeName: 'English', englishName: 'English', supported: true, rtl: false },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', supported: true, rtl: false },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', supported: false, rtl: false },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', supported: false, rtl: false },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', supported: false, rtl: false },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', supported: false, rtl: false },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', supported: false, rtl: false },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', supported: false, rtl: true },
] as const;

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
