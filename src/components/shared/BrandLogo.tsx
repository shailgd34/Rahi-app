import { useId } from 'react';
import { motion } from 'motion/react';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

export type BrandLogoVariant = 'full' | 'horizontal' | 'compact' | 'icon-only';
export type BrandLogoTone = 'light' | 'dark' | 'auto';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  tone?: BrandLogoTone;
  showTagline?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  /** Enables subtle hover/tap spring interaction on the geometric Raahi mark */
  animate?: boolean;
  /** Enables staggered 3-stroke assembly entrance on hero/splash surfaces */
  animateOnMount?: boolean;
}

/** Exact vector paths from raahi-lettermark-vector.svg (viewBox 37 89 243 278) */
export const RAHI_MARK_VIEWBOX = '37 89 243 278';

export const RAHI_MARK_TOP_PATH =
  'M47 99 H170 C225 99 269 141 269 195 C269 235 245 262 202 273 C219 256 229 236 227 211 C225 180 202 157 173 157 H111 C78 157 57 134 47 99 Z';

export const RAHI_MARK_STEM_PATH =
  'M47 357 V299 C47 253 83 217 130 217 H162 C185 217 200 205 202 184 C218 204 217 230 201 250 C190 264 174 273 151 273 H130 C114 273 104 286 104 302 V357 Z';

export const RAHI_MARK_LEG_PATH = 'M143 285 C166 287 188 281 205 277 L270 357 H199 Z';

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

export function RahiLogoMark({
  tone = 'light',
  className,
  animate = false,
  animateOnMount = false,
  ariaLabel = 'Raahi',
  ariaHidden = false,
}: {
  tone?: 'light' | 'dark' | 'gradient-dark';
  className?: string;
  animate?: boolean;
  animateOnMount?: boolean;
  ariaLabel?: string;
  ariaHidden?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `raahi-blue-${uid}`;
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const disableMotion = !animate || reducedMotion || isFigmaExportActive();
  const useMountAnim = animateOnMount && !disableMotion;

  const useGradient = tone !== 'dark';
  const gradStart = tone === 'gradient-dark' ? '#60A5FA' : '#2563EB';
  const gradEnd = tone === 'gradient-dark' ? '#2563EB' : '#1E3A8A';
  const markFill = useGradient ? `url(#${gradId})` : '#FFFFFF';

  return (
    <motion.svg
      viewBox={RAHI_MARK_VIEWBOX}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={ariaHidden ? undefined : 'img'}
      aria-label={ariaHidden ? undefined : ariaLabel}
      aria-hidden={ariaHidden || undefined}
      className={cn('aspect-[243/278] w-auto shrink-0 overflow-visible', className)}
      whileHover={disableMotion ? undefined : { scale: 1.07 }}
      whileTap={disableMotion ? undefined : { scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
    >
      {useGradient && (
        <defs>
          <linearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1="47"
            y1="99"
            x2="270"
            y2="357"
          >
            <stop offset="0%" stopColor={gradStart} />
            <stop offset="100%" stopColor={gradEnd} />
          </linearGradient>
        </defs>
      )}
      <motion.path
        d={RAHI_MARK_TOP_PATH}
        fill={markFill}
        initial={useMountAnim ? { opacity: 0, x: -16, y: -6 } : false}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={
          useMountAnim ? { duration: 0.48, ease: [0.22, 1, 0.36, 1] } : { duration: 0.2 }
        }
      />
      <motion.path
        d={RAHI_MARK_STEM_PATH}
        fill={markFill}
        initial={useMountAnim ? { opacity: 0, y: 16 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={
          useMountAnim
            ? { duration: 0.48, delay: 0.08, ease: [0.22, 1, 0.36, 1] }
            : { duration: 0.2 }
        }
      />
      <motion.path
        d={RAHI_MARK_LEG_PATH}
        fill={markFill}
        initial={useMountAnim ? { opacity: 0, x: -10, y: -10 } : false}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={
          useMountAnim
            ? { duration: 0.45, delay: 0.16, ease: [0.22, 1, 0.36, 1] }
            : { duration: 0.2 }
        }
      />
    </motion.svg>
  );
}

/**
 * Reusable BrandLogo component powered by `raahi-lettermark-gradient.svg`
 * (`#2563EB -> #1E3A8A` on light surfaces, `#60A5FA -> #2563EB` on auto-dark UI,
 * and pure white on dark-blue brand panels & splash screen).
 */
export function BrandLogo({
  variant = 'horizontal',
  tone = 'auto',
  showTagline = false,
  className,
  size = 'md',
  animate = true,
  animateOnMount = false,
}: BrandLogoProps) {
  const isDark = useIsDarkMode(tone);
  const resolvedMarkTone: 'light' | 'dark' | 'gradient-dark' =
    tone === 'dark' ? 'dark' : isDark ? 'gradient-dark' : 'light';

  if (variant === 'full') {
    const markHeight = size === 'sm' ? 'h-14' : size === 'lg' ? 'h-24' : 'h-20';
    const titleSize =
      size === 'sm'
        ? 'text-[26px] leading-[30px]'
        : size === 'lg'
          ? 'text-[40px] leading-[46px]'
          : 'text-[32px] leading-[36px]';

    return (
      <span
        className={cn(
          'inline-flex flex-col items-center justify-center text-center select-none',
          className,
        )}
      >
        <RahiLogoMark
          tone={resolvedMarkTone}
          animate={animate}
          animateOnMount={animateOnMount}
          ariaLabel="Raahi — Share. Connect. Care."
          className={markHeight}
        />
        <span
          style={{ fontFamily: 'var(--rahi-font-heading)' }}
          className={cn(
            'mt-2.5 font-extrabold tracking-[-0.025em]',
            titleSize,
            tone === 'dark'
              ? 'text-white'
              : isDark
                ? 'text-white'
                : 'text-[#1E3A8A]',
          )}
        >
          Raahi
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-0.5 text-[14px] font-medium tracking-[0.015em]',
              isDark ? 'text-white/85' : 'text-[#1E3A8A]/85',
            )}
          >
            Share. Connect. Care.
          </span>
        )}
      </span>
    );
  }

  if (variant === 'icon-only') {
    const iconHeight = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-12' : 'h-10';
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-xl select-none shrink-0',
          className,
        )}
      >
        <RahiLogoMark
          tone={resolvedMarkTone}
          animate={animate}
          animateOnMount={animateOnMount}
          ariaLabel="Raahi"
          className={iconHeight}
        />
      </span>
    );
  }

  const iconHeight = size === 'sm' ? 'h-7' : size === 'lg' ? 'h-10' : 'h-8';
  const textSize =
    size === 'sm'
      ? 'text-[18px] leading-[22px]'
      : size === 'lg'
        ? 'text-[28px] leading-[32px]'
        : 'text-[22px] leading-[26px]';

  const toneClasses = isDark ? 'text-white' : 'text-[#1E3A8A] dark:text-white';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <RahiLogoMark
        tone={resolvedMarkTone}
        animate={animate}
        animateOnMount={animateOnMount}
        ariaHidden
        className={iconHeight}
      />
      <span className="inline-flex flex-col">
        <span
          style={{ fontFamily: 'var(--rahi-font-heading)' }}
          className={cn('font-extrabold tracking-[-0.02em]', textSize, toneClasses)}
        >
          Raahi
        </span>
        {showTagline && (
          <span
            className={cn(
              'type-caption tracking-wide',
              isDark ? 'text-white/85' : 'text-[#1E3A8A]/80 dark:text-slate-300',
            )}
          >
            Share. Connect. Care.
          </span>
        )}
      </span>
    </span>
  );
}
