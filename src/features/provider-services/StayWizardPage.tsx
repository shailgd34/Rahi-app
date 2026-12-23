import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronDown,
  Droplets,
  Lock,
  PawPrint,
  Tv,
  UtensilsCrossed,
  WashingMachine,
  Wifi,
  Wind,
} from 'lucide-react';
import type { StayListing } from '@/types/domain';
import type { ListingInput } from '@/services/interfaces';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useProviderStore } from '@/stores/useProviderStore';
import { useUIStore } from '@/stores/useUIStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { DatePicker } from '@/components/ui/DatePicker';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { CameraCapture, type CapturedPhoto } from '@/components/shared/CameraCapture';
import { WizardShell } from './WizardShell';
import { FloatingAIButton } from './FloatingAIButton';
import { ReviewAndPublishStep } from './ReviewAndPublishStep';
import { PROVIDER_PLANS } from './providerPlans';
import { ProviderAIAssistantSheet, type AIDraftPatch } from './ProviderAIAssistantSheet';
import { cn } from '@/utils/cn';

const PROPERTY_TYPES: Array<{ id: StayListing['propertyType']; label: string }> = [
  { id: 'private_room', label: 'Room' },
  { id: '1bhk', label: 'Flat' },
  { id: 'pg', label: 'PG' },
  { id: '2bhk', label: 'House' },
];

const STAY_AMENITIES = [
  { id: 'High-speed Wi-Fi', label: 'Wi-Fi', icon: Wifi },
  { id: 'AC', label: 'AC', icon: Wind },
  { id: 'TV', label: 'TV', icon: Tv },
  { id: 'Kitchen', label: 'Kitchen', icon: UtensilsCrossed },
  { id: 'Parking', label: 'Parking', icon: Lock },
  { id: 'Balcony', label: 'Balcony', icon: Wind },
  { id: 'Washing Machine', label: 'Washing', icon: WashingMachine },
  { id: 'Hot Water', label: 'Hot water', icon: Droplets },
];

interface StayWizardExportProps {
  exportStepIdx?: number;
  exportMoreOpen?: boolean;
  exportAiOpen?: boolean;
  exportPhotos?: CapturedPhoto[];
}

export function StayWizardPage({
  exportStepIdx,
  exportMoreOpen = false,
  exportAiOpen = false,
  exportPhotos,
}: StayWizardExportProps = {}) {
  const { id: editListingId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const { listingDrafts, saveListingDraft, clearListingDraft } = useProviderStore();
  const addToast = useUIStore((s) => s.addToast);
  const theme = SERVICE_THEMES.stay;

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

  const existingQuery = useQuery({
    queryKey: ['provider-edit-listing', editListingId],
    queryFn: () =>
      editListingId
        ? rahiService.getListingDetail(editListingId, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(editListingId),
  });

  const savedDraft = !editListingId ? listingDrafts.stay : undefined;

  // 0 = Step 2 of 4 (Details & Amenities), 1 = Step 3 of 4 (Photos), 2 = Step 4 of 4 (Preview & Publish)
  const [stepIdx, setStepIdx] = useState<number>(() =>
    exportStepIdx ?? Math.min(2, savedDraft?.step ?? 0),
  );
  const [aiOpen, setAiOpen] = useState(exportAiOpen);

  const [title, setTitle] = useState<string>(() => (savedDraft?.data.title as string) || '');
  const [propertyType, setPropertyType] = useState<StayListing['propertyType']>(
    () => (savedDraft?.data.propertyType as StayListing['propertyType']) || 'private_room',
  );
  const [billingPeriod, setBillingPeriod] = useState<StayListing['billingPeriod']>(
    () => (savedDraft?.data.billingPeriod as StayListing['billingPeriod']) || 'month',
  );
  const [priceRupees, setPriceRupees] = useState<string>(
    () => (savedDraft?.data.priceRupees as string) || '6500',
  );
  const [locationId, setLocationId] = useState<string>(
    () =>
      PRESET_INDIAN_LOCATIONS.find((l) => l.id === currentLocation.id)?.id ??
      PRESET_INDIAN_LOCATIONS[0]!.id,
  );
  const [privateAddress, setPrivateAddress] = useState<string>(
    currentUser?.address || `Near main lane, ${currentLocation.area}, ${currentLocation.city}`,
  );
  const [availableFrom, setAvailableFrom] = useState<string>(() =>
    new Date(Date.now() + 86400 * 1000).toISOString().slice(0, 10),
  );

  const [bedrooms, setBedrooms] = useState<string>('1');
  const [bathrooms, setBathrooms] = useState<string>('1');
  const [furnishing, setFurnishing] = useState<StayListing['furnishing']>('furnished');
  const [depositRupees, setDepositRupees] = useState<string>('8000');
  const [minStayLabel, setMinStayLabel] = useState<string>('1 month');
  const [amenities, setAmenities] = useState<string[]>(['High-speed Wi-Fi']);
  const [petsAllowed, setPetsAllowed] = useState<boolean>(false);
  const [moreOpen, setMoreOpen] = useState<boolean>(exportMoreOpen);
  const [houseRulesInput, setHouseRulesInput] = useState<string>('Visitors allowed till 9 PM');
  const [propertyPhotos, setPropertyPhotos] = useState<CapturedPhoto[]>(exportPhotos ?? []);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const existing = existingQuery.data?.listing;
    if (existing && existing.category === 'stay') {
      setTitle(existing.title);
      setPropertyType(existing.propertyType);
      setFurnishing(existing.furnishing);
      setBedrooms(String(existing.bedrooms));
      setBathrooms(String(existing.bathrooms));
      setLocationId(existing.publicLocation.id);
      setPrivateAddress(existing.privateAddress || '');
      setPriceRupees(String(Math.round(existing.priceMinor / 100)));
      setBillingPeriod(existing.billingPeriod);
      setDepositRupees(String(Math.round(existing.depositMinor / 100)));
      setAvailableFrom(existing.availableFrom);
      setMinStayLabel(existing.minStayLabel);
      setAmenities(existing.amenities);
      setPetsAllowed(Boolean(existing.petsAllowed));
      setHouseRulesInput(existing.houseRules.join(', '));
      setPropertyPhotos(
        existing.images.map((url, idx) => ({
          id: `existing-${idx}`,
          dataUrl: url,
          label: idx === 0 ? 'Main Room' : `Room ${idx + 1}`,
          capturedAt: existing.updatedAt,
          source: 'simulated_camera_demo',
        })),
      );
    }
  }, [existingQuery.data]);

  const selectedLoc =
    PRESET_INDIAN_LOCATIONS.find((l) => l.id === locationId) ?? PRESET_INDIAN_LOCATIONS[0]!;

  const handleApplyAI = (patch: AIDraftPatch) => {
    if (patch.title) setTitle(patch.title);
    if (patch.priceRupees) setPriceRupees(patch.priceRupees);
    if (patch.propertyType) setPropertyType(patch.propertyType);
    if (patch.billingPeriod) setBillingPeriod(patch.billingPeriod);
    if (patch.locationArea) {
      const m = PRESET_INDIAN_LOCATIONS.find((l) =>
        l.area.toLowerCase().includes(patch.locationArea!.toLowerCase()),
      );
      if (m) setLocationId(m.id);
    }
    addToast({ title: 'AI property details applied', variant: 'success' });
  };

  const toggleAmenity = (label: string) => {
    setAmenities((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const buildPayload = (status: StayListing['status'], providerIdOverride?: string): ListingInput => ({
    id: editListingId || undefined,
    providerId: providerIdOverride || provider?.id || 'prv-3',
    category: 'stay',
    title: title.trim() || 'Single Room',
    description: `Clean ${furnishing.replace('_', ' ')} stay near ${selectedLoc.area}.`,
    images:
      propertyPhotos.length > 0
        ? propertyPhotos.map((p) => p.dataUrl)
        : ['/assets/stays/stay-room.jpg'],
    publicLocation: selectedLoc,
    privateAddress: privateAddress.trim() || `${selectedLoc.area}, ${selectedLoc.city}`,
    priceMinor: Math.max(200, Number(priceRupees) || 5000) * 100,
    currency: 'INR',
    status,
    viewCount: existingQuery.data?.listing.viewCount ?? 0,
    unlockCount: existingQuery.data?.listing.unlockCount ?? 0,
    saveCount: existingQuery.data?.listing.saveCount ?? 0,
    publishingFeePaid: existingQuery.data?.listing.publishingFeePaid ?? false,
    contactPreferences: ['chat', 'phone'],
    propertyType,
    billingPeriod,
    depositMinor: Math.max(0, Number(depositRupees) || 0) * 100,
    furnishing,
    amenities,
    availableFrom,
    minStayLabel: minStayLabel.trim() || '1 month',
    bedrooms: Math.max(1, Number(bedrooms) || 1),
    bathrooms: Math.max(1, Number(bathrooms) || 1),
    houseRules: houseRulesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    preferredTenants: 'anyone',
    petsAllowed,
    guestsAllowed: true,
    expiresAt:
      existingQuery.data?.listing.expiresAt ||
      new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
  });

  const handleSaveAndExit = async () => {
    saveListingDraft('stay', stepIdx, { title, priceRupees, propertyType, billingPeriod });
    if (title.trim().length >= 3) {
      const resolvedId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'stay')).id : undefined);
      await rahiService.createOrUpdateListing(buildPayload('draft', resolvedId));
      await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
      if (resolvedId) {
        await queryClient.invalidateQueries({ queryKey: ['provider-listings', resolvedId] });
      }
    }
    addToast({ title: 'Draft saved', variant: 'success' });
    navigate(editListingId ? `/provider/services/${editListingId}` : '/provider');
  };

  const validateCurrentStep = (): boolean => {
    setError(null);
    return true;
  };

  const handleContinue = async () => {
    if (!validateCurrentStep()) return;

    if (stepIdx < 2) {
      const next = stepIdx + 1;
      setStepIdx(next);
      saveListingDraft('stay', next, { title, priceRupees, propertyType, billingPeriod });
      return;
    }

    setSubmitting(true);
    try {
      const resolvedProviderId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'stay')).id : undefined);

      const existing = existingQuery.data?.listing;
      const isExistingActive = Boolean(existing && existing.status === 'active');

      const saved = await rahiService.createOrUpdateListing(
        buildPayload(existing?.status === 'active' ? 'active' : 'draft', resolvedProviderId),
      );
      clearListingDraft('stay');
      await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
      if (resolvedProviderId) {
        await queryClient.invalidateQueries({ queryKey: ['provider-listings', resolvedProviderId] });
      }
      navigate(
        `/provider/checkout/${saved.id}?action=${isExistingActive ? 'paid_edit' : 'publish'}`,
        { replace: true },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue');
    } finally {
      setSubmitting(false);
    }
  };

  const stepNumber = (stepIdx + 2) as 2 | 3 | 4;
  const payableRupees = Math.round(
    (existingQuery.data?.listing.status === 'active'
      ? PROVIDER_PLANS.stay.paidEditFeeMinor
      : PROVIDER_PLANS.stay.priceMinor) / 100,
  );
  const questionHeading =
    stepIdx === 0
      ? 'Tell us about your stay'
      : stepIdx === 1
        ? 'Add photos'
        : 'Review & Publish';

  const previewListing = buildPayload('active') as StayListing;

  return (
    <>
      <WizardShell
        title={editListingId ? 'Edit Service' : 'Add Service'}
        questionHeading={questionHeading}
        stepNumber={stepNumber}
        totalSteps={4}
        onBack={() => {
          if (stepIdx > 0) {
            setStepIdx(stepIdx - 1);
          } else {
            navigate(editListingId ? `/provider/services/${editListingId}` : '/provider/services/new');
          }
        }}
        onSaveAndExit={() => void handleSaveAndExit()}
        accentHex={theme.primaryHex}
        error={error}
        onNextStep={() => void handleContinue()}
        nextLoading={submitting}
        nextLabel={stepIdx === 2 ? `Pay ₹${payableRupees} & Publish` : 'Continue'}
        cleanWhiteSurface={stepIdx === 0 || stepIdx === 1}
        floatingActionSlot={
          stepIdx === 0 ? (
            <FloatingAIButton
              accentHex={theme.primaryHex}
              onClick={() => setAiOpen(true)}
            />
          ) : undefined
        }
      >
        {/* STEP 2 OF 4: SIMPLE SINGLE-COLUMN WHITE FORM */}
        {stepIdx === 0 && (
          <div className="space-y-5">
            <TextField
              label="Property name"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Single Room, 1BHK Flat"
              required
            />

            <div className="space-y-2">
              <p className="text-[14px] font-medium text-[#111827]">Property type</p>
              <div className="grid grid-cols-4 gap-2">
                {PROPERTY_TYPES.map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setPropertyType(pt.id)}
                    className={cn(
                      'min-h-[46px] rounded-[12px] border-[1.5px] text-[14px] font-semibold transition-colors cursor-pointer',
                      propertyType === pt.id
                        ? 'border-[#DB2777] bg-[#DB2777] text-white'
                        : 'border-[#D1D5DB] bg-white text-[#374151]',
                    )}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                label={billingPeriod === 'month' ? 'Monthly rent (₹)' : 'Rent per night (₹)'}
                type="number"
                inputMode="numeric"
                min={200}
                value={priceRupees}
                onChange={(e) => setPriceRupees(e.target.value)}
                required
              />
              <div className="space-y-2">
                <p className="text-[14px] font-medium text-[#111827]">Billing cycle</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['month', 'night'] as const).map((bp) => (
                    <button
                      key={bp}
                      type="button"
                      onClick={() => setBillingPeriod(bp)}
                      className={cn(
                        'min-h-[54px] rounded-[12px] border-[1.5px] text-[14px] font-semibold transition-colors cursor-pointer',
                        billingPeriod === bp
                          ? 'border-[#DB2777] bg-[#FDF2F8] text-[#DB2777]'
                          : 'border-[#D1D5DB] bg-white text-[#475569]',
                      )}
                    >
                      {bp === 'month' ? 'Monthly' : 'Daily'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <SelectField
              label="Location"
              value={locationId}
              onValueChange={setLocationId}
              options={PRESET_INDIAN_LOCATIONS.map((l) => ({
                value: l.id,
                label: `${l.area}, ${l.city}`,
              }))}
            />

            <DatePicker
              label="Available from"
              value={availableFrom}
              onChange={setAvailableFrom}
              category="stay"
            />

            {/* Expandable Section: Deposit, Amenities & Rules */}
            <div className="border-t border-[#E5E7EB] pt-2">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className="flex min-h-[48px] w-full items-center justify-between py-2 text-left text-[15px] font-semibold text-[#111827] cursor-pointer"
              >
                <span>Amenities, deposit &amp; rules</span>
                <ChevronDown
                  size={18}
                  className={cn('text-[#475569] transition-transform', moreOpen && 'rotate-180')}
                />
              </button>

              {moreOpen && (
                <div className="space-y-5 pt-3">
                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label="Security deposit (₹)"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={depositRupees}
                      onChange={(e) => setDepositRupees(e.target.value)}
                    />
                    <TextField
                      label="Minimum stay"
                      value={minStayLabel}
                      onChange={(e) => setMinStayLabel(e.target.value)}
                      placeholder="1 month"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label="Bedrooms"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                    />
                    <TextField
                      label="Bathrooms"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-[14px] font-medium text-[#111827]">Furnishing</p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'furnished', label: 'Furnished' },
                          { id: 'semi_furnished', label: 'Semi' },
                          { id: 'unfurnished', label: 'Unfurnished' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFurnishing(f.id)}
                          className={cn(
                            'min-h-[44px] rounded-[12px] border-[1.5px] text-[14px] font-semibold cursor-pointer',
                            furnishing === f.id
                              ? 'border-[#DB2777] bg-[#DB2777] text-white'
                              : 'border-[#D1D5DB] bg-white text-[#374151]',
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[14px] font-medium text-[#111827]">Amenities</p>
                    <div className="grid grid-cols-2 gap-2">
                      {STAY_AMENITIES.map((item) => {
                        const Icon = item.icon;
                        const active = amenities.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleAmenity(item.id)}
                            className={cn(
                              'flex min-h-[46px] items-center justify-between gap-2 rounded-[12px] border-[1.5px] px-3 text-[14px] font-semibold cursor-pointer',
                              active
                                ? 'border-[#DB2777] bg-[#FDF2F8] text-[#DB2777]'
                                : 'border-[#E5E7EB] bg-white text-[#374151]',
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Icon size={16} className="shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </span>
                            {active && <Check size={13} className="shrink-0" />}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setPetsAllowed((v) => !v)}
                        className={cn(
                          'col-span-2 flex min-h-[46px] items-center justify-between rounded-[12px] border-[1.5px] px-3 text-[14px] font-semibold cursor-pointer',
                          petsAllowed
                            ? 'border-[#DB2777] bg-[#FDF2F8] text-[#DB2777]'
                            : 'border-[#E5E7EB] bg-white text-[#374151]',
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <PawPrint size={16} />
                          Pets allowed
                        </span>
                        {petsAllowed && <Check size={13} />}
                      </button>
                    </div>
                  </div>

                  <TextAreaField
                    label="Exact house address (hidden until unlock)"
                    rows={2}
                    value={privateAddress}
                    onChange={(e) => setPrivateAddress(e.target.value)}
                  />

                  <TextAreaField
                    label="House rules (optional)"
                    rows={2}
                    value={houseRulesInput}
                    onChange={(e) => setHouseRulesInput(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3 OF 4: ADD PHOTOS */}
        {stepIdx === 1 && (
          <CameraCapture
            variant="grid"
            photos={propertyPhotos}
            onChange={setPropertyPhotos}
            maxPhotos={4}
            minPhotos={1}
            guidedSlots={['Room', 'Kitchen / Bath', 'Exterior']}
            accentColor={theme.primaryHex}
          />
        )}

        {/* STEP 4 OF 4: REVIEW & PUBLISH */}
        {stepIdx === 2 && (
          <ReviewAndPublishStep
            category="stay"
            listing={previewListing}
            provider={provider}
            isVerified={true}
            actionType={existingQuery.data?.listing.status === 'active' ? 'paid_edit' : 'publish'}
            onEditDetails={() => setStepIdx(0)}
          />
        )}
      </WizardShell>

      <ProviderAIAssistantSheet
        open={aiOpen}
        onOpenChange={setAiOpen}
        categoryHint="stay"
        onApplyDraft={handleApplyAI}
      />
    </>
  );
}
