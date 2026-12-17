import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { cn } from '@/utils/cn';

export type BrandLogoVariant = 'full' | 'horizontal' | 'compact' | 'icon-only';
export type BrandLogoTone = 'light' | 'dark' | 'auto';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  tone?: BrandLogoTone;
  showTagline?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const LOGO_ASSETS = {
  icon: '/logo/rahi-icon.png',
  light: '/logo/rahi-logo-light.png',
  dark: '/logo/rahi-logo-dark.png',
} as const;

function useIsDarkMode(tone: BrandLogoTone): boolean {
  const theme = usePreferencesStore((s) => s.theme);
  if (tone === 'dark') return true;
  if (tone === 'light') return false;
  if (theme === 'dark') return true;
  if (theme === 'system' && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

/**
 * Reusable BrandLogo component powered by the official assets in `/logo`.
 * Preserves natural aspect ratios (`w-auto object-contain`) without cropping,
 * stretching, or recolouring.
 */
export function BrandLogo({
  variant = 'horizontal',
  tone = 'auto',
  showTagline = false,
  className,
  size = 'md',
}: BrandLogoProps) {
  const isDark = useIsDarkMode(tone);

  if (variant === 'full') {
    const heightClass = size === 'sm' ? 'h-20' : size === 'lg' ? 'h-48 sm:h-56' : 'h-32';
    return (
      <span className={cn('inline-flex items-center justify-center select-none', className)}>
        <img
          src={isDark ? LOGO_ASSETS.dark : LOGO_ASSETS.light}
          alt="Rahi — A Helping Hand"
          className={cn('w-auto object-contain', heightClass)}
        />
      </span>
    );
  }

  if (variant === 'icon-only') {
    const iconHeight = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-12' : 'h-10';
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-xl select-none shrink-0',
          isDark && 'bg-white/95 p-1',
          className,
        )}
      >
        <img
          src={LOGO_ASSETS.icon}
          alt="Rahi"
          className={cn('w-auto object-contain', iconHeight)}
        />
      </span>
    );
  }

  const iconHeight = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-11' : 'h-9';
  const textSize =
    size === 'sm'
      ? 'text-[18px] leading-[22px]'
      : size === 'lg'
        ? 'text-[28px] leading-[34px]'
        : 'text-[22px] leading-[26px]';

  const toneClasses =
    tone === 'dark'
      ? 'text-white'
      : tone === 'light'
        ? 'text-[var(--rahi-royal-sapphire)]'
        : isDark
          ? 'text-white'
          : 'text-[var(--rahi-royal-sapphire)]';

  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-lg shrink-0',
          isDark && 'bg-white/95 p-0.5',
        )}
      >
        <img
          src={LOGO_ASSETS.icon}
          alt=""
          aria-hidden="true"
          className={cn('w-auto object-contain', iconHeight)}
        />
      </span>
      <span className="inline-flex flex-col">
        <span className={cn('font-bold tracking-tight', textSize, toneClasses)}>
          Rahi
        </span>
        {showTagline && (
          <span
            className={cn(
              'type-caption tracking-wide',
              isDark ? 'text-white/80' : 'text-[var(--rahi-fg-muted)]',
            )}
          >
            A Helping Hand
          </span>
        )}
      </span>
    </span>
  );
}
