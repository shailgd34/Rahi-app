import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from '@phosphor-icons/react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { BottomSheet } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { OtpInput, PhoneField, TextField } from '@/components/ui/Input';
import { ErrorState } from '@/components/ui/Feedback';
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
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setStep('input');
    setOtp('');
    setError(null);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
      closeAuthSheet();
    }
  };

  const finalizeSignIn = async (params: { phone?: string; email?: string }) => {
    let user = await rahiService.signInWithPhoneOrEmail(params);

    if (intendedRole === 'provider' && user.activeRole !== 'provider') {
      user = await rahiService.updateUserProfile(user.id, {
        activeRole: 'provider',
        roles: user.roles.includes('provider') ? user.roles : [...user.roles, 'provider'],
      });
    } else if (intendedRole === 'customer' && user.activeRole !== 'customer') {
      user = await rahiService.updateUserProfile(user.id, { activeRole: 'customer' });
    }

    setUser(user);
    addToast({ title: `Welcome, ${user.name}`, variant: 'success' });

    const target =
      authReturnTo ||
      intendedDestination ||
      (user.activeRole === 'provider' ? '/provider' : '/app');

    resetForm();
    closeAuthSheet();

    if (!isProfileComplete(user)) {
      setIntendedDestination(target);
      navigate('/complete-profile', { replace: true });
      return;
    }

    setIntendedDestination(null);
    navigate(target);
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const target =
      method === 'phone'
        ? phone.trim() || '9826011223'
        : email.trim() || 'demo.user@rahi.in';

    if (method === 'phone' && !phone.trim()) {
      setPhone(target);
    } else if (method === 'email' && !email.trim()) {
      setEmail(target);
    }

    setLoading(true);
    try {
      await rahiService.requestOtp(target);
      setOtp('');
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const target =
      method === 'phone'
        ? phone.trim() || '9826011223'
        : email.trim() || 'demo.user@rahi.in';

    setLoading(true);
    try {
      await finalizeSignIn(method === 'phone' ? { phone: target } : { email: target });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet
      open={authSheetOpen}
      onOpenChange={handleOpenChange}
      title="Continue with Raahi"
      description={
        authSheetReason ||
        'Sign in or create an account to view complete details and access all services.'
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
                      ? 'bg-[var(--rahi-surface-elevated)] text-[var(--rahi-action-primary)] shadow-xs'
                      : 'text-[var(--rahi-fg-muted)]',
                  )}
                >
                  {m === 'phone' ? 'Mobile OTP' : 'Email'}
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
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
              />
            ) : (
              <TextField
                label="Email Address"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            )}

            <Button type="submit" fullWidth size="lg" loading={loading} className="h-[52px]">
              Send 6-digit OTP
            </Button>

            <div className="flex items-center justify-center gap-1.5 text-[12.5px] text-[var(--rahi-fg-muted)]">
              <ShieldCheck className="h-4 w-4 text-[var(--rahi-action-primary)]" weight="fill" />
              <span>Demo OTP: 123456 • Existing or new accounts supported</span>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setStep('input');
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--rahi-action-primary)] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" weight="bold" />
                Change {method === 'phone' ? 'number' : 'email'}
              </button>
              <span className="text-[12.5px] text-[var(--rahi-fg-muted)]">
                Sent to {method === 'phone' ? phone : email}
              </span>
            </div>

            <div>
              <p className="mb-2 text-[14px] font-semibold text-[var(--rahi-fg)]">
                Enter verification code
              </p>
              <OtpInput
                value={otp}
                onChange={(val) => {
                  setOtp(val);
                  setError(null);
                }}
              />
              <p className="mt-1.5 text-[12.5px] text-[var(--rahi-fg-muted)]">
                Use 123456 for demo verification
              </p>
            </div>

            <Button type="submit" fullWidth size="lg" loading={loading} className="h-[52px]">
              Verify &amp; Continue
            </Button>
          </form>
        )}
      </div>
    </BottomSheet>
  );
}
