import { useId } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';

interface StepperFieldProps {
  label: string;
  labelSuffix?: React.ReactNode;
  value: string;
  onChange: (nextValue: string) => void;
  min?: number;
  max?: number;
  step?: number;
  unitLabel?: string;
  error?: string;
  accent?: 'food' | 'stay' | 'ride';
}

const STEPPER_BTN_COLOR = {
  food: 'text-[#1E3A8A] hover:bg-[#EFF6FF] dark:text-blue-300',
  stay: 'text-[#BE185D] hover:bg-[#FFF1F2] dark:text-rose-300',
  ride: 'text-[#4C1D95] hover:bg-[#F5F3FF] dark:text-violet-300',
} as const;

/**
 * Compact horizontal numeric stepper with uniform right-aligned fixed width
 * and >= 44px +/- touch targets.
 */
export function StepperField({
  label,
  labelSuffix,
  value,
  onChange,
  min = 0,
  max = 9999,
  step = 1,
  unitLabel,
  error,
  accent = 'food',
}: StepperFieldProps) {
  const inputId = useId();
  const parsed = Number(value);
  const currentNum = Number.isFinite(parsed) && value.trim() !== '' ? parsed : min;
  const btnTone = STEPPER_BTN_COLOR[accent];

  const updateBy = (delta: number) => {
    const next = Math.max(min, Math.min(max, currentNum + delta));
    onChange(String(next));
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <label
            htmlFor={inputId}
            className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]"
          >
            {label}
          </label>
          {labelSuffix}
        </div>

        <div
          className={cn(
            'inline-flex w-[138px] shrink-0 items-center justify-between overflow-hidden rounded-[12px] border bg-white dark:bg-[var(--rahi-surface)]',
            error ? 'border-[#DC2626]' : 'border-[#E5E7EB] dark:border-slate-700',
          )}
        >
          <button
            type="button"
            aria-label={`Decrease ${label}`}
            disabled={currentNum <= min}
            onClick={() => updateBy(-step)}
            className={cn(
              'inline-flex h-11 w-11 shrink-0 items-center justify-center border-r border-[#E5E7EB] transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed dark:border-slate-700 dark:hover:bg-slate-800',
              btnTone,
            )}
          >
            <Minus size={16} strokeWidth={2.2} />
          </button>

          <div className="flex min-w-0 flex-1 items-center justify-center px-1">
            <input
              id={inputId}
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-full min-w-0 bg-transparent text-center text-[15px] font-semibold text-[#111827] tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none dark:text-white"
            />
            {unitLabel && (
              <span className="ml-0.5 shrink-0 text-[12px] font-medium text-[#64748B] dark:text-slate-400">
                {unitLabel}
              </span>
            )}
          </div>

          <button
            type="button"
            aria-label={`Increase ${label}`}
            disabled={currentNum >= max}
            onClick={() => updateBy(step)}
            className={cn(
              'inline-flex h-11 w-11 shrink-0 items-center justify-center border-l border-[#E5E7EB] transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed dark:border-slate-700 dark:hover:bg-slate-800',
              btnTone,
            )}
          >
            <Plus size={16} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-[12.5px] font-medium text-[#DC2626]">
          {error}
        </p>
      )}
    </div>
  );
}
