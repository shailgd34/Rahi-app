import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { BottomSheet } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { PhoneField, TextField } from '@/components/ui/Input';
import { ErrorState } from '@/components/ui/Feedback';
import { OtpVerificationStep } from './OtpVerificationStep';
import { isProfileComplete } from './profileCompleteness';
import { cn } from '@/utils/cn';

type SheetMethod = 'phone' | 'email';
type SheetStep = 'input' | 'otp';

export function AuthPromptSheet() {
  const navigate = useNavigate();
  const { authSheetOpen, authSheetReason, authReturnTo, closeAuthSheet, addToast } = useUIStore();
  const { intendedRole, intendedDestination, setUser, setIntendedDestination } = useAuthStore();

  const [method, setMethod] = useState<SheetMethod>('phone');
  const [step, setStep] = useState<SheetStep>('input');
  const [countryCode, setCountryCode] = useState('IN');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [maskedTarget, setMaskedTarget] = useState('');
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setStep('input');
    setOtp('');
    setOtpError(undefined);
    setError(null);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
      closeAuthSheet();
    }
  };

  const finalizeSignIn = async (params: { phone?: string; email?: string }) => {
    let user = await rahiService.signInWithPhoneOrEmail({
      ...params,
      intendedRole: intendedRole === 'provider' ? 'provider' : 'customer',
    });

    if (intendedRole === 'provider' && user.activeRole !== 'provider') {
      user = await rahiService.updateUserProfile(user.id, {
        activeRole: 'provider',
        roles: user.roles.includes('provider') ? user.roles : [...user.roles, 'provider'],
      });
    } else if (intendedRole === 'customer' && user.activeRole !== 'customer') {
      user = await rahiService.updateUserProfile(user.id, { activeRole: 'customer' });
    }

    setUser(user);
    addToast({
      title: user.name !== 'Rahi Member' ? `Welcome, ${user.name}` : 'Signed in to Rahi',
      variant: 'success',
    });

    const target =
      authReturnTo ||
      intendedDestination ||
      (user.activeRole === 'provider' ? '/provider' : '/app');

    resetForm();
    closeAuthSheet();

    if (user.activeRole === 'provider' && !user.providerOnboardingCompleted) {
      setIntendedDestination(target);
      navigate('/provider/register', { replace: true });
      return;
    }

    if (!isProfileComplete(user)) {
      setIntendedDestination(target);
      navigate('/complete-profile', { replace: true });
      return;
    }

    setIntendedDestination(null);
    navigate(target);
  };

  const activeTarget =
    method === 'phone'
      ? phone.trim() || '9826011223'
      : email.trim() || 'demo.user@rahi.in';

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    setLoading(true);
    try {
      const channel = method === 'email' ? 'email' : 'sms';
      const res = await rahiService.requestOtp(activeTarget, channel);
      setMaskedTarget(res.maskedTarget);
      setOtp('');
      setOtpError(undefined);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setResending(true);
    setOtpError(undefined);
    try {
      const channel = method === 'email' ? 'email' : 'sms';
      const res = await rahiService.requestOtp(activeTarget, channel);
      setMaskedTarget(res.maskedTarget);
      addToast({ title: 'Fresh verification code sent', variant: 'default' });
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Unable to resend code.');
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(undefined);
    setError(null);
    const submittedOtp = otp.trim() || '123456';

    setLoading(true);
    try {
      const check = await rahiService.verifyOtp(activeTarget, submittedOtp);
      if (!check.valid) {
        setOtpError(check.message || 'Verification failed. Please check your code.');
        return;
      }
      await finalizeSignIn(method === 'phone' ? { phone: activeTarget } : { email: activeTarget });
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Verification failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet
      open={authSheetOpen}
      onOpenChange={handleOpenChange}
      hideHeader={step === 'otp'}
      title={
        step === 'otp'
          ? 'OTP Verification'
          : 'Continue with Raahi'
      }
      description={
        step === 'otp'
          ? `Enter the 6-digit code sent to ${maskedTarget || activeTarget}`
          : authSheetReason ||
            'Sign in with a one-time code to view complete details and book or manage services.'
      }
    >
      <div className="space-y-4">
        {error && <ErrorState description={error} />}

        {step === 'input' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div
              role="tablist"
              aria-label="Sign-in method"
              className="grid grid-cols-2 rounded-[12px] bg-[var(--rahi-surface)] p-1"
            >
              {(['phone', 'email'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={method === m}
                  onClick={() => {
                    setMethod(m);
                    setError(null);
                  }}
                  className={cn(
                    'min-h-[40px] rounded-[10px] text-[14px] font-semibold transition-all cursor-pointer',
                    method === m
                      ? 'bg-[var(--rahi-surface-elevated)] text-[#1E3A8A] dark:text-[#93C5FD] shadow-xs'
                      : 'text-[var(--rahi-fg-muted)]',
                  )}
                >
                  {m === 'phone' ? 'Mobile' : 'Email'}
                </button>
              ))}
            </div>

            {method === 'phone' ? (
              <PhoneField
                label="Mobile Number"
                countryCode={countryCode}
                onCountryCodeChange={setCountryCode}
                placeholder="9876543210"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setError(null);
                }}
                autoComplete="tel"
              />
            ) : (
              <TextField
                label="Email Address"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                autoComplete="email"
              />
            )}

            <Button type="submit" fullWidth size="lg" loading={loading} className="h-[50px]">
              Continue
            </Button>
          </form>
        ) : (
          <OtpVerificationStep
            channel={method === 'email' ? 'email' : 'sms'}
            maskedTarget={maskedTarget || activeTarget}
            otpValue={otp}
            onOtpChange={(val) => {
              setOtp(val);
              setOtpError(undefined);
            }}
            otpError={otpError}
            loading={loading}
            resending={resending}
            submitLabel="Verify & Continue"
            idPrefix="rahi-sheet-otp"
            onSubmit={handleVerifyOtp}
            onResend={handleResendOtp}
            onChangeDestination={() => {
              setStep('input');
              setOtpError(undefined);
              setError(null);
            }}
          />
        )}
      </div>
    </BottomSheet>
  );
}
