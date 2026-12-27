import type { SupportedLanguage } from '@/types/domain';

const loadedFontKeys = new Set<string>();

/**
 * Dynamically loads ONLY the required variable regional Noto Sans font package
 * when a non-English language (or regional preview script) is needed.
 * English sessions load only Plus Jakarta Sans Variable in main.tsx.
 */
export async function loadLanguageFonts(language: SupportedLanguage | string): Promise<void> {
  const normalized = language === 'mr' ? 'hi' : language;
  if (!normalized || normalized === 'en' || loadedFontKeys.has(normalized)) {
    return;
  }

  loadedFontKeys.add(normalized);

  try {
    if (normalized === 'hi') {
      await import('@fontsource-variable/noto-sans-devanagari');
    } else if (normalized === 'ta') {
      await import('@fontsource-variable/noto-sans-tamil');
    } else if (normalized === 'te') {
      await import('@fontsource-variable/noto-sans-telugu');
    } else if (normalized === 'bn') {
      await import('@fontsource-variable/noto-sans-bengali');
    } else if (normalized === 'kn') {
      await import('@fontsource-variable/noto-sans-kannada');
    } else if (normalized === 'ur') {
      await import('@fontsource-variable/noto-sans-arabic');
    }
  } catch {
    loadedFontKeys.delete(normalized);
  }
}
