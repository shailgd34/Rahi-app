import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { OtpInput } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

interface OtpVerificationStepProps {
  channel: 'sms' | 'email';
  maskedTarget: string;
  otpValue: string;
  onOtpChange: (value: string) => void;
  otpError?: string;
  loading?: boolean;
  resending?: boolean;
  submitLabel?: string;
  idPrefix?: string;
  onSubmit: (e: React.FormEvent) => void;
  onResend: () => Promise<void> | void;
  onChangeDestination: () => void;
}

export function OtpVerificationStep({
  channel,
  maskedTarget,
  otpValue,
  onOtpChange,
  otpError,
  loading = false,
  resending = false,
  submitLabel = 'Verify & Continue',
  idPrefix = 'rahi-otp',
  onSubmit,
  onResend,
  onChangeDestination,
}: OtpVerificationStepProps) {
  const [countdown, setCountdown] = useState(30);
  const isDev = Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  // Best-effort WebOTP auto-read when supported by browser & SMS transport
  useEffect(() => {
    if (channel !== 'sms' || typeof navigator === 'undefined' || !('OTPCredential' in window)) {
      return;
    }
    const controller = new AbortController();
    const creds = navigator.credentials as CredentialsContainer & {
      get: (opts: unknown) => Promise<{ code?: string } | null>;
    };
    creds
      .get({
        otp: { transport: ['sms'] },
        signal: controller.signal,
      })
      .then((res) => {
        if (res?.code && /^\d{6}$/.test(res.code)) {
          onOtpChange(res.code);
        }
      })
      .catch(() => {
        // Silent fallback to manual entry/paste
      });
    return () => controller.abort();
  }, [channel, onOtpChange]);

  const handleResendClick = async () => {
    if (countdown > 0 || resending) return;
    await onResend();
    setCountdown(30);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-[20px] leading-[26px] font-semibold text-[var(--rahi-fg)]">
          {channel === 'email' ? 'Verify your email address' : 'Verify your mobile number'}
        </h2>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-[var(--rahi-fg-muted)]">
          <span>
            Code sent to <strong className="font-semibold text-[var(--rahi-fg)]">{maskedTarget}</strong>
          </span>
          <button
            type="button"
            onClick={onChangeDestination}
            className="font-semibold text-[#1E3A8A] dark:text-[#93C5FD] hover:underline cursor-pointer"
          >
            Change
          </button>
        </div>
      </div>

      <OtpInput
        value={otpValue}
        onChange={onOtpChange}
        error={otpError}
        idPrefix={idPrefix}
        autoFocusFirst
      />

      <div className="flex items-center justify-between gap-2 text-[13.5px]">
        <button
          type="button"
          disabled={countdown > 0 || resending}
          onClick={() => void handleResendClick()}
          className={cn(
            'font-semibold transition-opacity',
            countdown > 0 || resending
              ? 'text-[var(--rahi-fg-subtle)] cursor-not-allowed'
              : 'text-[#1E3A8A] dark:text-[#93C5FD] hover:underline cursor-pointer',
          )}
        >
          {resending
            ? 'Sending…'
            : countdown > 0
              ? `Resend code in ${countdown}s`
              : 'Resend code'}
        </button>

        {isDev && (
          <span className="text-[12px] text-[var(--rahi-fg-muted)]">
            Simulated OTP: 123456
          </span>
        )}
      </div>

      <Button
        type="submit"
        fullWidth
        size="lg"
        loading={loading}
        className="min-h-[50px]"
      >
        {submitLabel}
      </Button>
    </form>
  );
}
