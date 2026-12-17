import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { enIN, hi } from 'date-fns/locale';
import type { SupportedLanguage } from '@/types/domain';

export function formatCurrencyMinor(
  amountMinor: number,
  currency: 'INR' = 'INR',
  lang: SupportedLanguage = 'en',
): string {
  const major = amountMinor / 100;
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: major % 1 === 0 ? 0 : 2,
  }).format(major);
}

export function formatDateTime(
  isoString: string,
  pattern = 'dd MMM, h:mm a',
  lang: SupportedLanguage = 'en',
): string {
  try {
    return format(parseISO(isoString), pattern, {
      locale: lang === 'hi' ? hi : enIN,
    });
  } catch {
    return isoString;
  }
}

export function formatRelativeTime(
  isoString: string,
  lang: SupportedLanguage = 'en',
): string {
  try {
    return formatDistanceToNow(parseISO(isoString), {
      addSuffix: true,
      locale: lang === 'hi' ? hi : enIN,
    });
  } catch {
    return isoString;
  }
}

export function formatDistanceKm(distanceKm: number, lang: SupportedLanguage = 'en'): string {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return lang === 'hi' ? `${meters} मी` : `${meters} m`;
  }
  const rounded = distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm).toString();
  return lang === 'hi' ? `${rounded} किमी` : `${rounded} km`;
}

export function maskPhoneNumber(phone?: string): string {
  if (!phone) return '••••••••••';
  if (phone.length < 4) return '••••';
  return `+91 ••••• •${phone.slice(-4)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
