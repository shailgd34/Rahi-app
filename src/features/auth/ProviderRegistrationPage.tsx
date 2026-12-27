import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Fingerprint,
  IdCard,
  MapPin,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import type {
  IdentityVerificationState,
  Location,
  ProviderIdentityMethod,
} from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { BottomSheet } from '@/components/ui/Overlay';
import { OtpInput, PhoneField, TextField } from '@/components/ui/Input';
import { LocationPickerModal } from '@/components/shared/LocationPickerModal';
import { cn } from '@/utils/cn';

const SAMPLE_AVATARS = [
  '/assets/providers/provider-meera.jpg',
  '/assets/providers/provider-rohan.jpg',
  '/assets/providers/provider-sunita.jpg',
  '/assets/avatars/user-aarav.jpg',
];

export function ProviderRegistrationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const setUser = useAuthStore((s) => s.setUser);
  const setIntendedDestination = useAuthStore((s) => s.setIntendedDestination);
  const { currentLocation } = useLocationStore();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const addToast = useUIStore((s) => s.addToast);

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

  const initialStepParam = searchParams.get('step');
  const hasSavedStep1 = Boolean(
    currentUser?.name &&
      currentUser.name !== 'Rahi Member' &&
      currentUser.dateOfBirth &&
      currentUser.homeLocation?.label &&
      currentUser.phoneVerified &&
      currentUser.emailVerified,
  );

  const [step, setStep] = useState<'profile' | 'identity' | 'complete'>(() =>
    initialStepParam === '2' || hasSavedStep1 ? 'identity' : 'profile',
  );

  // Step 1 form fields — NEVER prefill dummy names, emails, photos, or dates
  const [fullName, setFullName] = useState(
    currentUser?.name && currentUser.name !== 'Rahi Member' ? currentUser.name : '',
  );
  const [countryCode, setCountryCode] = useState('IN');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [phoneVerified, setPhoneVerified] = useState(
    Boolean(currentUser?.phoneVerified && currentUser?.phone),
  );
  const [email, setEmail] = useState(currentUser?.email || '');
  const [emailVerified, setEmailVerified] = useState(
    Boolean(currentUser?.emailVerified && currentUser?.email),
  );
  const [dob, setDob] = useState(currentUser?.dateOfBirth || '');
  const [selectedLocation, setSelectedLocation] = useState<Location>(
    currentUser?.homeLocation || currentLocation,
  );
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl || '');
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);

  // Inline OTP verification for the secondary contact method
  const [verifyingContactField, setVerifyingContactField] = useState<'phone' | 'email' | null>(null);
  const [contactOtp, setContactOtp] = useState('');
  const [contactOtpError, setContactOtpError] = useState<string | undefined>();
  const [contactBusy, setContactBusy] = useState(false);

  // Account-linking modal/prompt if secondary contact belongs to an existing account
  const [linkPrompt, setLinkPrompt] = useState<{
    field: 'phone' | 'email';
    existingUserId: string;
    maskedTarget: string;
    value: string;
  } | null>(null);

  // Step 2 identity option — single-tap navigation, stays 'pending' in prototype mode
  const [identityMethod, setIdentityMethod] = useState<ProviderIdentityMethod>(
    provider?.identityMethod ?? 'aadhaar_prototype',
  );
  const [methodTouched, setMethodTouched] = useState(false);
  const [identityState, setIdentityState] = useState<IdentityVerificationState>(
    provider?.identityState ?? 'pending',
  );

  const [stepError, setStepError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedLocation(currentLocation);
  }, [currentLocation]);

  useEffect(() => {
    if (!provider) return;
    if (provider.identityMethod) setIdentityMethod(provider.identityMethod);
    if (provider.identityState) setIdentityState(provider.identityState);
  }, [provider]);

  const handleSendContactOtp = async (field: 'phone' | 'email') => {
    if (!currentUser) return;
    setStepError(null);
    setContactOtpError(undefined);
    const val = field === 'phone' ? phone.trim() || '9876543210' : email.trim() || 'partner@rahi.in';

    setContactBusy(true);
    try {
      const conflict = await rahiService.checkContactConflict({
        userId: currentUser.id,
        ...(field === 'phone' ? { phone: val } : { email: val }),
      });

      await rahiService.requestOtp(val, field === 'email' ? 'email' : 'sms');
      setContactOtp('');

      if (conflict.conflict && conflict.existingUserId) {
        setLinkPrompt({
          field,
          existingUserId: conflict.existingUserId,
          maskedTarget: conflict.maskedTarget || val,
          value: val,
        });
        setVerifyingContactField(null);
      } else {
        setLinkPrompt(null);
        setVerifyingContactField(field);
      }
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Unable to send OTP right now.');
    } finally {
      setContactBusy(false);
    }
  };

  const handleConfirmContactOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentUser) return;
    const field = linkPrompt ? linkPrompt.field : verifyingContactField;
    if (!field) return;

    const target = linkPrompt ? linkPrompt.value : field === 'phone' ? phone.trim() : email.trim();
    if (!/^\d{6}$/.test(contactOtp.trim())) {
      setContactOtpError('Enter the 6-digit code sent to confirm ownership.');
      return;
    }

    setContactBusy(true);
    setContactOtpError(undefined);
    try {
      const res = await rahiService.verifyOtp(target, contactOtp.trim());
      if (!res.valid) {
        setContactOtpError(res.message || 'Verification failed. Please retry.');
        return;
      }

      if (linkPrompt) {
        const linked = await rahiService.linkContactAccount({
          currentUserId: currentUser.id,
          existingUserId: linkPrompt.existingUserId,
          ...(linkPrompt.field === 'phone'
            ? { verifiedPhone: linkPrompt.value, verifiedEmail: emailVerified ? email : undefined }
            : { verifiedEmail: linkPrompt.value, verifiedPhone: phoneVerified ? phone : undefined }),
        });
        setUser(linked);
        setPhone(linked.phone || phone);
        setEmail(linked.email || email);
        setPhoneVerified(Boolean(linked.phoneVerified && linked.phone));
        setEmailVerified(Boolean(linked.emailVerified && linked.email));
        setLinkPrompt(null);
        addToast({ title: 'Existing account linked securely', variant: 'success' });
      } else {
        if (field === 'phone') setPhoneVerified(true);
        if (field === 'email') setEmailVerified(true);
        setVerifyingContactField(null);
        addToast({
          title: field === 'phone' ? 'Mobile number verified' : 'Email address verified',
          variant: 'success',
        });
      }
      setContactOtp('');
    } catch (err) {
      setContactOtpError(err instanceof Error ? err.message : 'Unable to verify code.');
    } finally {
      setContactBusy(false);
    }
  };

  const handleSaveStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setStepError(null);

    setSaving(true);
    try {
      const result = await rahiService.saveProviderOnboardingStep1(currentUser.id, {
        name: fullName.trim() || currentUser.name || 'Rahi Partner',
        phone: phone.trim() || undefined,
        phoneVerified,
        email: email.trim() || undefined,
        emailVerified,
        dateOfBirth: dob,
        homeLocation: selectedLocation,
        avatarUrl: avatarUrl || undefined,
      });
      setUser(result.user);
      await queryClient.invalidateQueries({ queryKey: ['provider-profile', result.user.id] });
      setStep('identity');
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Unable to save profile details.');
    } finally {
      setSaving(false);
    }
  };

  const handleStep2Submit = async (verifyLater: boolean) => {
    if (!currentUser) return;
    setStepError(null);
    setSaving(true);
    const outcome: IdentityVerificationState = verifyLater ? 'pending' : 'verified';
    try {
      const ensured = provider ?? (await rahiService.ensureProviderProfile(currentUser.id));
      const res = await rahiService.submitProviderIdentityVerification({
        providerId: ensured.id,
        userId: currentUser.id,
        method: identityMethod,
        simulatedOutcome: outcome,
        consentAccepted: true,
      });
      setUser(res.user);
      setIdentityState(outcome);
      queryClient.setQueryData(['provider-profile', res.user.id], res.provider);
      await queryClient.invalidateQueries({ queryKey: ['provider-profile', res.user.id] });
      setIntendedDestination(null);
      if (verifyLater) {
        addToast({
          title: 'Verification pending — create service drafts anytime',
          variant: 'default',
        });
        navigate('/provider', { replace: true });
      } else {
        addToast({
          title: 'Identity verified — ready to publish listings',
          variant: 'success',
        });
        setStep('complete');
      }
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Unable to save verification preference.');
    } finally {
      setSaving(false);
    }
  };

  const maxBirthYear = new Date().getFullYear() - 18;
  const maxDobIso = new Date(Date.now() - 18 * 365.25 * 86400 * 1000).toISOString().slice(0, 10);
  const currentStepIdx = step === 'profile' ? 1 : 2;

  if (step === 'complete') {
    const firstName =
      fullName.trim().split(/\s+/)[0] ||
      currentUser?.name?.trim().split(/\s+/)[0] ||
      'Partner';
    const isIdentityVerified =
      provider?.verificationStatus === 'approved' || identityState === 'verified';

    const burstParticles = [
      { x: -62, y: -44, color: '#10B981', size: 8, delay: 0.24 },
      { x: 64, y: -42, color: '#1E3A8A', size: 7, delay: 0.28 },
      { x: -70, y: 18, color: '#F59E0B', size: 6, delay: 0.3 },
      { x: 70, y: 16, color: '#10B981', size: 7, delay: 0.26 },
      { x: -34, y: -68, color: '#60A5FA', size: 6, delay: 0.32 },
      { x: 38, y: -66, color: '#34D399', size: 6, delay: 0.34 },
    ];

    return (
      <main
        id="main-content"
        className="mx-auto flex min-h-full w-full flex-1 max-w-md flex-col justify-between bg-[var(--rahi-canvas)] px-4 py-8"
      >
        <div className="my-auto flex flex-col items-center space-y-6 text-center">
          {/* Large ~152px Animated Celebratory Checkmark Illustration */}
          <div className="relative flex h-[152px] w-[152px] items-center justify-center">
            {burstParticles.map((p, idx) => (
              <motion.span
                key={idx}
                aria-hidden="true"
                initial={reducedMotion ? false : { opacity: 0, scale: 0, x: 0, y: 0 }}
                animate={{ opacity: [0, 1, 0], scale: [0.4, 1.15, 0.8], x: p.x, y: p.y }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { duration: 0.85, delay: p.delay, ease: [0.22, 1, 0.36, 1] }
                }
                style={{ width: p.size, height: p.size, backgroundColor: p.color }}
                className="pointer-events-none absolute rounded-full"
              />
            ))}

            <motion.div
              initial={reducedMotion ? false : { scale: 0.55, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 260, damping: 20 }
              }
              className="flex h-[132px] w-[132px] items-center justify-center rounded-full bg-[#ECFDF5] dark:bg-emerald-950/50"
            >
              <motion.div
                initial={reducedMotion ? false : { scale: 0.7 }}
                animate={{ scale: 1 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { delay: 0.1, type: 'spring', stiffness: 300, damping: 18 }
                }
                className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#15803D] shadow-[0_10px_28px_rgba(21,128,61,0.28)] dark:bg-emerald-600"
              >
                <svg viewBox="0 0 48 48" fill="none" className="h-12 w-12" aria-hidden="true">
                  <motion.path
                    d="M12.5 24.5L20.5 32.5L36 16"
                    stroke="#FFFFFF"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={reducedMotion ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { duration: 0.42, delay: 0.18, ease: [0.22, 1, 0.36, 1] }
                    }
                  />
                </svg>
              </motion.div>
            </motion.div>
          </div>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reducedMotion ? { duration: 0 } : { duration: 0.35, delay: 0.25 }
            }
            className="space-y-1.5"
          >
            <h1 className="text-[24px] leading-[32px] font-bold tracking-[-0.015em] text-[var(--rahi-fg)]">
              Welcome aboard, {firstName}!
            </h1>
            <p className="text-[15px] leading-[22px] text-[var(--rahi-fg-muted)]">
              Your Raahi partner account is ready.
            </p>
          </motion.div>

          {isIdentityVerified ? (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reducedMotion ? { duration: 0 } : { duration: 0.32, delay: 0.38 }
              }
              className="inline-flex items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2 text-[13px] font-medium text-[#15803D] dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400" aria-hidden="true" />
              <span>Identity verified · Ready to publish listings</span>
            </motion.div>
          ) : (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reducedMotion ? { duration: 0 } : { duration: 0.32, delay: 0.38 }
              }
              className="inline-flex items-center gap-2 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-[13px] font-medium text-[#92400E] dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
              <span>Account ready · Identity verification pending</span>
            </motion.div>
          )}
        </div>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reducedMotion ? { duration: 0 } : { duration: 0.3, delay: 0.45 }
          }
          className="pt-4 safe-bottom"
        >
          <Button
            fullWidth
            size="lg"
            onClick={() => navigate('/provider', { replace: true })}
            className="min-h-[52px]"
          >
            Let&apos;s Get Started
          </Button>
        </motion.div>
      </main>
    );
  }

  return (
    <main
      id="main-content"
      className="mx-auto flex min-h-full w-full flex-1 max-w-md flex-col justify-between bg-[var(--rahi-canvas)] px-4 pt-3 pb-32"
    >
      <div className="space-y-5">
        {/* Clean Header with Back Navigation + Step X of 2 Progress */}
        <header className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => {
              if (step === 'identity') {
                setStepError(null);
                setMethodTouched(false);
                setStep('profile');
              } else {
                navigate('/auth');
              }
            }}
            aria-label={step === 'identity' ? 'Back to profile details' : 'Back to sign in'}
            className="inline-flex h-10 w-10 -ml-1.5 items-center justify-center rounded-full text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <span className="text-[13px] font-semibold text-[var(--rahi-fg-muted)]">
            Step {currentStepIdx} of 2
          </span>
        </header>

        {/* 2-step Progress Indicator */}
        <div className="grid grid-cols-2 gap-1.5">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className={cn(
                'h-1.5 rounded-full transition-colors',
                idx <= currentStepIdx
                  ? 'bg-[#1E3A8A] dark:bg-[#60A5FA]'
                  : 'bg-[var(--rahi-border)]',
              )}
            />
          ))}
        </div>

        {stepError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#991B1B] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{stepError}</span>
          </div>
        )}

        {step === 'profile' ? (
          <form id="provider-step-1-form" onSubmit={handleSaveStep1} className="space-y-4">
            <h1 className="type-h1 text-[var(--rahi-fg)]">Complete your profile</h1>

            {/* Centered Circular Avatar with Camera Badge (Actions inside BottomSheet) */}
            <div className="flex justify-center pt-1 pb-2">
              <button
                type="button"
                onClick={() => setPhotoSheetOpen(true)}
                aria-label="Choose profile photo"
                className="relative flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-[var(--rahi-border)] bg-[var(--rahi-surface)] cursor-pointer group"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profile avatar"
                    className="h-full w-full rounded-full object-cover object-top"
                  />
                ) : (
                  <UserIcon className="h-8 w-8 text-[var(--rahi-fg-muted)]" />
                )}
                <span className="absolute -right-0.5 -bottom-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#1E3A8A] text-white shadow-xs group-hover:bg-[#1E40AF]">
                  <Camera className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>

            <TextField
              label="Full name"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setStepError(null);
              }}
            />

            {/* Mobile Number with Inline Verify / Verified inside input */}
            <div className="space-y-2">
              <PhoneField
                label="Mobile number"
                countryCode={countryCode}
                onCountryCodeChange={setCountryCode}
                placeholder="9876543210"
                value={phone}
                disabled={phoneVerified}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setStepError(null);
                  if (phoneVerified) setPhoneVerified(false);
                }}
                rightAdornment={
                  phoneVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[12px] font-semibold text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={contactBusy}
                      onClick={() => void handleSendContactOtp('phone')}
                      className="text-[13px] font-semibold text-[#1E3A8A] hover:underline dark:text-[#93C5FD] cursor-pointer disabled:opacity-50"
                    >
                      Verify
                    </button>
                  )
                }
              />

              {verifyingContactField === 'phone' && !phoneVerified && (
                <div className="rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-3 space-y-2.5">
                  <p className="text-[13px] text-[var(--rahi-fg)]">
                    Enter 6-digit OTP for {phone} (Demo: <strong>123456</strong>)
                  </p>
                  <OtpInput
                    value={contactOtp}
                    onChange={(val) => {
                      setContactOtp(val);
                      setContactOtpError(undefined);
                    }}
                    error={contactOtpError}
                    idPrefix="step1-phone-otp"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      loading={contactBusy}
                      onClick={() => void handleConfirmContactOtp()}
                    >
                      Verify Mobile
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="tertiary"
                      onClick={() => setVerifyingContactField(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Email Address with Inline Verify / Verified inside input */}
            <div className="space-y-2">
              <TextField
                label="Email address"
                type="email"
                placeholder="name@example.com"
                value={email}
                disabled={emailVerified}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setStepError(null);
                  if (emailVerified) setEmailVerified(false);
                }}
                rightAdornment={
                  emailVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[12px] font-semibold text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={contactBusy}
                      onClick={() => void handleSendContactOtp('email')}
                      className="text-[13px] font-semibold text-[#1E3A8A] hover:underline dark:text-[#93C5FD] cursor-pointer disabled:opacity-50"
                    >
                      Verify
                    </button>
                  )
                }
              />

              {verifyingContactField === 'email' && !emailVerified && (
                <div className="rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-3 space-y-2.5">
                  <p className="text-[13px] text-[var(--rahi-fg)]">
                    Enter 6-digit OTP for {email} (Demo: <strong>123456</strong>)
                  </p>
                  <OtpInput
                    value={contactOtp}
                    onChange={(val) => {
                      setContactOtp(val);
                      setContactOtpError(undefined);
                    }}
                    error={contactOtpError}
                    idPrefix="step1-email-otp"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      loading={contactBusy}
                      onClick={() => void handleConfirmContactOtp()}
                    >
                      Verify Email
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="tertiary"
                      onClick={() => setVerifyingContactField(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Secure Account Linking Prompt if contact belongs to an existing account */}
            {linkPrompt && (
              <div className="rounded-[12px] border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 space-y-2.5 dark:border-blue-900/60 dark:bg-blue-950/40">
                <p className="text-[13.5px] font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                  Existing account found — verify OTP to link
                </p>
                <p className="text-[12.5px] text-[#334155] dark:text-slate-300">
                  {linkPrompt.maskedTarget} is linked to an account. Confirm OTP to merge cleanly
                  (Demo: 123456).
                </p>
                <OtpInput
                  value={contactOtp}
                  onChange={(val) => {
                    setContactOtp(val);
                    setContactOtpError(undefined);
                  }}
                  error={contactOtpError}
                  idPrefix="step1-link-otp"
                />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    loading={contactBusy}
                    onClick={() => void handleConfirmContactOtp()}
                  >
                    Link Account
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="tertiary"
                    onClick={() => setLinkPrompt(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {/* Mobile-Friendly DOB Picker (DD/MM/YYYY) */}
            <DatePicker
              label="Date of birth"
              value={dob}
              onChange={(nextDob) => {
                setDob(nextDob);
                setStepError(null);
              }}
              disablePast={false}
              showShortcuts={false}
              maxDate={maxDobIso}
              minDate="1945-01-01"
              yearRange={[1950, maxBirthYear]}
              displayFormat="dd/MM/yyyy"
              placeholder="DD/MM/YYYY"
              title="Select date of birth"
              ariaLabel="Date of birth"
              triggerClassName="min-h-[54px] rounded-[12px] border-[1.5px] border-[var(--rahi-input-border)] bg-[var(--rahi-surface-elevated)] px-4 text-[16px] hover:border-[var(--rahi-input-border-hover)]"
            />

            {/* Location Picker (No separate street field in initial registration) */}
            <div className="flex flex-col gap-2">
              <span className="type-label text-[var(--rahi-fg)]">Location</span>
              <button
                type="button"
                onClick={() => setLocationPickerOpen(true)}
                className="flex min-h-[54px] w-full items-center justify-between gap-2 rounded-[12px] border-[1.5px] border-[var(--rahi-input-border)] bg-[var(--rahi-surface-elevated)] px-4 text-left hover:border-[var(--rahi-input-border-hover)] cursor-pointer"
              >
                <span className="flex min-w-0 items-center gap-2.5 text-[16px] font-medium text-[var(--rahi-fg)]">
                  <MapPin className="h-5 w-5 shrink-0 text-[#1E3A8A] dark:text-[#93C5FD]" />
                  <span className="truncate">{selectedLocation.label}</span>
                </span>
                <span className="shrink-0 text-[13px] font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                  Change
                </span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-5">
            {/* Minimal Shield Verification Vector Illustration */}
            <div className="flex flex-col items-center pt-1 text-center">
              <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/30">
                <svg
                  viewBox="0 0 48 48"
                  fill="none"
                  className="h-10 w-10"
                  aria-hidden="true"
                >
                  <path
                    d="M24 5L9 11.2V22.8C9 32.1 15.4 40.5 24 43C32.6 40.5 39 32.1 39 22.8V11.2L24 5Z"
                    fill="#1E3A8A"
                    fillOpacity="0.14"
                    stroke="#1E3A8A"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M17.5 24.2L21.8 28.5L30.8 19.5"
                    stroke="#1E3A8A"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#1E3A8A] text-white shadow-xs">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
              </div>

              <h1 className="mt-3.5 type-h1 text-[var(--rahi-fg)]">Verify your identity</h1>
              <p className="mt-1 text-[14px] text-[var(--rahi-fg-muted)]">
                Required before publishing services live.
              </p>
            </div>

            {/* Clean Two-Option Verification Cards */}
            <div className="space-y-3" role="radiogroup" aria-label="Verification options">
              <button
                type="button"
                role="radio"
                aria-checked={identityMethod === 'aadhaar_prototype'}
                onClick={() => {
                  setIdentityMethod('aadhaar_prototype');
                  setMethodTouched(true);
                }}
                className={cn(
                  'flex w-full items-center gap-3.5 rounded-[14px] border-[1.5px] p-4 text-left transition-colors cursor-pointer',
                  identityMethod === 'aadhaar_prototype'
                    ? 'border-[#1E3A8A] bg-[#EFF6FF]/60 dark:border-[#60A5FA] dark:bg-blue-950/30'
                    : 'border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)]',
                )}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-[#93C5FD]">
                  <Fingerprint className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-[var(--rahi-fg)]">
                    Aadhaar verification
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--rahi-fg-muted)]">
                    Verify securely via DigiLocker
                  </p>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={identityMethod !== 'aadhaar_prototype'}
                onClick={() => {
                  setIdentityMethod('pan');
                  setMethodTouched(true);
                }}
                className={cn(
                  'flex w-full items-center gap-3.5 rounded-[14px] border-[1.5px] p-4 text-left transition-colors cursor-pointer',
                  identityMethod !== 'aadhaar_prototype'
                    ? 'border-[#1E3A8A] bg-[#EFF6FF]/60 dark:border-[#60A5FA] dark:bg-blue-950/30'
                    : 'border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)]',
                )}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--rahi-surface)] text-[#1E3A8A] dark:text-[#93C5FD]">
                  <IdCard className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-[var(--rahi-fg)]">
                    Government ID
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--rahi-fg-muted)]">
                    PAN Card, Driving Licence, or Voter ID
                  </p>
                </div>
              </button>
            </div>

            {methodTouched && (
              <p
                role="status"
                className="text-center text-[13px] text-[var(--rahi-fg-muted)]"
              >
                Tap <strong className="font-medium text-[var(--rahi-fg)]">Continue</strong> to complete verification now, or{' '}
                <strong className="font-medium text-[var(--rahi-fg)]">Verify Later</strong> to save drafts first.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Fixed Sticky Bottom CTA */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--rahi-border)] bg-[var(--rahi-canvas)] px-4 py-3 safe-bottom">
        <div className="mx-auto max-w-md space-y-2">
          {step === 'profile' ? (
            <Button
              type="submit"
              form="provider-step-1-form"
              fullWidth
              size="lg"
              loading={saving}
              className="min-h-[50px]"
            >
              Continue
            </Button>
          ) : (
            <>
              <Button
                type="button"
                fullWidth
                size="lg"
                loading={saving}
                onClick={() => void handleStep2Submit(false)}
                className="min-h-[50px]"
              >
                Continue
              </Button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleStep2Submit(true)}
                className="w-full py-1.5 text-center text-[13.5px] font-semibold text-[var(--rahi-fg-muted)] hover:text-[#1E3A8A] cursor-pointer"
              >
                Verify Later
              </button>
            </>
          )}
        </div>
      </div>

      {/* Photo Selection Bottom Sheet */}
      <BottomSheet
        open={photoSheetOpen}
        onOpenChange={setPhotoSheetOpen}
        title="Profile Photo"
        description="Choose a portrait for your provider profile"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-4 gap-3">
            {SAMPLE_AVATARS.map((url, idx) => (
              <button
                key={url}
                type="button"
                onClick={() => {
                  setAvatarUrl(url);
                  setPhotoSheetOpen(false);
                }}
                aria-label={`Select sample photo ${idx + 1}`}
                className={cn(
                  'aspect-square overflow-hidden rounded-full border-2 cursor-pointer transition-transform active:scale-95',
                  avatarUrl === url ? 'border-[#1E3A8A]' : 'border-transparent',
                )}
              >
                <img src={url} alt="" className="h-full w-full object-cover object-top" />
              </button>
            ))}
          </div>

          {avatarUrl && (
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => {
                setAvatarUrl('');
                setPhotoSheetOpen(false);
              }}
            >
              <Trash2 className="mr-1.5 h-4 w-4 text-[#DC2626]" />
              Remove Photo
            </Button>
          )}
        </div>
      </BottomSheet>

      <LocationPickerModal
        open={locationPickerOpen}
        onOpenChange={setLocationPickerOpen}
      />
    </main>
  );
}
