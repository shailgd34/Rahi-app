import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { CheckCircle, Eye, EyeSlash, MagnifyingGlass, WarningCircle, X } from '@phosphor-icons/react';
import { cn } from '@/utils/cn';
import { COUNTRY_CODES } from './countryCodes';

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  success?: string;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  (
    {
      label,
      helperText,
      error,
      success,
      leftAdornment,
      rightAdornment,
      className,
      id,
      disabled,
      readOnly,
      ...props
    },
    ref,
  ) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const msgId = `${inputId}-msg`;

    return (
      <div className="flex flex-col gap-2 w-full">
        {label && (
          <label htmlFor={inputId} className="type-label text-[var(--rahi-fg)]">
            {label}
          </label>
        )}
        <div
          className={cn(
            'flex items-center gap-3 min-h-[54px] rounded-[12px] border-[1.5px] px-4 transition-colors duration-[var(--rahi-motion-micro)]',
            disabled
              ? 'bg-[var(--rahi-disabled-bg)] border-[var(--rahi-disabled-border)] text-[var(--rahi-disabled-fg)] cursor-not-allowed'
              : readOnly
                ? 'bg-[var(--rahi-surface)] border-[var(--rahi-input-border)] text-[var(--rahi-fg)]'
                : error
                  ? 'bg-[var(--rahi-surface-elevated)] border-[var(--rahi-error)] focus-within:border-[var(--rahi-error)] focus-within:ring-2 focus-within:ring-[var(--rahi-error)]/15'
                  : success
                    ? 'bg-[var(--rahi-surface-elevated)] border-[var(--rahi-success)] focus-within:border-[var(--rahi-success)] focus-within:ring-2 focus-within:ring-[var(--rahi-success)]/15'
                    : 'bg-[var(--rahi-surface-elevated)] border-[var(--rahi-input-border)] hover:border-[var(--rahi-input-border-hover)] focus-within:border-[var(--rahi-input-border-focus)] focus-within:ring-2 focus-within:ring-[var(--rahi-input-border-focus)]/20',
          )}
        >
          {leftAdornment && (
            <span className="flex items-center text-[var(--rahi-fg-muted)] shrink-0 [&>svg]:h-5 [&>svg]:w-5">
              {leftAdornment}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error || helperText || success ? msgId : undefined}
            className={cn(
              'w-full bg-transparent py-3 text-[16px] leading-[24px] font-normal text-[var(--rahi-fg)] placeholder:text-[16px] placeholder:font-normal placeholder:text-[var(--rahi-fg-subtle)] focus:outline-none disabled:cursor-not-allowed disabled:text-[var(--rahi-disabled-fg)] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none',
              className,
            )}
            {...props}
          />
          {rightAdornment ? (
            <span className="flex items-center text-[var(--rahi-fg-muted)] shrink-0 [&>svg]:h-5 [&>svg]:w-5">
              {rightAdornment}
            </span>
          ) : error ? (
            <WarningCircle className="h-5 w-5 text-[var(--rahi-error)] shrink-0" weight="fill" aria-hidden="true" />
          ) : success ? (
            <CheckCircle className="h-5 w-5 text-[var(--rahi-success)] shrink-0" weight="fill" aria-hidden="true" />
          ) : null}
        </div>
        {(error || success || helperText) && (
          <p
            id={msgId}
            role={error ? 'alert' : undefined}
            className={cn(
              'type-helper',
              error
                ? 'text-[var(--rahi-error-fg)] font-medium'
                : success
                  ? 'text-[var(--rahi-success-fg)] font-medium'
                  : 'text-[var(--rahi-fg-muted)]',
            )}
          >
            {error || success || helperText}
          </p>
        )}
      </div>
    );
  },
);
TextField.displayName = 'TextField';

export const PasswordField = forwardRef<HTMLInputElement, Omit<TextFieldProps, 'type'>>(
  (props, ref) => {
    const [visible, setVisible] = useState(false);
    return (
      <TextField
        ref={ref}
        type={visible ? 'text' : 'password'}
        rightAdornment={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className="inline-flex h-10 w-10 -mr-1 items-center justify-center rounded-[10px] text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)] hover:text-[var(--rahi-fg)] cursor-pointer"
          >
            {visible ? <EyeSlash className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        }
        {...props}
      />
    );
  },
);
PasswordField.displayName = 'PasswordField';

export interface PhoneFieldProps extends Omit<TextFieldProps, 'type'> {
  countryCode: string;
  onCountryCodeChange: (code: string) => void;
}

export const PhoneField = forwardRef<HTMLInputElement, PhoneFieldProps>(
  ({ countryCode, onCountryCodeChange, ...props }, ref) => {
    return (
      <TextField
        ref={ref}
        type="tel"
        inputMode="numeric"
        maxLength={10}
        leftAdornment={
          <select
            aria-label="Country dialing code"
            value={countryCode}
            onChange={(e) => onCountryCodeChange(e.target.value)}
            className="bg-transparent pr-2.5 text-[16px] font-semibold text-[var(--rahi-fg)] focus:outline-none cursor-pointer border-r-[1.5px] border-[var(--rahi-border-strong)]"
          >
            {COUNTRY_CODES.map((c) => (
              <option key={c.code} value={c.code} disabled={!c.supported}>
                {c.dial}
              </option>
            ))}
          </select>
        }
        {...props}
      />
    );
  },
);
PhoneField.displayName = 'PhoneField';

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  onClear?: () => void;
  rightActions?: React.ReactNode;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ value, onClear, rightActions, className, ...props }, ref) => {
    const hasValue = typeof value === 'string' && value.length > 0;
    return (
      <div className="flex items-center gap-3 min-h-[52px] rounded-[12px] border-[1.5px] border-[var(--rahi-input-border)] bg-[var(--rahi-surface-elevated)] px-4 hover:border-[var(--rahi-input-border-hover)] focus-within:border-[var(--rahi-input-border-focus)] focus-within:ring-2 focus-within:ring-[var(--rahi-input-border-focus)]/20 transition-colors">
        <MagnifyingGlass className="h-5 w-5 text-[var(--rahi-fg-muted)] shrink-0" aria-hidden="true" />
        <input
          ref={ref}
          type="search"
          value={value}
          className={cn(
            'w-full bg-transparent py-2.5 text-[16px] leading-[24px] font-normal text-[var(--rahi-fg)] placeholder:text-[16px] placeholder:font-normal placeholder:text-[var(--rahi-fg-subtle)] focus:outline-none',
            className,
          )}
          {...props}
        />
        {hasValue && onClear && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {rightActions}
      </div>
    );
  },
);
SearchInput.displayName = 'SearchInput';

export interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  ({ label, helperText, error, className, id, disabled, readOnly, ...props }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const msgId = `${inputId}-msg`;
    return (
      <div className="flex flex-col gap-2 w-full">
        {label && (
          <label htmlFor={inputId} className="type-label text-[var(--rahi-fg)]">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || helperText ? msgId : undefined}
          className={cn(
            'min-h-[68px] w-full resize-none rounded-[12px] border-[1.5px] px-4 py-2.5 text-[16px] leading-[24px] font-normal text-[var(--rahi-fg)] placeholder:text-[16px] placeholder:font-normal placeholder:text-[var(--rahi-fg-subtle)] focus:outline-none transition-colors [field-sizing:content]',
            disabled
              ? 'bg-[var(--rahi-disabled-bg)] border-[var(--rahi-disabled-border)] text-[var(--rahi-disabled-fg)] cursor-not-allowed'
              : readOnly
                ? 'bg-[var(--rahi-surface)] border-[var(--rahi-input-border)]'
                : error
                  ? 'bg-[var(--rahi-surface-elevated)] border-[var(--rahi-error)] focus:border-[var(--rahi-error)] focus:ring-2 focus:ring-[var(--rahi-error)]/15'
                  : 'bg-[var(--rahi-surface-elevated)] border-[var(--rahi-input-border)] hover:border-[var(--rahi-input-border-hover)] focus:border-[var(--rahi-input-border-focus)] focus:ring-2 focus:ring-[var(--rahi-input-border-focus)]/20',
            className,
          )}
          {...props}
        />
        {(error || helperText) && (
          <p
            id={msgId}
            role={error ? 'alert' : undefined}
            className={cn(
              'type-helper',
              error ? 'text-[var(--rahi-error-fg)] font-medium' : 'text-[var(--rahi-fg-muted)]',
            )}
          >
            {error || helperText}
          </p>
        )}
      </div>
    );
  },
);
TextAreaField.displayName = 'TextAreaField';

interface OtpInputProps {
  value: string;
  onChange: (val: string) => void;
  error?: string;
  length?: number;
  autoFocusFirst?: boolean;
  idPrefix?: string;
}

export function OtpInput({
  value,
  onChange,
  error,
  length = 6,
  autoFocusFirst = true,
  idPrefix = 'rahi-otp',
}: OtpInputProps) {
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? '');

  const focusBox = (index: number) => {
    const el = document.getElementById(`${idPrefix}-${index}`);
    if (el instanceof HTMLInputElement) {
      el.focus();
      el.select();
    }
  };

  const handleDigitChange = (idx: number, char: string) => {
    const cleaned = char.replace(/\D/g, '');
    if (!cleaned) {
      const next = digits.map((d, i) => (i === idx ? '' : d)).join('');
      onChange(next);
      return;
    }
    if (cleaned.length >= length) {
      const sliced = cleaned.slice(0, length);
      onChange(sliced);
      focusBox(length - 1);
      return;
    }
    const single = cleaned.length > 1 ? cleaned.slice(-1) : cleaned;
    const next = digits.map((d, i) => (i === idx ? single : d)).join('');
    onChange(next);
    if (idx + 1 < length) {
      focusBox(idx + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();
    const sliced = pasted.slice(0, length);
    onChange(sliced);
    focusBox(Math.min(sliced.length - 1, length - 1));
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      focusBox(idx - 1);
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      focusBox(idx - 1);
    } else if (e.key === 'ArrowRight' && idx + 1 < length) {
      focusBox(idx + 1);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2" role="group" aria-label="6-digit verification code">
        {digits.map((digit, idx) => (
          <input
            key={idx}
            id={`${idPrefix}-${idx}`}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            autoFocus={autoFocusFirst && idx === 0}
            maxLength={length}
            aria-label={`Digit ${idx + 1}`}
            value={digit}
            onChange={(e) => handleDigitChange(idx, e.target.value)}
            onPaste={handlePaste}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className={cn(
              'h-[54px] w-12 rounded-[12px] border-[1.5px] text-center text-[18px] font-bold bg-[var(--rahi-canvas)] text-[var(--rahi-fg)] transition-colors focus:outline-none',
              error
                ? 'border-[var(--rahi-error)] focus:border-[var(--rahi-error)] focus:ring-2 focus:ring-[var(--rahi-error)]/15'
                : 'border-[var(--rahi-input-border)] hover:border-[var(--rahi-input-border-hover)] focus:border-[var(--rahi-input-border-focus)] focus:ring-2 focus:ring-[var(--rahi-input-border-focus)]/20',
            )}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="type-helper font-medium text-[var(--rahi-error-fg)]">
          {error}
        </p>
      )}
    </div>
  );
}
