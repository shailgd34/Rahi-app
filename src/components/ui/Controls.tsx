import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as SliderPrimitive from '@radix-ui/react-slider';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { CaretDown, Check } from '@phosphor-icons/react';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { cn } from '@/utils/cn';

interface SwitchFieldProps {
  id?: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function SwitchField({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: SwitchFieldProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="flex flex-col">
        <label htmlFor={id} className="type-body font-medium text-[var(--rahi-fg)] cursor-pointer">
          {label}
        </label>
        {description && <span className="type-caption text-[var(--rahi-fg-muted)]">{description}</span>}
      </div>
      <SwitchPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors',
          checked ? 'bg-[var(--rahi-action-primary)]' : 'bg-[var(--rahi-border-strong)]',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      >
        <SwitchPrimitive.Thumb
          data-keep-light="true"
          className={cn(
            'block h-5 w-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-5' : 'translate-x-0.5',
          )}
        />
      </SwitchPrimitive.Root>
    </div>
  );
}

interface CheckboxFieldProps {
  id?: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  error?: string;
  disabled?: boolean;
}

export function CheckboxField({
  id,
  label,
  checked,
  onCheckedChange,
  error,
  disabled,
}: CheckboxFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label className="inline-flex items-start gap-3 cursor-pointer select-none min-h-[44px] py-2">
        <CheckboxPrimitive.Root
          id={id}
          checked={checked}
          onCheckedChange={(v) => onCheckedChange(Boolean(v))}
          disabled={disabled}
          className={cn(
            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-[1.5px] transition-colors',
            checked
              ? 'bg-[var(--rahi-action-primary)] border-[var(--rahi-action-primary)] text-white'
              : 'border-[var(--rahi-input-border)] bg-[var(--rahi-canvas)]',
          )}
        >
          <CheckboxPrimitive.Indicator>
            <Check className="h-3.5 w-3.5" weight="bold" />
          </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
        <span className="type-body text-[var(--rahi-fg)]">{label}</span>
      </label>
      {error && (
        <span role="alert" className="type-caption text-[var(--rahi-error-fg)]">
          {error}
        </span>
      )}
    </div>
  );
}

interface RadioOption {
  value: string;
  label: string;
  description?: string;
}

export function RadioCards({
  value,
  onValueChange,
  options,
  ariaLabel,
}: {
  value: string;
  onValueChange: (val: string) => void;
  options: RadioOption[];
  ariaLabel: string;
}) {
  return (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={onValueChange}
      aria-label={ariaLabel}
      className="flex flex-col gap-2.5"
    >
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <RadioGroupPrimitive.Item
            key={opt.value}
            value={opt.value}
            className={cn(
              'flex items-start gap-3 rounded-[var(--rahi-radius-card)] border p-3.5 text-left transition-colors cursor-pointer min-h-[44px]',
              selected
                ? 'border-[var(--rahi-action-primary)] bg-[var(--rahi-surface-alt)]'
                : 'border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] hover:bg-[var(--rahi-surface)]',
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                selected
                  ? 'border-[var(--rahi-action-primary)]'
                  : 'border-[var(--rahi-border-strong)]',
              )}
            >
              <RadioGroupPrimitive.Indicator className="h-2.5 w-2.5 rounded-full bg-[var(--rahi-action-primary)]" />
            </span>
            <span className="flex flex-col">
              <span className="type-body font-semibold text-[var(--rahi-fg)]">{opt.label}</span>
              {opt.description && (
                <span className="type-caption text-[var(--rahi-fg-muted)]">{opt.description}</span>
              )}
            </span>
          </RadioGroupPrimitive.Item>
        );
      })}
    </RadioGroupPrimitive.Root>
  );
}

export function SelectField({
  label,
  value,
  onValueChange,
  options,
  placeholder = 'Select…',
}: {
  label?: string;
  value: string;
  onValueChange: (val: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
}) {
  const { portalContainer } = useMobileFrame();

  return (
    <div className="flex flex-col gap-2 w-full">
      {label && <span className="type-label text-[var(--rahi-fg)]">{label}</span>}
      <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
        <SelectPrimitive.Trigger className="inline-flex min-h-[54px] w-full items-center justify-between rounded-[12px] border-[1.5px] border-[var(--rahi-input-border)] bg-[var(--rahi-surface-elevated)] px-4 py-3 text-[16px] leading-[24px] font-medium text-[var(--rahi-fg)] hover:border-[var(--rahi-input-border-hover)] focus:border-[var(--rahi-input-border-focus)] focus:outline-none cursor-pointer">
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon>
            <CaretDown className="h-5 w-5 text-[var(--rahi-fg-muted)]" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal container={portalContainer ?? undefined}>
          <SelectPrimitive.Content className="z-50 overflow-hidden rounded-[12px] border-[1.5px] border-[var(--rahi-input-border)] bg-[var(--rahi-surface-elevated)] shadow-[var(--rahi-shadow-md)]">
            <SelectPrimitive.Viewport className="p-1.5">
              {options.map((opt) => (
                <SelectPrimitive.Item
                  key={opt.value}
                  value={opt.value}
                  className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg px-3.5 py-2.5 text-[16px] font-medium text-[var(--rahi-fg)] outline-none data-[highlighted]:bg-[var(--rahi-surface-alt)]"
                >
                  <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator>
                    <Check className="h-5 w-5 text-[var(--rahi-action-primary)]" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}

export function SliderField({
  label,
  value,
  onValueChange,
  min,
  max,
  step = 1,
  unitLabel,
}: {
  label: string;
  value: number;
  onValueChange: (val: number) => void;
  min: number;
  max: number;
  step?: number;
  unitLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-2.5 py-1">
      <div className="flex items-center justify-between">
        <span className="type-caption font-semibold text-[var(--rahi-fg)]">{label}</span>
        <span className="type-caption font-semibold text-[var(--rahi-action-primary)]">
          {value}
          {unitLabel ? ` ${unitLabel}` : ''}
        </span>
      </div>
      <SliderPrimitive.Root
        value={[value]}
        onValueChange={(vals) => onValueChange(vals[0] ?? min)}
        min={min}
        max={max}
        step={step}
        aria-label={label}
        className="relative flex h-6 w-full touch-none select-none items-center"
      >
        <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-[var(--rahi-border)]">
          <SliderPrimitive.Range className="absolute h-full bg-[var(--rahi-action-primary)]" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb className="block h-5 w-5 rounded-full border-2 border-[var(--rahi-action-primary)] bg-[var(--rahi-surface-elevated)] shadow cursor-grab" />
      </SliderPrimitive.Root>
    </div>
  );
}

export function FilterChip({
  label,
  selected,
  onClick,
  icon,
  activeClassName,
}: {
  label: string;
  selected?: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  activeClassName?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-[8px] px-3 py-1.5 text-[14px] font-medium transition-colors cursor-pointer shrink-0',
        selected
          ? activeClassName ?? 'bg-[#EFF6FF] font-semibold text-[#1E3A8A] border-b-2 border-[#1E3A8A]'
          : 'bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg-muted)] shadow-[0_1px_4px_rgba(15,23,42,0.06)] hover:text-[var(--rahi-fg)]',
      )}
    >
      {icon}
      {label}
    </button>
  );
}
