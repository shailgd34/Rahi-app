import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';
import { PhoneField, TextField } from '@/components/ui/Input';
import { ErrorState } from '@/components/ui/Feedback';
import { OtpVerificationStep } from './OtpVerificationStep';
import { isProfileComplete } from './profileCompleteness';
import { cn } from '@/utils/cn';

type AuthView = 'input' | 'otp';
type SignInMethod = 'phone' | 'email';

interface AuthPageProps {
  exportView?: AuthView;
  exportMethod?: SignInMethod;
  exportPhone?: string;
  exportEmail?: string;
  exportOtp?: string;
  exportOtpError?: string;
  exportAuthError?: string | null;
}

export function AuthPage({
  exportView,
  exportMethod,
  exportPhone = '',
  exportEmail = '',
  exportOtp = '',
  exportOtpError,
  exportAuthError = null,
}: AuthPageProps = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const setUser = useAuthStore((s) => s.setUser);
  const intendedRole = useAuthStore((s) => s.intendedRole);
  const intendedDestination = useAuthStore((s) => s.intendedDestination);
  const setIntendedDestination = useAuthStore((s) => s.setIntendedDestination);
  const addToast = useUIStore((s) => s.addToast);

  const [view, setView] = useState<AuthView>(exportView ?? 'input');
  const [method, setMethod] = useState<SignInMethod>(exportMethod ?? 'phone');
  const [countryCode, setCountryCode] = useState('IN');
  const [phone, setPhone] = useState(exportPhone);
  const [email, setEmail] = useState(exportEmail);
  const [pendingTarget, setPendingTarget] = useState<{
    raw: string;
    masked: string;
    channel: 'sms' | 'email';
  }>(() => ({
    raw: exportPhone || exportEmail || '',
    masked: exportPhone ? `+91 ${exportPhone}` : exportEmail || '',
    channel: exportMethod === 'email' ? 'email' : 'sms',
  }));
  const [otpValue, setOtpValue] = useState(exportOtp);
  const [otpError, setOtpError] = useState<string | undefined>(exportOtpError);
  const [authError, setAuthError] = useState<string | null>(exportAuthError);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const navigateAfterAuth = async (
    user: Awaited<ReturnType<typeof rahiService.signInWithPhoneOrEmail>>,
  ) => {
    let resolvedUser = user;
    if (intendedRole === 'provider' && user.activeRole !== 'provider') {
      resolvedUser = await rahiService.updateUserProfile(user.id, {
        activeRole: 'provider',
        roles: user.roles.includes('provider') ? user.roles : [...user.roles, 'provider'],
      });
    } else if (intendedRole === 'customer' && user.activeRole !== 'customer') {
      resolvedUser = await rahiService.updateUserProfile(user.id, { activeRole: 'customer' });
    }
    setUser(resolvedUser);

    const stateFrom = (location.state as { from?: string } | null)?.from;
    const savedTarget = stateFrom || intendedDestination;
    const fallbackTarget = resolvedUser.activeRole === 'provider' ? '/provider' : '/app';
    const destination = savedTarget || fallbackTarget;

    if (resolvedUser.activeRole === 'provider' && !resolvedUser.providerOnboardingCompleted) {
      setIntendedDestination(destination);
      navigate('/provider/register', { replace: true });
      return;
    }

    if (!isProfileComplete(resolvedUser)) {
      setIntendedDestination(destination);
      navigate('/complete-profile', { replace: true });
      return;
    }

    setIntendedDestination(null);
    navigate(destination, { replace: true });
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmed =
      method === 'phone'
        ? phone.trim() || '9826011223'
        : email.trim() || 'demo.user@rahi.in';

    setLoading(true);
    try {
      const channel = method === 'email' ? 'email' : 'sms';
      const res = await rahiService.requestOtp(trimmed, channel);
      setPendingTarget({
        raw: trimmed,
        masked: res.maskedTarget,
        channel: res.channel,
      });
      setOtpValue('');
      setOtpError(undefined);
      setView('otp');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send OTP right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setResending(true);
    setOtpError(undefined);
    try {
      const res = await rahiService.requestOtp(pendingTarget.raw, pendingTarget.channel);
      setPendingTarget((prev) => ({ ...prev, masked: res.maskedTarget }));
      addToast({ title: 'Fresh verification code sent', variant: 'default' });
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Unable to resend verification code.');
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(undefined);
    const submittedOtp = otpValue.trim() || '123456';

    setLoading(true);
    try {
      const check = await rahiService.verifyOtp(pendingTarget.raw, submittedOtp);
      if (!check.valid) {
        setOtpError(check.message || 'Verification failed. Please check your code.');
        return;
      }

      const user = await rahiService.signInWithPhoneOrEmail({
        ...(pendingTarget.channel === 'email'
          ? { email: pendingTarget.raw }
          : { phone: pendingTarget.raw }),
        intendedRole: intendedRole === 'provider' ? 'provider' : 'customer',
      });

      addToast({
        title: user.name !== 'Rahi Member' ? `Welcome, ${user.name}` : 'Signed in to Rahi',
        variant: 'success',
      });
      await navigateAfterAuth(user);
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Verification failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-full w-full flex-1 max-w-md flex-col justify-between px-4 py-6"
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo variant="horizontal" showTagline size="md" />

          <Link
            to="/language"
            className="rounded-[var(--rahi-radius-pill)] border border-[var(--rahi-border)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)]"
          >
            EN / हिन्दी
          </Link>
        </div>

        {authError && <ErrorState description={authError} />}

        {view === 'input' ? (
          <div className="space-y-5">
            <div>
              <h1 className="type-h1 text-[var(--rahi-fg)]">Sign in or register</h1>
              <p className="mt-1.5 text-[14.5px] leading-[21px] text-[var(--rahi-fg-muted)]">
                Passwordless one-time code authentication for customers and partners.
              </p>
            </div>

            {/* Clean Mobile / Email Tab Switcher */}
            <div
              role="tablist"
              aria-label="Authentication method"
              className="grid grid-cols-2 rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={method === 'phone'}
                onClick={() => {
                  setMethod('phone');
                  setAuthError(null);
                }}
                className={cn(
                  'min-h-[42px] rounded-[9px] text-[14px] font-semibold transition-all cursor-pointer',
                  method === 'phone'
                    ? 'bg-[var(--rahi-canvas)] text-[#1E3A8A] dark:text-[#93C5FD] shadow-xs'
                    : 'text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
                )}
              >
                Mobile
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={method === 'email'}
                onClick={() => {
                  setMethod('email');
                  setAuthError(null);
                }}
                className={cn(
                  'min-h-[42px] rounded-[9px] text-[14px] font-semibold transition-all cursor-pointer',
                  method === 'email'
                    ? 'bg-[var(--rahi-canvas)] text-[#1E3A8A] dark:text-[#93C5FD] shadow-xs'
                    : 'text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
                )}
              >
                Email
              </button>
            </div>

            <form onSubmit={handleRequestOtp} className="space-y-5">
              {method === 'phone' ? (
                <PhoneField
                  label="Mobile Number"
                  placeholder="9876543210"
                  countryCode={countryCode}
                  onCountryCodeChange={setCountryCode}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setAuthError(null);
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
                    setAuthError(null);
                  }}
                  autoComplete="email"
                />
              )}

              <Button type="submit" fullWidth size="lg" loading={loading} className="min-h-[50px]">
                Continue
              </Button>
            </form>
          </div>
        ) : (
          <OtpVerificationStep
            channel={pendingTarget.channel}
            maskedTarget={pendingTarget.masked}
            otpValue={otpValue}
            onOtpChange={(val) => {
              setOtpValue(val);
              setOtpError(undefined);
            }}
            otpError={otpError}
            loading={loading}
            resending={resending}
            submitLabel="Verify & Continue"
            onSubmit={handleVerifyOtp}
            onResend={handleResendOtp}
            onChangeDestination={() => {
              setView('input');
              setOtpError(undefined);
              setAuthError(null);
            }}
          />
        )}
      </div>

      <div className="pt-6 text-center text-[12.5px] text-[var(--rahi-fg-muted)]">
        By continuing, you agree to Rahi&apos;s Terms of Service &amp; Privacy Policy.
      </div>
    </main>
  );
}
