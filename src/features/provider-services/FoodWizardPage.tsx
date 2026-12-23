import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronDown,
  Home,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import type { FoodListing } from '@/types/domain';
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

const ALLERGEN_OPTIONS = ['Peanuts', 'Dairy', 'Gluten', 'Eggs', 'Soy'];
const MEAL_CHOICES: Array<{ id: FoodListing['mealType']; label: string }> = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'tiffin', label: 'Tiffin' },
  { id: 'snacks', label: 'Snacks' },
  { id: 'dinner', label: 'Dinner' },
];

interface WizardExportProps {
  exportStepIdx?: number;
  exportMoreOpen?: boolean;
  exportAiOpen?: boolean;
  exportAiInitialState?: import('./ProviderAIAssistantSheet').ProviderAIExportState;
  exportPhotos?: CapturedPhoto[];
}

export function FoodWizardPage({
  exportStepIdx,
  exportMoreOpen = false,
  exportAiOpen = false,
  exportAiInitialState,
  exportPhotos,
}: WizardExportProps = {}) {
  const { id: editListingId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const { listingDrafts, saveListingDraft, clearListingDraft } = useProviderStore();
  const addToast = useUIStore((s) => s.addToast);
  const theme = SERVICE_THEMES.food;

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

  const savedDraft = !editListingId ? listingDrafts.food : undefined;

  // 0 = Step 2 of 4 (Details & Features), 1 = Step 3 of 4 (Photos), 2 = Step 4 of 4 (Preview & Publish)
  const [stepIdx, setStepIdx] = useState<number>(() =>
    exportStepIdx ?? Math.min(2, savedDraft?.step ?? 0),
  );
  const [aiOpen, setAiOpen] = useState(exportAiOpen);

  const [title, setTitle] = useState<string>(() => (savedDraft?.data.title as string) || '');
  const [priceRupees, setPriceRupees] = useState<string>(
    () => (savedDraft?.data.priceRupees as string) || '',
  );
  const [availableServings, setAvailableServings] = useState<string>(
    () => (savedDraft?.data.availableServings as string) || '10',
  );
  const [locationId, setLocationId] = useState<string>(
    () =>
      PRESET_INDIAN_LOCATIONS.find((l) => l.id === currentLocation.id)?.id ??
      PRESET_INDIAN_LOCATIONS[0]!.id,
  );
  const [privateAddress, setPrivateAddress] = useState<string>(
    currentUser?.address || `Near main lane, ${currentLocation.area}, ${currentLocation.city}`,
  );
  const [availableDate, setAvailableDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [availableFrom, setAvailableFrom] = useState<string>('11:30 AM');
  const [availableUntil, setAvailableUntil] = useState<string>('2:30 PM');
  const [description, setDescription] = useState<string>(
    () => (savedDraft?.data.description as string) || '',
  );

  const [isVeg, setIsVeg] = useState<boolean>(() =>
    typeof savedDraft?.data.isVeg === 'boolean' ? savedDraft.data.isVeg : true,
  );
  const [mealType, setMealType] = useState<FoodListing['mealType']>(
    () => (savedDraft?.data.mealType as FoodListing['mealType']) || 'lunch',
  );
  const [isHomemade, setIsHomemade] = useState<boolean>(true);
  const [allowPickup, setAllowPickup] = useState<boolean>(true);
  const [allowDelivery, setAllowDelivery] = useState<boolean>(false);
  const [moreOpen, setMoreOpen] = useState<boolean>(exportMoreOpen);
  const [portionSize, setPortionSize] = useState<string>('1 full plate');
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [allergenStatus, setAllergenStatus] = useState<'declared' | 'none' | 'unknown'>('unknown');
  const [fssaiNumber, setFssaiNumber] = useState<string>('');

  const [photos, setPhotos] = useState<CapturedPhoto[]>(exportPhotos ?? []);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const existing = existingQuery.data?.listing;
    if (existing && existing.category === 'food') {
      setTitle(existing.title);
      setPriceRupees(String(Math.round(existing.priceMinor / 100)));
      setPortionSize(existing.portionSize);
      setMealType(existing.mealType);
      setDescription(existing.description);
      setAvailableFrom(existing.availableFrom);
      setAvailableUntil(existing.availableUntil);
      setAvailableServings(String(existing.availableServings));
      setLocationId(existing.publicLocation.id);
      setPrivateAddress(existing.privateAddress || '');
      setAllowPickup(existing.fulfillmentOptions.includes('pickup'));
      setAllowDelivery(existing.fulfillmentOptions.includes('local_delivery'));
      setIsVeg(!existing.dietary.includes('non_veg'));
      setIsHomemade(existing.isHomemade !== false);
      setSelectedAllergens(existing.allergens);
      setAllergenStatus(
        existing.allergenStatus ?? (existing.allergens.length > 0 ? 'declared' : 'none'),
      );
      setFssaiNumber(existing.fssaiNumber || '');
      setPhotos(
        existing.images.map((url, idx) => ({
          id: `existing-${idx}`,
          dataUrl: url,
          label: idx === 0 ? 'Dish Photo' : `Photo ${idx + 1}`,
          capturedAt: existing.updatedAt,
          source: 'simulated_camera_demo',
        })),
      );
    }
  }, [existingQuery.data]);

  const selectedLocation =
    PRESET_INDIAN_LOCATIONS.find((l) => l.id === locationId) ?? PRESET_INDIAN_LOCATIONS[0]!;

  const handleApplyAI = (patch: AIDraftPatch) => {
    if (patch.title) setTitle(patch.title);
    if (patch.priceRupees) setPriceRupees(patch.priceRupees);
    if (patch.quantity) setAvailableServings(patch.quantity);
    if (patch.description) setDescription(patch.description);
    if (patch.mealType) setMealType(patch.mealType);
    if (typeof patch.isVeg === 'boolean') setIsVeg(patch.isVeg);
    if (patch.locationArea) {
      const matched = PRESET_INDIAN_LOCATIONS.find((loc) =>
        loc.area.toLowerCase().includes(patch.locationArea!.toLowerCase()),
      );
      if (matched) setLocationId(matched.id);
    }
    addToast({ title: 'AI details filled for your review', variant: 'success' });
  };

  const handleSuggestDescription = () => {
    setError(null);
    const base = title.trim() || 'home meal';
    setDescription(
      isHomemade
        ? `Freshly prepared homemade ${base.toLowerCase()}, packed cleanly for pickup.`
        : `Fresh ${base.toLowerCase()} prepared today and ready for local pickup.`,
    );
  };

  const buildPayload = (status: FoodListing['status'], providerIdOverride?: string): ListingInput => {
    const allergens =
      allergenStatus === 'unknown'
        ? ['Allergen details not declared']
        : allergenStatus === 'none'
          ? []
          : selectedAllergens;

    return {
      id: editListingId || undefined,
      providerId: providerIdOverride || provider?.id || 'prv-1',
      category: 'food',
      title: title.trim() || 'Home Meal',
      description:
        description.trim() ||
        `Freshly prepared ${title.trim().toLowerCase() || 'home meal'} ready for local pickup.`,
      images: photos.length > 0 ? photos.map((p) => p.dataUrl) : ['/assets/food/food-thali.jpg'],
      publicLocation: selectedLocation,
      privateAddress: privateAddress.trim() || `${selectedLocation.area}, ${selectedLocation.city}`,
      priceMinor: Math.max(10, Number(priceRupees) || 50) * 100,
      currency: 'INR',
      status,
      viewCount: existingQuery.data?.listing.viewCount ?? 0,
      unlockCount: existingQuery.data?.listing.unlockCount ?? 0,
      saveCount: existingQuery.data?.listing.saveCount ?? 0,
      publishingFeePaid: existingQuery.data?.listing.publishingFeePaid ?? false,
      contactPreferences: ['chat', 'phone'],
      cuisine: mealType === 'snacks' ? 'Snacks & Chaat' : 'Home Kitchen',
      mealType,
      dietary: [isVeg ? 'veg' : 'non_veg'],
      allergens,
      allergenStatus,
      portionSize: portionSize.trim() || '1 plate',
      availableServings: Math.max(0, Number(availableServings) || 1),
      prepTimeMinutes: 15,
      availableFrom: availableFrom.trim() || '11:30 AM',
      availableUntil: availableUntil.trim() || '2:30 PM',
      fulfillmentOptions: [
        ...(allowPickup ? (['pickup'] as const) : []),
        ...(allowDelivery ? (['local_delivery'] as const) : []),
      ],
      isHomemade,
      isFreshlyCooked: true,
      fssaiNumber: fssaiNumber.trim() || undefined,
      expiresAt:
        existingQuery.data?.listing.expiresAt ||
        new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
    };
  };

  const handleSaveAndExit = async () => {
    saveListingDraft('food', stepIdx, {
      title,
      priceRupees,
      availableServings,
      description,
      mealType,
      isVeg,
    });
    if (title.trim().length >= 2) {
      const resolvedId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'food')).id : undefined);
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
      saveListingDraft('food', next, {
        title,
        priceRupees,
        availableServings,
        description,
        mealType,
        isVeg,
      });
      return;
    }

    setSubmitting(true);
    try {
      const resolvedProviderId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'food')).id : undefined);

      const existing = existingQuery.data?.listing;
      const isExistingActive = Boolean(existing && existing.status === 'active');

      if (isExistingActive && existing && existing.category === 'food') {
        const coreChanged =
          existing.title !== title.trim() ||
          existing.priceMinor !== Math.max(10, Number(priceRupees) || 50) * 100 ||
          existing.publicLocation.id !== locationId;
        if (!coreChanged) {
          await rahiService.createOrUpdateListing(buildPayload('active', resolvedProviderId));
          await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
          if (resolvedProviderId) {
            await queryClient.invalidateQueries({ queryKey: ['provider-listings', resolvedProviderId] });
          }
          addToast({ title: 'Availability updated (free)', variant: 'success' });
          navigate(`/provider/services/${existing.id}`);
          return;
        }
      }

      const saved = await rahiService.createOrUpdateListing(
        buildPayload(existing?.status === 'active' ? 'active' : 'draft', resolvedProviderId),
      );
      clearListingDraft('food');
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

  const toggleAllergen = (item: string) => {
    setAllergenStatus('declared');
    setSelectedAllergens((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const stepNumber = (stepIdx + 2) as 2 | 3 | 4;
  const payableRupees = Math.round(
    (existingQuery.data?.listing.status === 'active'
      ? PROVIDER_PLANS.food.paidEditFeeMinor
      : PROVIDER_PLANS.food.priceMinor) / 100,
  );
  const questionHeading =
    stepIdx === 0
      ? 'Tell us about your food'
      : stepIdx === 1
        ? 'Add photos'
        : 'Review & Publish';

  const previewListing = buildPayload('active') as FoodListing;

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
              label="What are you selling?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Poha, Veg Thali, Samosa"
              required
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-medium text-[#111827]">
                  Description (optional)
                </span>
                <button
                  type="button"
                  onClick={handleSuggestDescription}
                  className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                >
                  <Sparkles size={12} />
                  Suggest text
                </button>
              </div>
              <TextAreaField
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Freshly prepared at home with mild spices."
              />
            </div>

            <TextField
              label="Price per plate (₹)"
              type="number"
              inputMode="numeric"
              min={10}
              value={priceRupees}
              onChange={(e) => setPriceRupees(e.target.value)}
              placeholder="30"
              required
            />

            <div className="space-y-2">
              <p className="text-[14px] font-medium text-[#111827]">Veg or Non-Veg</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsVeg(true)}
                  className={cn(
                    'flex min-h-[50px] items-center justify-center gap-2 rounded-[12px] border-[1.5px] text-[15px] font-semibold transition-colors cursor-pointer',
                    isVeg
                      ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                      : 'border-[#D1D5DB] bg-white text-[#475569]',
                  )}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" aria-hidden="true" />
                  Veg
                </button>
                <button
                  type="button"
                  onClick={() => setIsVeg(false)}
                  className={cn(
                    'flex min-h-[50px] items-center justify-center gap-2 rounded-[12px] border-[1.5px] text-[15px] font-semibold transition-colors cursor-pointer',
                    !isVeg
                      ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]'
                      : 'border-[#D1D5DB] bg-white text-[#475569]',
                  )}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[#B91C1C]" aria-hidden="true" />
                  Non-Veg
                </button>
              </div>
            </div>

            <SelectField
              label="Location"
              value={locationId}
              onValueChange={setLocationId}
              options={PRESET_INDIAN_LOCATIONS.map((loc) => ({
                value: loc.id,
                label: `${loc.area}, ${loc.city}`,
              }))}
            />

            {/* Expandable Section: Availability & Other Details */}
            <div className="border-t border-[#E5E7EB] pt-2">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className="flex min-h-[48px] w-full items-center justify-between py-2 text-left text-[15px] font-semibold text-[#111827] cursor-pointer"
              >
                <span>Availability &amp; other details</span>
                <ChevronDown
                  size={18}
                  className={cn('text-[#475569] transition-transform', moreOpen && 'rotate-180')}
                />
              </button>

              {moreOpen && (
                <div className="space-y-5 pt-3">
                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label="Available quantity"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={availableServings}
                      onChange={(e) => setAvailableServings(e.target.value)}
                      placeholder="15"
                    />
                    <TextField
                      label="Serving size (optional)"
                      value={portionSize}
                      onChange={(e) => setPortionSize(e.target.value)}
                      placeholder="1 full plate"
                    />
                  </div>

                  <DatePicker
                    label="Available date"
                    value={availableDate}
                    onChange={setAvailableDate}
                    category="food"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label="From time"
                      value={availableFrom}
                      onChange={(e) => setAvailableFrom(e.target.value)}
                      placeholder="8:30 AM"
                    />
                    <TextField
                      label="Until time"
                      value={availableUntil}
                      onChange={(e) => setAvailableUntil(e.target.value)}
                      placeholder="11:30 AM"
                    />
                  </div>

                  <div className="space-y-2">
                    <p className="text-[14px] font-medium text-[#111827]">Meal category</p>
                    <div className="flex flex-wrap gap-2">
                      {MEAL_CHOICES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setMealType(cat.id)}
                          className={cn(
                            'min-h-[38px] rounded-full px-3.5 text-[14px] font-semibold transition-colors cursor-pointer',
                            mealType === cat.id
                              ? 'bg-[#1E3A8A] text-white'
                              : 'bg-[#F5F6F8] text-[#374151]',
                          )}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsHomemade((v) => !v)}
                      className={cn(
                        'flex flex-col items-center gap-1.5 rounded-[12px] px-2 py-3 text-[14px] font-semibold cursor-pointer',
                        isHomemade ? 'bg-[#EFF6FF] text-[#1E3A8A]' : 'bg-[#F5F6F8] text-[#475569]',
                      )}
                    >
                      <Home size={18} />
                      Homemade
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllowPickup((v) => !v)}
                      className={cn(
                        'flex flex-col items-center gap-1.5 rounded-[12px] px-2 py-3 text-[14px] font-semibold cursor-pointer',
                        allowPickup ? 'bg-[#EFF6FF] text-[#1E3A8A]' : 'bg-[#F5F6F8] text-[#475569]',
                      )}
                    >
                      <ShoppingBag size={18} />
                      Pickup
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllowDelivery((v) => !v)}
                      className={cn(
                        'flex flex-col items-center gap-1.5 rounded-[12px] px-2 py-3 text-[14px] font-semibold cursor-pointer',
                        allowDelivery
                          ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                          : 'bg-[#F5F6F8] text-[#475569]',
                      )}
                    >
                      <Truck size={18} />
                      Delivery
                    </button>
                  </div>

                  <TextAreaField
                    label="Exact pickup address (hidden until unlock)"
                    rows={2}
                    value={privateAddress}
                    onChange={(e) => setPrivateAddress(e.target.value)}
                  />

                  <div className="space-y-2">
                    <p className="text-[14px] font-medium text-[#111827]">
                      Allergens (optional)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {ALLERGEN_OPTIONS.map((item) => {
                        const active =
                          allergenStatus === 'declared' && selectedAllergens.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleAllergen(item)}
                            className={cn(
                              'inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 text-[14px] font-semibold cursor-pointer',
                              active
                                ? 'bg-[#1E3A8A] text-white'
                                : 'bg-[#F5F6F8] text-[#374151]',
                            )}
                          >
                            {active && <Check size={12} />}
                            {item}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          setAllergenStatus('none');
                          setSelectedAllergens([]);
                        }}
                        className={cn(
                          'min-h-[38px] rounded-full px-3 text-[14px] font-semibold cursor-pointer',
                          allergenStatus === 'none'
                            ? 'bg-[#15803D] text-white'
                            : 'bg-[#F5F6F8] text-[#374151]',
                        )}
                      >
                        No allergens
                      </button>
                    </div>
                  </div>

                  <TextField
                    label="FSSAI number (optional)"
                    value={fssaiNumber}
                    onChange={(e) => setFssaiNumber(e.target.value)}
                    placeholder="14-digit FSSAI registration"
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
            photos={photos}
            onChange={setPhotos}
            maxPhotos={4}
            minPhotos={1}
            accentColor={theme.primaryHex}
          />
        )}

        {/* STEP 4 OF 4: REVIEW & PUBLISH */}
        {stepIdx === 2 && (
          <ReviewAndPublishStep
            category="food"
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
        categoryHint="food"
        onApplyDraft={handleApplyAI}
        exportInitialState={exportAiInitialState}
      />
    </>
  );
}
