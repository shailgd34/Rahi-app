import { useId, type ComponentType, type SVGProps } from 'react';
import type { ServiceCategory } from '@/types/domain';

export type GradientIconVariant = 'primary' | ServiceCategory;

const GRADIENT_STOPS: Record<GradientIconVariant, { start: string; end: string }> = {
  primary: { start: '#2563EB', end: '#1E3A8A' },
  food: { start: '#2563EB', end: '#1E3A8A' },
  ride: { start: '#7C3AED', end: '#4C1D95' },
  stay: { start: '#E11D48', end: '#BE185D' },
};

type IconComponentType = ComponentType<
  SVGProps<SVGSVGElement> & {
    size?: number | string;
    strokeWidth?: number | string;
    absoluteStrokeWidth?: boolean;
    weight?: 'regular' | 'fill' | 'bold' | 'thin' | 'light' | 'duotone';
  }
>;

export interface GradientIconProps {
  icon: IconComponentType;
  variant?: GradientIconVariant;
  mode?: 'stroke' | 'fill';
  weight?: 'regular' | 'fill' | 'bold' | 'thin' | 'light' | 'duotone';
  size?: number | string;
  strokeWidth?: number | string;
  className?: string;
  'aria-hidden'?: boolean;
}

/**
 * Renders an icon with a unique inline SVG linearGradient definition aligned to
 * Raahi's global primary blue (#2563EB -> #1E3A8A), Ride blue-violet (#7C3AED -> #4C1D95),
 * or Stay raspberry-pink (#E11D48 -> #BE185D) palette.
 */
export function GradientIcon({
  icon: Icon,
  variant = 'primary',
  mode = 'stroke',
  weight,
  size = 20,
  strokeWidth = 2,
  className,
  'aria-hidden': ariaHidden = true,
}: GradientIconProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `raahi-grad-icon-${variant}-${uid}`;
  const stops = GRADIENT_STOPS[variant];

  return (
    <span className="relative inline-flex shrink-0 items-center justify-center">
      <svg
        width={0}
        height={0}
        aria-hidden="true"
        focusable="false"
        className="pointer-events-none absolute h-0 w-0 overflow-hidden"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stops.start} />
            <stop offset="100%" stopColor={stops.end} />
          </linearGradient>
        </defs>
      </svg>
      <Icon
        size={size}
        strokeWidth={strokeWidth}
        stroke={mode === 'stroke' ? `url(#${gradId})` : 'none'}
        fill={mode === 'fill' ? `url(#${gradId})` : 'none'}
        aria-hidden={ariaHidden}
        className={className}
        {...(weight ? { weight } : {})}
      />
    </span>
  );
}
