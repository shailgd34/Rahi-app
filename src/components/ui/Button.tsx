import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { CircleNotch } from '@phosphor-icons/react';
import type { ServiceCategory } from '@/types/domain';
import { cn } from '@/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'cyan';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  category?: ServiceCategory;
  loading?: boolean;
  fullWidth?: boolean;
}

const PRIMARY_CATEGORY_CLASSES: Record<'default' | ServiceCategory, string> = {
  default:
    'bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] text-[var(--rahi-action-primary-fg)] hover:[background-image:var(--rahi-grad-primary-hover)] active:[background-image:var(--rahi-grad-primary-active)] border-[1.5px] border-transparent',
  food:
    'bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] text-[var(--rahi-action-primary-fg)] hover:[background-image:var(--rahi-grad-food-hover)] active:[background-image:var(--rahi-grad-primary-active)] border-[1.5px] border-transparent',
  ride:
    'bg-[#4C1D95] [background-image:var(--raahi-ride-gradient)] text-white hover:[background-image:var(--rahi-grad-ride-hover)] active:opacity-95 border-[1.5px] border-transparent',
  stay:
    'bg-[#BE185D] [background-image:var(--raahi-stay-gradient)] text-white hover:[background-image:var(--rahi-grad-stay-hover)] active:opacity-95 border-[1.5px] border-transparent',
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: PRIMARY_CATEGORY_CLASSES.default,
  secondary:
    'bg-[var(--rahi-action-secondary-bg)] text-[var(--rahi-action-secondary-fg)] hover:bg-[var(--rahi-action-secondary-hover)] border-[1.5px] border-[var(--rahi-input-border)]',
  tertiary:
    'bg-transparent text-[var(--rahi-action-primary)] hover:bg-[var(--rahi-surface-alt)] border-[1.5px] border-transparent',
  destructive:
    'bg-[var(--rahi-error)] text-white hover:bg-[#B91C1C] border-[1.5px] border-transparent',
  cyan:
    'bg-[var(--rahi-electric-cyan)] text-[var(--rahi-cyan-on-solid)] hover:bg-[#0891B2] hover:text-white border-[1.5px] border-transparent',
};

const SECONDARY_CATEGORY_ACCENT: Record<ServiceCategory, string> = {
  food: 'text-[#1E3A8A] border-[#BFDBFE] hover:bg-[#EFF6FF] dark:text-[#93C5FD] dark:border-[#3B82F6]/40 dark:hover:bg-[#1E3A8A]/25',
  ride: 'text-[#4C1D95] border-[#DDD6FE] hover:bg-[#F5F3FF] dark:text-[#DDD6FE] dark:border-[#7C3AED]/45 dark:hover:bg-[#4C1D95]/25',
  stay: 'text-[#BE185D] border-[#FECDD3] hover:bg-[#FFF1F2] dark:text-[#FECDD3] dark:border-[#E11D48]/45 dark:hover:bg-[#BE185D]/25',
};

const TERTIARY_CATEGORY_ACCENT: Record<ServiceCategory, string> = {
  food: 'text-[#1E3A8A] hover:bg-[#EFF6FF] dark:text-[#93C5FD] dark:hover:bg-[#1E3A8A]/20',
  ride: 'text-[#4C1D95] hover:bg-[#F5F3FF] dark:text-[#DDD6FE] dark:hover:bg-[#4C1D95]/25',
  stay: 'text-[#BE185D] hover:bg-[#FFF1F2] dark:text-[#FECDD3] dark:hover:bg-[#BE185D]/25',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-4 py-2.5 text-[15px] leading-[22px] rounded-[12px]',
  md: 'min-h-[54px] px-5 py-3 text-[16px] leading-[24px] rounded-[12px]',
  lg: 'min-h-[56px] px-5 py-3.5 text-[16px] leading-[24px] rounded-[12px]',
  icon: 'h-[44px] w-[44px] p-0 rounded-[12px]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      category,
      loading = false,
      disabled,
      fullWidth = false,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;
    const variantClasses =
      variant === 'primary'
        ? PRIMARY_CATEGORY_CLASSES[category ?? 'default']
        : variant === 'secondary' && category
          ? cn(VARIANT_CLASSES.secondary, SECONDARY_CATEGORY_ACCENT[category])
          : variant === 'tertiary' && category
            ? cn(VARIANT_CLASSES.tertiary, TERTIARY_CATEGORY_ACCENT[category])
            : VARIANT_CLASSES[variant];

    return (
      <button
        ref={ref}
        type={type}
        data-variant={variant}
        data-category={category}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          'inline-flex items-center justify-center gap-2.5 font-semibold transition-colors duration-[var(--rahi-motion-micro)] cursor-pointer select-none',
          'disabled:bg-[var(--rahi-disabled-bg)] disabled:[background-image:none] disabled:text-[var(--rahi-disabled-fg)] disabled:border-[var(--rahi-disabled-border)] disabled:cursor-not-allowed',
          variantClasses,
          SIZE_CLASSES[size],
          fullWidth && 'w-full',
          className,
        )}
        {...props}
      >
        {loading && <CircleNotch className="h-5 w-5 animate-spin shrink-0" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';

export function FloatingActionButton({
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <Button
      variant="primary"
      className={cn('min-h-[54px] rounded-[12px] px-5 shadow-[var(--rahi-shadow-sm)]', className)}
      {...props}
    >
      {children}
    </Button>
  );
}
