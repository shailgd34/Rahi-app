import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import passwordResetLockAnim from '@/assets/animations/password-reset-lock.json';
import passwordResetSuccessAnim from '@/assets/animations/password-reset-success.json';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { LottieAnimation } from '@/components/shared/LottieAnimation';
import { Button } from '@/components/ui/Button';
import { OtpInput, PasswordField, PhoneField, TextField } from '@/components/ui/Input';
import { CheckboxField } from '@/components/ui/Controls';
import { ErrorState } from '@/components/ui/Feedback';
import { isProfileComplete } from './profileCompleteness';
import { cn } from '@/utils/cn';

type AuthView = 'signin' | 'signup' | 'otp' | 'forgot' | 'reset' | 'reset_success';
type SignInMethod = 'phone' | 'email';

function SocialButtons({
  loading,
  onSocialSignIn,
}: {
  loading: boolean;
  onSocialSignIn: (provider: 'google' | 'apple' | 'facebook') => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--rahi-border)]" />
        <span className="whitespace-nowrap type-caption text-[var(--rahi-fg-muted)]">
          or continue with
        </span>
        <div className="h-px flex-1 bg-[var(--rahi-border)]" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={() => onSocialSignIn('google')}
          aria-label="Continue with Google"
          title="Continue with Google"
          className="flex min-h-[52px] items-center justify-center rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] text-[var(--rahi-fg)] hover:border-[var(--rahi-border-strong)] hover:bg-[var(--rahi-surface)] transition-colors cursor-pointer disabled:opacity-50"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.27-2.09 3.58-5.17 3.58-8.84Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1Z" />
            <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.87 8.87 4.76 12 4.76Z" />
          </svg>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => onSocialSignIn('apple')}
          aria-label="Continue with Apple"
          title="Continue with Apple"
          className="flex min-h-[52px] items-center justify-center rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] text-[var(--rahi-fg)] hover:border-[var(--rahi-border-strong)] hover:bg-[var(--rahi-surface)] transition-colors cursor-pointer disabled:opacity-50"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M16.37 1.62c0 1.14-.42 2.2-1.14 3.01-.77.87-1.93 1.49-3.09 1.4-.15-1.1.38-2.25 1.09-3.02.77-.85 2.04-1.46 3.14-1.39Zm3.66 15.65c-.55 1.23-.82 1.78-1.53 2.86-1 1.5-2.41 3.37-4.14 3.39-1.54.02-1.94-.99-4.03-.98-2.09.01-2.53 1-4.07.98-1.74-.02-3.07-1.7-4.07-3.2C-.61 16.06-.89 11.2 1.2 8.11c1.48-2.18 3.82-3.46 6.02-3.46 2.25 0 3.67 1.22 5.53 1.22 1.8 0 2.9-1.22 5.51-1.22 1.96 0 4.03 1.07 5.51 2.92-4.84 2.65-4.05 9.57.26 9.7Z" />
          </svg>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => onSocialSignIn('facebook')}
          aria-label="Continue with Facebook"
          title="Continue with Facebook"
          className="flex min-h-[52px] items-center justify-center rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-canvas)] text-[var(--rahi-fg)] hover:border-[var(--rahi-border-strong)] hover:bg-[var(--rahi-surface)] transition-colors cursor-pointer disabled:opacity-50"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#1877F2" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
            <path fill="#FFFFFF" d="M16.671 15.543l.532-3.47h-3.328v-2.25c0-.949.465-1.874 1.956-1.874h1.514V4.996s-1.374-.235-2.686-.235c-2.741 0-4.533 1.662-4.533 4.669v2.643H7.078v3.47h3.047v8.385a12.1 12.1 0 0 0 3.75 0v-8.385h2.796Z" />
          </svg>
        </button>
      </div>
    </div>
  );
}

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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const setUser = useAuthStore((s) => s.setUser);
  const intendedRole = useAuthStore((s) => s.intendedRole);
  const intendedDestination = useAuthStore((s) => s.intendedDestination);
  const setIntendedDestination = useAuthStore((s) => s.setIntendedDestination);
  const addToast = useUIStore((s) => s.addToast);

  const [view, setView] = useState<AuthView>(exportView ?? 'signin');
  const [method, setMethod] = useState<SignInMethod>(exportMethod ?? 'phone');
  const [countryCode, setCountryCode] = useState('IN');
  const [pendingTarget, setPendingTarget] = useState<{
    phone?: string;
    email?: string;
    name?: string;
    isNewAccount?: boolean;
    forReset?: boolean;
  }>(() => ({
    phone: exportPhone || undefined,
    email: exportEmail || undefined,
  }));
  const [otpValue, setOtpValue] = useState(exportOtp);
  const [otpError, setOtpError] = useState<string | undefined>(exportOtpError);
  const [authError, setAuthError] = useState<string | null>(exportAuthError);
  const [loading, setLoading] = useState(false);

  const phoneForm = useForm<{ countryCode: string; phone: string }>({
    defaultValues: { countryCode: 'IN', phone: exportPhone },
  });

  const emailForm = useForm<{ email: string; password: string }>({
    defaultValues: { email: exportEmail, password: '' },
  });

  const registerForm = useForm<{
    name: string;
    phone: string;
    email: string;
    password: string;
    acceptTerms: boolean;
  }>({
    defaultValues: { name: '', phone: '', email: '', password: '', acceptTerms: true },
  });

  const resetForm = useForm<{ password: string; confirmPassword: string }>({
    defaultValues: { password: '', confirmPassword: '' },
  });

  const navigateAfterAuth = async (user: Awaited<ReturnType<typeof rahiService.signInWithPhoneOrEmail>>) => {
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
    const fallbackTarget =
      resolvedUser.activeRole === 'provider' ? '/provider' : '/app';
    const destination = savedTarget || fallbackTarget;

    if (!isProfileComplete(resolvedUser)) {
      setIntendedDestination(destination);
      navigate('/complete-profile', { replace: true });
      return;
    }

    setIntendedDestination(null);
    navigate(destination, { replace: true });
  };

  const completeSignIn = async (params: {
    phone?: string;
    email?: string;
    name?: string;
    isNewAccount?: boolean;
  }) => {
    const user = await rahiService.signInWithPhoneOrEmail(params);
    addToast({ title: `Welcome, ${user.name}`, variant: 'success' });
    await navigateAfterAuth(user);
  };

  const handleSocialSignIn = async (provider: 'google' | 'apple' | 'facebook') => {
    setAuthError(null);
    setLoading(true);
    try {
      const user = await rahiService.signInWithSocial(provider);
      addToast({ title: `Signed in with ${provider}`, variant: 'success' });
      await navigateAfterAuth(user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Social sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneSubmit = phoneForm.handleSubmit(async (data) => {
    setAuthError(null);
    setLoading(true);
    try {
      const targetPhone = data.phone.trim() || '9826011223';
      await rahiService.requestOtp(targetPhone);
      setPendingTarget({ phone: targetPhone });
      setOtpValue('');
      setOtpError(undefined);
      setView('otp');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send OTP');
    } finally {
      setLoading(false);
    }
  });

  const handleEmailSubmit = emailForm.handleSubmit(async (data) => {
    setAuthError(null);
    setLoading(true);
    try {
      await completeSignIn({ email: data.email.trim() || 'demo.user@rahi.in' });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  });

  const handleRegisterSubmit = registerForm.handleSubmit(async (data) => {
    setAuthError(null);
    setLoading(true);
    try {
      const targetPhone = data.phone.trim() || '9876543210';
      await rahiService.requestOtp(targetPhone);
      setPendingTarget({
        phone: targetPhone,
        email: data.email.trim() || undefined,
        name: data.name.trim() || 'Rahi Member',
        isNewAccount: true,
      });
      setOtpValue('');
      setOtpError(undefined);
      setView('otp');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Registration error');
    } finally {
      setLoading(false);
    }
  });

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(undefined);
    setLoading(true);
    try {
      if (pendingTarget.forReset) {
        setView('reset');
        return;
      }
      await completeSignIn(pendingTarget);
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main id="main-content" className="mx-auto flex min-h-full max-w-md flex-col justify-between px-5 py-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          {view !== 'signin' ? (
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setView('signin');
              }}
              aria-label="Back to sign in"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--rahi-border)] hover:bg-[var(--rahi-surface)] cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <BrandLogo variant="horizontal" showTagline size="md" />
          )}

          <Link
            to="/language"
            className="rounded-[var(--rahi-radius-pill)] border border-[var(--rahi-border)] px-3 py-1.5 type-caption font-semibold text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)]"
          >
            EN / हिन्दी
          </Link>
        </div>

        {authError && <ErrorState description={authError} />}

        {/* SIGN IN */}
        {view === 'signin' && (
          <div className="space-y-5">
            <div>
              <h1 className="type-h1 text-[var(--rahi-fg)]">{t('auth.signInTitle')}</h1>
              <p className="mt-2 type-body text-[var(--rahi-fg-muted)]">
                Use your mobile number or email to continue.
              </p>
            </div>

            {/* Clean Mobile OTP / Email Toggle */}
            <div className="grid grid-cols-2 rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-1">
              <button
                type="button"
                onClick={() => setMethod('phone')}
                className={cn(
                  'min-h-[42px] rounded-[9px] text-[14px] font-semibold transition-all cursor-pointer',
                  method === 'phone'
                    ? 'bg-[var(--rahi-canvas)] text-[var(--rahi-action-primary)] shadow-xs'
                    : 'text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
                )}
              >
                Mobile OTP
              </button>
              <button
                type="button"
                onClick={() => setMethod('email')}
                className={cn(
                  'min-h-[42px] rounded-[9px] text-[14px] font-semibold transition-all cursor-pointer',
                  method === 'email'
                    ? 'bg-[var(--rahi-canvas)] text-[var(--rahi-action-primary)] shadow-xs'
                    : 'text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
                )}
              >
                Email
              </button>
            </div>

            {method === 'phone' ? (
              <form onSubmit={handlePhoneSubmit} className="space-y-5">
                <PhoneField
                  label={t('auth.phoneLabel')}
                  placeholder={t('auth.phonePlaceholder')}
                  countryCode={countryCode}
                  onCountryCodeChange={setCountryCode}
                  {...phoneForm.register('phone')}
                />
                <Button type="submit" fullWidth size="lg" loading={loading}>
                  {t('auth.sendOtp')}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleEmailSubmit} className="space-y-5">
                <TextField
                  label={t('auth.emailLabel')}
                  type="text"
                  placeholder={t('auth.emailPlaceholder')}
                  {...emailForm.register('email')}
                />
                <PasswordField
                  label={t('auth.passwordLabel')}
                  placeholder="••••••"
                  {...emailForm.register('password')}
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingTarget({
                        email: emailForm.getValues('email') || '',
                        forReset: true,
                      });
                      setView('forgot');
                    }}
                    className="type-caption font-semibold text-[var(--rahi-error-fg)] transition-opacity hover:opacity-75 cursor-pointer"
                  >
                    {t('auth.forgotPassword')}
                  </button>
                </div>
                <Button type="submit" fullWidth size="lg" loading={loading}>
                  Sign in
                </Button>
              </form>
            )}

            <SocialButtons loading={loading} onSocialSignIn={handleSocialSignIn} />

            <p className="text-center type-body text-[var(--rahi-fg-muted)]">
              New to Rahi?{' '}
              <button
                type="button"
                onClick={() => setView('signup')}
                className="font-semibold text-[var(--rahi-action-primary)] transition-opacity hover:opacity-75 cursor-pointer"
              >
                Create account
              </button>
            </p>
          </div>
        )}

        {/* SIGN UP */}
        {view === 'signup' && (
          <div className="space-y-5">
            <h1 className="type-h1 text-[var(--rahi-fg)]">{t('auth.createAccount')}</h1>
            <form onSubmit={handleRegisterSubmit} className="space-y-5">
              <TextField
                label={t('auth.nameLabel')}
                placeholder="e.g. Priya Kulkarni"
                {...registerForm.register('name')}
              />
              <PhoneField
                label={t('auth.phoneLabel')}
                placeholder="9876543210"
                countryCode={countryCode}
                onCountryCodeChange={setCountryCode}
                {...registerForm.register('phone')}
              />
              <TextField
                label={`${t('auth.emailLabel')} (Optional)`}
                type="text"
                placeholder="name@example.com"
                {...registerForm.register('email')}
              />
              <PasswordField
                label={t('auth.passwordLabel')}
                placeholder="Password"
                {...registerForm.register('password')}
              />
              <CheckboxField
                label={t('auth.termsLabel')}
                checked={registerForm.watch('acceptTerms')}
                onCheckedChange={(v) => registerForm.setValue('acceptTerms', v)}
              />
              <Button type="submit" fullWidth size="lg" loading={loading}>
                {t('auth.sendOtp')}
              </Button>
            </form>

            <SocialButtons loading={loading} onSocialSignIn={handleSocialSignIn} />

            <p className="text-center type-body text-[var(--rahi-fg-muted)]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setView('signin')}
                className="font-semibold text-[var(--rahi-action-primary)] transition-opacity hover:opacity-75 cursor-pointer"
              >
                Sign in
              </button>
            </p>
          </div>
        )}

        {/* OTP VERIFICATION */}
        {view === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <div>
              <h1 className="type-h1 text-[var(--rahi-fg)]">{t('auth.verifyOtpTitle')}</h1>
              <p className="mt-1 type-body text-[var(--rahi-fg-muted)]">
                {t('auth.verifyOtpSubtitle', {
                  target: pendingTarget.phone ? `+91 ${pendingTarget.phone}` : pendingTarget.email,
                })}
              </p>
            </div>
            <OtpInput value={otpValue} onChange={setOtpValue} error={otpError} />
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={async () => {
                  await rahiService.requestOtp(pendingTarget.phone || pendingTarget.email || 'demo');
                  setOtpError(undefined);
                  addToast({ title: 'Verification code resent', variant: 'default' });
                }}
                className="type-caption font-semibold text-[var(--rahi-action-primary)] transition-opacity hover:opacity-75 cursor-pointer"
              >
                {t('auth.resendOtp')}
              </button>
            </div>
            <Button type="submit" fullWidth size="lg" loading={loading}>
              {t('common.continue')}
            </Button>
          </form>
        )}

        {/* FORGOT PASSWORD */}
        {view === 'forgot' && (
          <div className="space-y-4">
            <LottieAnimation
              animationData={passwordResetLockAnim}
              loop
              className="mx-auto h-20 w-20"
            />
            <div className="space-y-1 text-center">
              <h1 className="type-h1 text-[var(--rahi-fg)]">{t('auth.forgotPassword')}</h1>
              <p className="type-body text-[var(--rahi-fg-muted)]">
                Enter your email or mobile number to verify with a 6-digit code.
              </p>
            </div>
            <TextField
              label="Email or Mobile Number"
              placeholder="name@example.com or 9876543210"
              value={pendingTarget.email || ''}
              onChange={(e) =>
                setPendingTarget((prev) => ({
                  ...prev,
                  email: e.target.value,
                  forReset: true,
                }))
              }
            />
            <Button
              fullWidth
              size="lg"
              onClick={async () => {
                const target = pendingTarget.email?.trim() || 'user@rahi.in';
                await rahiService.requestOtp(target);
                setPendingTarget({ email: target, forReset: true });
                setOtpValue('');
                setOtpError(undefined);
                setView('otp');
              }}
            >
              {t('auth.sendOtp')}
            </Button>
          </div>
        )}

        {/* RESET PASSWORD */}
        {view === 'reset' && (
          <form
            onSubmit={resetForm.handleSubmit(() => setView('reset_success'))}
            className="space-y-4"
          >
            <LottieAnimation
              animationData={passwordResetLockAnim}
              loop
              className="mx-auto h-20 w-20"
            />
            <h1 className="type-h1 text-center text-[var(--rahi-fg)]">{t('auth.resetPassword')}</h1>
            <PasswordField
              label="New Password"
              {...resetForm.register('password')}
            />
            <PasswordField
              label="Confirm New Password"
              {...resetForm.register('confirmPassword')}
            />
            <Button type="submit" fullWidth size="lg">
              Update Password
            </Button>
          </form>
        )}

        {/* SUCCESS SCREEN */}
        {view === 'reset_success' && (
          <div className="space-y-4 text-center py-6">
            <LottieAnimation
              animationData={passwordResetSuccessAnim}
              loop={false}
              className="mx-auto h-28 w-28"
            />
            <h1 className="type-h2 text-[var(--rahi-fg)]">Password Reset Successful</h1>
            <p className="type-body text-[var(--rahi-fg-muted)]">
              You can now sign in with your updated password.
            </p>
            <Button fullWidth size="lg" onClick={() => setView('signin')}>
              Back to Sign In
            </Button>
          </div>
        )}
      </div>

      <div className="h-4" />
    </main>
  );
}
