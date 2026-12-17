import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Plus,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { ProviderProfile, ServiceCategory, VerificationDocument, VerificationStatus } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { CheckboxField, RadioCards, SelectField } from '@/components/ui/Controls';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { CameraCapture, type CapturedPhoto } from '@/components/shared/CameraCapture';
import { formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';

const CATEGORY_DOC_GUIDE: Record<
  ServiceCategory,
  Array<{ type: VerificationDocument['documentType']; label: string; hint: string }>
> = {
  food: [
    {
      type: 'food_registration',
      label: 'FSSAI Basic Registration (if available)',
      hint: 'Optional for small home kitchens, recommended for food listings.',
    },
    {
      type: 'kitchen_address_proof',
      label: 'Kitchen / Residence Utility Proof',
      hint: 'Confirms neighbourhood area; exact address stays private until unlock.',
    },
  ],
  ride: [
    {
      type: 'driving_licence',
      label: 'Driving Licence (Front)',
      hint: 'Required for sharing rides. Licence number stays hidden from passengers.',
    },
    {
      type: 'vehicle_registration',
      label: 'Vehicle RC / Insurance',
      hint: 'Confirms registered vehicle condition and passenger seats.',
    },
  ],
  stay: [
    {
      type: 'property_ownership',
      label: 'Ownership / Rent Agreement',
      hint: 'Confirms authorisation to host guests or tenants.',
    },
  ],
};

function maskGovtNumber(idType: NonNullable<ProviderProfile['govtIdType']>, raw: string): string {
  const cleaned = raw.replace(/\s+/g, '').toUpperCase();
  if (cleaned.length <= 4) return cleaned;
  const last4 = cleaned.slice(-4);
  if (idType === 'aadhaar') return `XXXX XXXX ${last4}`;
  return `XXXX-${last4}`;
}

export function ProviderVerificationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const updateUser = useAuthStore((s) => s.updateUser);
  const addToast = useUIStore((s) => s.addToast);

  const isIdentityRoute = location.pathname.endsWith('/identity');
  const isStatusRoute = location.pathname.endsWith('/status');

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });

  const provider = providerQuery.data;

  const requestsQuery = useQuery({
    queryKey: ['provider-verification-requests', provider?.id],
    queryFn: () => (provider ? rahiService.getVerificationRequestsForProvider(provider.id) : []),
    enabled: Boolean(provider),
  });

  const requests = requestsQuery.data ?? [];

  const [step, setStep] = useState<0 | 1 | 2>(() =>
    isStatusRoute ? 2 : isIdentityRoute ? 1 : 0,
  );

  // Step 1: Personal Info
  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [dob, setDob] = useState(currentUser?.dateOfBirth || '1992-05-14');
  const [address, setAddress] = useState(
    currentUser?.address || currentUser?.homeLocation?.area || 'Vijay Nagar, Indore',
  );
  const [profilePhotos, setProfilePhotos] = useState<CapturedPhoto[]>(() =>
    currentUser?.avatarUrl
      ? [
          {
            id: 'existing-avatar',
            dataUrl: currentUser.avatarUrl,
            label: 'Profile Photo',
            capturedAt: new Date().toISOString(),
            source: 'simulated_camera_demo',
          },
        ]
      : [],
  );

  // Step 2: Identity & Category Docs
  const [category, setCategory] = useState<ServiceCategory>('food');
  const [providerType, setProviderType] = useState<'individual' | 'business'>('individual');
  const [businessName, setBusinessName] = useState(provider?.businessName || '');
  const [identityMethod, setIdentityMethod] = useState<'aadhaar_authorised' | 'govt_id'>(
    'aadhaar_authorised',
  );
  const [govtIdType, setGovtIdType] =
    useState<NonNullable<ProviderProfile['govtIdType']>>('aadhaar');
  const [idLastFourInput, setIdLastFourInput] = useState('');
  const [aadhaarConsent, setAadhaarConsent] = useState(false);
  const [docPhotos, setDocPhotos] = useState<CapturedPhoto[]>([]);
  const [declarationsAccepted, setDeclarationsAccepted] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (provider) {
      if (!fullName) setFullName(provider.displayName);
      if (!businessName && provider.businessName) setBusinessName(provider.businessName);
      if (!address && provider.address) setAddress(provider.address);
      if (!dob && provider.dateOfBirth) setDob(provider.dateOfBirth);
    }
  }, [provider, fullName, businessName, address, dob]);

  const effectiveStatus: VerificationStatus = provider?.verificationStatus ?? 'unverified';
  const latestRequest = requests[0];

  const handlePersonalContinue = async () => {
    setFormError(null);
    if (fullName.trim().length < 2) {
      setFormError('Please enter your full legal name.');
      return;
    }
    if (phone.trim().length < 8) {
      setFormError('Please enter a valid mobile number.');
      return;
    }
    if (!dob.trim()) {
      setFormError('Please enter your date of birth.');
      return;
    }
    if (address.trim().length < 5) {
      setFormError('Please enter your residential or kitchen address.');
      return;
    }
    if (profilePhotos.length === 0) {
      setFormError('Please capture a live profile photo using the camera.');
      return;
    }

    if (currentUser) {
      const updated = await rahiService.updateUserProfile(currentUser.id, {
        name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        dateOfBirth: dob,
        address: address.trim(),
        avatarUrl: profilePhotos[0]?.dataUrl,
      });
      updateUser(updated);
    }
    setStep(1);
  };

  const handleSubmitVerification = async () => {
    if (!currentUser) return;
    setFormError(null);

    if (identityMethod === 'aadhaar_authorised') {
      if (!aadhaarConsent) {
        setFormError('Please confirm consent for authorised identity verification.');
        return;
      }
      if (!/^\d{4}$/.test(idLastFourInput.trim())) {
        setFormError('Enter only the last 4 digits of your Aadhaar reference (prototype mask).');
        return;
      }
    } else {
      if (idLastFourInput.trim().length < 4) {
        setFormError('Enter the last 4 characters of your selected Government ID.');
        return;
      }
    }

    if (docPhotos.length === 0) {
      setFormError('Capture at least one verification document photo using the camera.');
      return;
    }

    if (!declarationsAccepted) {
      setFormError('Please confirm that the captured information is genuine.');
      return;
    }

    setSubmitting(true);
    try {
      const selectedType: NonNullable<ProviderProfile['govtIdType']> =
        identityMethod === 'aadhaar_authorised' ? 'aadhaar' : govtIdType;
      const masked = maskGovtNumber(selectedType, idLastFourInput);

      const docs: VerificationDocument[] = docPhotos.map((photo, idx) => ({
        id: `vdoc-${Date.now()}-${idx}`,
        documentType:
          idx === 0
            ? 'identity_card'
            : CATEGORY_DOC_GUIDE[category][idx - 1]?.type ?? CATEGORY_DOC_GUIDE[category][0]!.type,
        label: photo.label || (idx === 0 ? 'Government Identity Photo' : 'Category Proof'),
        fileName: `camera_capture_${idx + 1}.jpg`,
        fileSizeBytes: 240000,
        mimeType: 'image/jpeg',
        previewUrl: photo.dataUrl,
        status: 'uploaded',
        uploadedAt: photo.capturedAt,
      }));

      await rahiService.submitVerificationRequest({
        providerId: provider?.id ?? '',
        userId: currentUser.id,
        category,
        providerType,
        countryCode: 'IN',
        applicantName: fullName.trim(),
        businessName: providerType === 'business' ? businessName.trim() : undefined,
        dateOfBirth: dob,
        addressSummary: address.trim(),
        profilePhotoUrl: profilePhotos[0]?.dataUrl,
        govtIdType: selectedType,
        maskedGovtIdNumber: masked,
        aadhaarConsentAccepted: identityMethod === 'aadhaar_authorised',
        documents: docs,
        declarationsAccepted: true,
      });

      await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser.id] });
      await queryClient.invalidateQueries({ queryKey: ['provider-verification-requests'] });
      addToast({
        title: 'Verification submitted',
        description: 'Your details are under review. You can prepare drafts in the meantime.',
        variant: 'success',
      });
      setStep(2);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit verification');
    } finally {
      setSubmitting(false);
    }
  };

  if (providerQuery.isLoading) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Provider Verification" backTo="/provider" />
        <div className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
          <SkeletonLoader className="h-32 rounded-[16px]" />
          <SkeletonLoader className="h-64 rounded-[16px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-16">
      <AppHeader
        variant="internal"
        title="Provider Verification"
        backTo="/provider"
        rightSlot={
          <button
            type="button"
            onClick={() => setStep(2)}
            className="text-[14px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
          >
            Status
          </button>
        }
      />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        {/* Step Navigation Pills */}
        <div className="grid grid-cols-3 gap-2 rounded-[14px] bg-white p-1.5 shadow-[var(--rahi-shadow-card)]">
          {[
            { idx: 0 as const, label: '1. Personal' },
            { idx: 1 as const, label: '2. Identity' },
            { idx: 2 as const, label: '3. Status' },
          ].map((item) => (
            <button
              key={item.idx}
              type="button"
              onClick={() => setStep(item.idx)}
              className={cn(
                'min-h-[40px] rounded-[10px] text-[14px] font-semibold transition-colors cursor-pointer',
                step === item.idx
                  ? 'bg-[#1E3A8A] text-white'
                  : 'text-[#475569] hover:bg-[#F5F6F8]',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Status Banner when Pending / Approved / Rejected / Info Required */}
        {effectiveStatus !== 'unverified' && step !== 2 && (
          <div className="flex items-start justify-between gap-3 rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
            <div className="flex items-start gap-3">
              {effectiveStatus === 'approved' ? (
                <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-[#15803D]" />
              ) : effectiveStatus === 'rejected' ? (
                <XCircle size={22} className="mt-0.5 shrink-0 text-[#B91C1C]" />
              ) : (
                <Clock size={22} className="mt-0.5 shrink-0 text-[#B45309]" />
              )}
              <div>
                <p className="text-[15px] font-semibold text-[#111827]">
                  {effectiveStatus === 'approved'
                    ? 'Identity verified'
                    : effectiveStatus === 'pending'
                      ? 'Verification under review'
                      : effectiveStatus === 'info_required'
                        ? 'More information requested'
                        : effectiveStatus === 'expired'
                          ? 'Verification expired'
                          : 'Verification requires updates'}
                </p>
                <p className="mt-0.5 text-[14px] text-[#475569]">
                  {effectiveStatus === 'approved'
                    ? 'You can add services in approved categories or submit documents for additional categories below.'
                    : 'You can save drafts and preview listings now. Live publishing unlocks after approval.'}
                </p>
              </div>
            </div>
            <Link
              to="/provider"
              className="shrink-0 text-[14px] font-semibold text-[#1E3A8A] hover:underline"
            >
              Dashboard
            </Link>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[14px] bg-[#FEE2E2] p-3.5 text-[14px] font-medium text-[#991B1B]"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* STEP 1: PERSONAL INFORMATION */}
        {step === 0 && (
          <section className="space-y-4 rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
            <div>
              <h2 className="text-[18px] font-bold text-[#111827]">Personal information</h2>
              <p className="mt-0.5 text-[14px] text-[#475569]">
                Your name and live photo help build trust once a customer unlocks your contact.
              </p>
            </div>

            <div className="space-y-3.5">
              <TextField
                label="Full Legal Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="As shown on your government ID"
                required
              />
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <TextField
                  label="Mobile Number"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  required
                />
                <TextField
                  label="Date of Birth"
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  required
                />
              </div>
              <TextField
                label="Email Address (Optional)"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.in"
              />
              <TextAreaField
                label="Residential or Kitchen Address"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House / Flat, Street, Neighbourhood, Indore"
                helperText="Your exact address is kept private and never shown publicly."
                required
              />

              <div className="pt-2">
                <CameraCapture
                  photos={profilePhotos}
                  onChange={setProfilePhotos}
                  maxPhotos={1}
                  minPhotos={1}
                  defaultFacingMode="user"
                  aspectRatioClass="aspect-[4/3]"
                  title="Live Profile Photo"
                  description="Capture a clear front-facing photo using your camera."
                  fallbackSampleUrls={[
                    currentUser?.avatarUrl || '/assets/providers/provider-meera.jpg',
                  ]}
                />
              </div>
            </div>

            <div className="pt-2">
              <Button fullWidth size="lg" onClick={() => void handlePersonalContinue()}>
                Continue to Identity Verification
              </Button>
            </div>
          </section>
        )}

        {/* STEP 2: AUTHORISED IDENTITY & CATEGORY PROOF */}
        {step === 1 && (
          <section className="space-y-5 rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
            <div>
              <h2 className="text-[18px] font-bold text-[#111827]">
                Identity & Service Documents
              </h2>
              <p className="mt-0.5 text-[14px] text-[#475569]">
                Choose your primary category and capture required ID & service documents via camera.
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-[14px] font-semibold text-[#111827]">Service Category</p>
              <div className="grid grid-cols-3 gap-2">
                {(['food', 'ride', 'stay'] as ServiceCategory[]).map((cat) => {
                  const selected = category === cat;
                  const verified = provider?.categoryVerification[cat] === 'approved';
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-[12px] px-2 py-2.5 text-center transition-colors cursor-pointer',
                        selected
                          ? 'bg-[#1E3A8A] text-white'
                          : 'bg-[#F5F6F8] text-[#111827] hover:bg-[#E5E7EB]',
                      )}
                    >
                      <span className="text-[14px] font-semibold capitalize">{cat}</span>
                      <span
                        className={cn(
                          'mt-0.5 text-[13px]',
                          selected ? 'text-white/80' : verified ? 'text-[#15803D]' : 'text-[#475569]',
                        )}
                      >
                        {verified ? 'Verified' : 'Verify'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <RadioCards
              ariaLabel="Account Type"
              value={providerType}
              onValueChange={(val: string) => setProviderType(val as 'individual' | 'business')}
              options={[
                {
                  value: 'individual',
                  label: 'Individual',
                  description: 'Home cook, car owner, or homeowner.',
                },
                {
                  value: 'business',
                  label: 'Small Business',
                  description: 'Tiffin service, PG, or homestay.',
                },
              ]}
            />

            {providerType === 'business' && (
              <TextField
                label="Kitchen / Business Name"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Meera Ghar Ki Rasoi"
              />
            )}

            {/* Aadhaar vs Alternative Govt ID Selection */}
            <div className="space-y-3 rounded-[14px] bg-[#F5F6F8] p-3.5">
              <div className="flex items-center gap-2">
                <Lock size={16} className="text-[#1E3A8A]" />
                <p className="text-[14px] font-semibold text-[#111827]">Government Identity Method</p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIdentityMethod('aadhaar_authorised')}
                  className={cn(
                    'rounded-[12px] p-3 text-left transition-colors cursor-pointer',
                    identityMethod === 'aadhaar_authorised'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-white text-[#111827]',
                  )}
                >
                  <p className="text-[14px] font-semibold">Authorised Aadhaar</p>
                  <p
                    className={cn(
                      'mt-0.5 text-[14px]',
                      identityMethod === 'aadhaar_authorised' ? 'text-white/85' : 'text-[#475569]',
                    )}
                  >
                    OTP verification via authorised UIDAI / DigiLocker gateway.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setIdentityMethod('govt_id')}
                  className={cn(
                    'rounded-[12px] p-3 text-left transition-colors cursor-pointer',
                    identityMethod === 'govt_id'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-white text-[#111827]',
                  )}
                >
                  <p className="text-[14px] font-semibold">Other Government ID</p>
                  <p
                    className={cn(
                      'mt-0.5 text-[14px]',
                      identityMethod === 'govt_id' ? 'text-white/85' : 'text-[#475569]',
                    )}
                  >
                    PAN card, Driving Licence, Passport, or Voter ID.
                  </p>
                </button>
              </div>

              {identityMethod === 'aadhaar_authorised' ? (
                <div className="space-y-3 pt-1">
                  <div className="rounded-[10px] bg-white p-3 text-[14px] leading-[20px] text-[#475569]">
                    Demo notice: Live Aadhaar OTP verification requires an authorised UIDAI / DigiLocker
                    KUA integration on the backend. Rahi never collects or stores Aadhaar OTPs locally;
                    enter only the last 4 digits below to preview masked verification formatting.
                  </div>
                  <TextField
                    label="Last 4 Digits Only (Masked Display)"
                    value={idLastFourInput}
                    onChange={(e) => setIdLastFourInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="e.g., 4812"
                    maxLength={4}
                    helperText={
                      idLastFourInput.length === 4
                        ? `Stored as masked reference: XXXX XXXX ${idLastFourInput}`
                        : 'Only the masked format XXXX XXXX 1234 is retained in demo mode.'
                    }
                  />
                  <CheckboxField
                    checked={aadhaarConsent}
                    onCheckedChange={setAadhaarConsent}
                    label="I consent to identity verification via an authorised verification partner."
                  />
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  <SelectField
                    label="Document Type"
                    value={govtIdType}
                    onValueChange={(val) =>
                      setGovtIdType(val as NonNullable<ProviderProfile['govtIdType']>)
                    }
                    options={[
                      { value: 'pan', label: 'PAN Card' },
                      { value: 'driving_licence', label: 'Driving Licence' },
                      { value: 'passport', label: 'Passport' },
                      { value: 'voter_id', label: 'Voter ID' },
                    ]}
                  />
                  <TextField
                    label="Last 4 Characters of ID"
                    value={idLastFourInput}
                    onChange={(e) => setIdLastFourInput(e.target.value.slice(0, 6))}
                    placeholder="e.g., 4821"
                    helperText="Displayed masked for privacy."
                  />
                </div>
              )}
            </div>

            {/* Category-Specific Document Requirements */}
            <div className="space-y-2">
              <p className="text-[14px] font-semibold text-[#111827]">
                Documents for {category.toUpperCase()}
              </p>
              <ul className="space-y-2">
                <li className="flex items-start gap-2.5 rounded-[12px] bg-[#F5F6F8] p-3">
                  <FileText size={18} className="mt-0.5 shrink-0 text-[#1E3A8A]" />
                  <div>
                    <p className="text-[14px] font-semibold text-[#111827]">Government Photo ID</p>
                    <p className="text-[14px] text-[#475569]">Clear camera photo without glare.</p>
                  </div>
                </li>
                {CATEGORY_DOC_GUIDE[category].map((item) => (
                  <li
                    key={item.type}
                    className="flex items-start gap-2.5 rounded-[12px] bg-[#F5F6F8] p-3"
                  >
                    <FileText size={18} className="mt-0.5 shrink-0 text-[#1E3A8A]" />
                    <div>
                      <p className="text-[14px] font-semibold text-[#111827]">{item.label}</p>
                      <p className="text-[14px] text-[#475569]">{item.hint}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Strict Camera-Only Document Capture */}
            <CameraCapture
              photos={docPhotos}
              onChange={setDocPhotos}
              maxPhotos={3}
              minPhotos={1}
              guidedSlots={[
                'Photo ID Front',
                ...CATEGORY_DOC_GUIDE[category].map((g) => g.label.split(' (')[0]!),
              ]}
              defaultFacingMode="environment"
              title="Capture Documents with Camera"
              description="Take a clear photo of your ID and category document. File/gallery imports are disabled for safety."
            />

            <CheckboxField
              checked={declarationsAccepted}
              onCheckedChange={setDeclarationsAccepted}
              label="I confirm these documents belong to me and understand verification does not certify commercial licensing."
            />

            <div className="flex gap-3 pt-1">
              <Button variant="secondary" onClick={() => setStep(0)} className="shrink-0">
                Back
              </Button>
              <Button
                fullWidth
                size="lg"
                loading={submitting}
                onClick={() => void handleSubmitVerification()}
              >
                Submit for Review
              </Button>
            </div>
          </section>
        )}

        {/* STEP 3: VERIFICATION STATUS TRACKER */}
        {step === 2 && (
          <div className="space-y-4">
            <section className="rounded-[16px] bg-white p-5 shadow-[var(--rahi-shadow-card)] space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-full',
                      effectiveStatus === 'approved'
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : effectiveStatus === 'rejected'
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : 'bg-[#EFF6FF] text-[#1E3A8A]',
                    )}
                  >
                    <ShieldCheck size={24} />
                  </span>
                  <div>
                    <h2 className="text-[18px] font-bold text-[#111827]">
                      {effectiveStatus === 'approved'
                        ? 'Verification Approved'
                        : effectiveStatus === 'pending'
                          ? 'Verification Under Review'
                          : effectiveStatus === 'info_required'
                            ? 'Additional Info Requested'
                            : effectiveStatus === 'rejected'
                              ? 'Verification Rejected'
                              : effectiveStatus === 'expired'
                                ? 'Verification Expired'
                                : 'Not Verified Yet'}
                    </h2>
                    <p className="text-[14px] text-[#475569]">
                      {provider?.maskedGovtIdNumber
                        ? `ID on file: ${provider.maskedGovtIdNumber}`
                        : 'Complete Step 1 & Step 2 to submit identity verification.'}
                    </p>
                  </div>
                </div>
              </div>

              {latestRequest?.reviewerNote && (
                <div className="rounded-[12px] bg-[#F5F6F8] p-3.5 text-[14px] text-[#374151]">
                  <p className="font-semibold text-[#111827]">Reviewer Note</p>
                  <p className="mt-0.5">{latestRequest.reviewerNote}</p>
                </div>
              )}

              {/* Per-category Verification Summary */}
              {provider && (
                <div className="grid grid-cols-3 gap-2">
                  {(['food', 'ride', 'stay'] as ServiceCategory[]).map((cat) => {
                    const catStatus = provider.categoryVerification[cat];
                    return (
                      <div key={cat} className="rounded-[12px] bg-[#F5F6F8] p-3 text-center">
                        <p className="text-[14px] font-medium capitalize text-[#475569]">{cat}</p>
                        <p
                          className={cn(
                            'mt-1 text-[14px] font-semibold capitalize',
                            catStatus === 'approved'
                              ? 'text-[#15803D]'
                              : catStatus === 'pending'
                                ? 'text-[#B45309]'
                                : catStatus === 'rejected'
                                  ? 'text-[#B91C1C]'
                                  : 'text-[#475569]',
                          )}
                        >
                          {catStatus.replace('_', ' ')}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col gap-2.5 sm:flex-row">
                {effectiveStatus === 'approved' ? (
                  <Button fullWidth onClick={() => navigate('/provider/services/new')}>
                    <Plus size={16} className="mr-1.5" />
                    Add New Service
                  </Button>
                ) : (
                  <Button fullWidth onClick={() => navigate('/provider')}>
                    Go to Provider Dashboard
                  </Button>
                )}
                <Button variant="secondary" fullWidth onClick={() => setStep(1)}>
                  {effectiveStatus === 'approved'
                    ? 'Verify Another Category'
                    : effectiveStatus === 'unverified'
                      ? 'Start Verification'
                      : 'Update / Resubmit Documents'}
                </Button>
              </div>
            </section>

            {/* Submission History */}
            {requests.length > 0 && (
              <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3">
                <h3 className="text-[16px] font-semibold text-[#111827]">Submitted Requests</h3>
                <ul className="divide-y divide-[#E5E7EB]">
                  {requests.map((req) => (
                    <li key={req.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[14px] font-semibold capitalize text-[#111827]">
                          {req.category} Verification
                        </p>
                        <span className="text-[14px] font-semibold capitalize text-[#475569]">
                          {req.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[14px] text-[#475569]">
                        Submitted {formatDateTime(req.submittedAt, 'dd MMM yyyy, h:mm a')} ·{' '}
                        {req.documents.length} document{req.documents.length === 1 ? '' : 's'}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
