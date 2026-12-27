import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CaretDown, CheckCircle, MapPin } from '@phosphor-icons/react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useUIStore } from '@/stores/useUIStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { ErrorState } from '@/components/ui/Feedback';
import { LocationPickerModal } from '@/components/shared/LocationPickerModal';
import { ProviderRegistrationPage } from './ProviderRegistrationPage';

export function ProfileCompletionPage() {
  const { currentUser, intendedRole } = useAuthStore();

  const shouldUseProviderFlow =
    currentUser?.activeRole === 'provider' || intendedRole === 'provider';

  if (shouldUseProviderFlow) {
    return <ProviderRegistrationPage />;
  }

  return <CustomerProfileCompletionView />;
}

function CustomerProfileCompletionView() {
  const navigate = useNavigate();
  const { currentUser, updateUser, intendedDestination, setIntendedDestination } =
    useAuthStore();
  const { currentLocation } = useLocationStore();
  const addToast = useUIStore((s) => s.addToast);
  const { language, setLanguage } = usePreferencesStore();

  const initialName =
    currentUser?.name && currentUser.name !== 'Rahi Member' ? currentUser.name : '';

  const [fullName, setFullName] = useState(initialName);
  const [contactValue, setContactValue] = useState(
    currentUser?.phone || currentUser?.email || '',
  );
  const [optionalOpen, setOptionalOpen] = useState(false);
  const [bioNote, setBioNote] = useState('');
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeLocation = currentLocation ?? currentUser?.homeLocation;
  const hasVerifiedContact = Boolean(currentUser?.phone?.trim() || currentUser?.email?.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Please enter your full name to continue.');
      return;
    }
    if (!contactValue.trim()) {
      setError('Please confirm a verified mobile number or email.');
      return;
    }
    if (!activeLocation?.label) {
      setError('Please choose your location.');
      return;
    }

    if (!currentUser) {
      navigate('/auth', { replace: true });
      return;
    }

    setSaving(true);
    try {
      const isEmail = contactValue.includes('@');
      const updated = await rahiService.updateUserProfile(currentUser.id, {
        name: fullName.trim(),
        ...(isEmail ? { email: contactValue.trim() } : { phone: contactValue.trim() }),
        homeLocation: activeLocation,
        preferredLanguage: language,
        onboardingCompleted: true,
        profileCompleted: true,
      });

      updateUser(updated);
      addToast({ title: 'Profile completed', variant: 'success' });

      const destination =
        intendedDestination ||
        (updated.activeRole === 'provider' ? '/provider' : '/app');
      setIntendedDestination(null);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main
      id="main-content"
      className="flex min-h-full w-full flex-1 flex-col justify-between bg-[var(--rahi-canvas)] px-4 pt-3 pb-6"
    >
      <form onSubmit={handleSubmit} className="flex flex-1 flex-col justify-between">
        <div>
          <section className="mt-2">
            <h1
              style={{ fontFamily: 'var(--rahi-font-heading)' }}
              className="text-[24px] leading-[32px] font-bold tracking-[-0.015em] text-[var(--rahi-fg)]"
            >
              Complete your profile
            </h1>
            <p className="mt-1.5 text-[15px] leading-[22px] text-[var(--rahi-fg-muted)]">
              Add your required details once to unlock complete listings and actions.
            </p>
          </section>

          {error && (
            <div className="mt-4">
              <ErrorState description={error} />
            </div>
          )}

          {/* Required Information */}
          <section className="mt-5 space-y-4">
            <TextField
              label="Full name"
              placeholder="e.g. Priya Sharma"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
            />

            <TextField
              label={
                currentUser?.email && !currentUser?.phone
                  ? 'Verified email address'
                  : 'Verified mobile number or email'
              }
              value={contactValue}
              onChange={(e) => setContactValue(e.target.value)}
              disabled={hasVerifiedContact}
              rightAdornment={
                hasVerifiedContact ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--rahi-green-tint)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--rahi-green-fg)]">
                    <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                    Verified
                  </span>
                ) : undefined
              }
            />

            <div>
              <label className="mb-1.5 block text-[14px] font-semibold text-[var(--rahi-fg)]">
                Location
              </label>
              <button
                type="button"
                onClick={() => setLocationPickerOpen(true)}
                className="flex min-h-[52px] w-full items-center justify-between rounded-[12px] border border-[var(--rahi-input-border)] bg-[var(--rahi-surface-elevated)] px-3.5 text-left transition-colors hover:border-[var(--rahi-border-strong)] cursor-pointer"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <MapPin
                    className="h-5 w-5 shrink-0 text-[var(--rahi-action-primary)]"
                    weight="fill"
                  />
                  <span className="truncate text-[15px] font-medium text-[var(--rahi-fg)]">
                    {activeLocation?.label || 'Choose location'}
                  </span>
                </span>
                <span className="shrink-0 text-[13px] font-semibold text-[var(--rahi-action-primary)]">
                  Change
                </span>
              </button>
            </div>
          </section>

          {/* Optional Information Kept Separate */}
          <section className="mt-5 border-t border-[var(--rahi-border)] pt-4">
            <button
              type="button"
              onClick={() => setOptionalOpen((v) => !v)}
              aria-expanded={optionalOpen}
              className="flex w-full items-center justify-between py-1 text-left text-[14px] font-semibold text-[var(--rahi-fg-muted)] cursor-pointer"
            >
              <span>Optional preferences</span>
              <CaretDown
                className={`h-4 w-4 transition-transform ${optionalOpen ? 'rotate-180' : ''}`}
                weight="bold"
              />
            </button>

            {optionalOpen && (
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] px-3.5 py-3">
                  <span className="text-[14px] font-medium text-[var(--rahi-fg)]">
                    Preferred language
                  </span>
                  <button
                    type="button"
                    onClick={() => setLanguage(language === 'hi' ? 'en' : 'hi')}
                    className="rounded-full bg-[var(--rahi-surface-alt)] px-3 py-1 text-[12.5px] font-semibold text-[var(--rahi-action-primary)] cursor-pointer"
                  >
                    {language === 'hi' ? 'हिन्दी' : 'English'}
                  </button>
                </div>

                <TextField
                  label="About you (optional)"
                  placeholder="Short note for neighbours or hosts"
                  value={bioNote}
                  onChange={(e) => setBioNote(e.target.value)}
                />
              </div>
            )}
          </section>
        </div>

        <footer className="sticky bottom-0 z-20 mt-6 bg-[var(--rahi-canvas)] pt-3">
          <Button type="submit" fullWidth size="lg" loading={saving} className="h-[54px] rounded-[14px]">
            Save &amp; Continue
          </Button>
        </footer>
      </form>

      <LocationPickerModal
        open={locationPickerOpen}
        onOpenChange={(open) => {
          setLocationPickerOpen(open);
        }}
      />
    </main>
  );
}
