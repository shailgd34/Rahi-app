import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { CircleNotch } from '@phosphor-icons/react';
import { cn } from '@/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'cyan';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--rahi-action-primary)] text-[var(--rahi-action-primary-fg)] hover:bg-[var(--rahi-action-primary-hover)] active:bg-[var(--rahi-action-primary-active)] border-[1.5px] border-transparent',
  secondary:
    'bg-[var(--rahi-action-secondary-bg)] text-[var(--rahi-action-secondary-fg)] hover:bg-[var(--rahi-action-secondary-hover)] border-[1.5px] border-[var(--rahi-input-border)]',
  tertiary:
    'bg-transparent text-[var(--rahi-action-primary)] hover:bg-[var(--rahi-surface-alt)] border-[1.5px] border-transparent',
  destructive:
    'bg-[var(--rahi-error)] text-white hover:bg-[#B91C1C] border-[1.5px] border-transparent',
  cyan:
    'bg-[var(--rahi-electric-cyan)] text-[var(--rahi-cyan-on-solid)] hover:bg-[#0891B2] hover:text-white border-[1.5px] border-transparent',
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

    return (
      <button
        ref={ref}
        type={type}
        data-variant={variant}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          'inline-flex items-center justify-center gap-2.5 font-semibold transition-colors duration-[var(--rahi-motion-micro)] cursor-pointer select-none',
          'disabled:bg-[var(--rahi-disabled-bg)] disabled:text-[var(--rahi-disabled-fg)] disabled:border-[var(--rahi-disabled-border)] disabled:cursor-not-allowed',
          VARIANT_CLASSES[variant],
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
