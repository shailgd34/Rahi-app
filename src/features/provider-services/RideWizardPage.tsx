import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  Car,
  Check,
  ChevronDown,
  Snowflake,
} from 'lucide-react';
import type { RideListing, VehicleInfo } from '@/types/domain';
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
import { CheckboxField, SelectField } from '@/components/ui/Controls';
import { CameraCapture, type CapturedPhoto } from '@/components/shared/CameraCapture';
import { WizardShell } from './WizardShell';
import { FloatingAIButton } from './FloatingAIButton';
import { ReviewAndPublishStep } from './ReviewAndPublishStep';
import { PROVIDER_PLANS } from './providerPlans';
import { ProviderAIAssistantSheet, type AIDraftPatch } from './ProviderAIAssistantSheet';
import { cn } from '@/utils/cn';

const VEHICLE_CHOICE_CARDS: Array<{
  id: 'auto' | 'car' | 'taxi' | 'bike';
  label: string;
  mappedType: VehicleInfo['vehicleType'];
}> = [
  { id: 'auto', label: 'Auto', mappedType: 'two_wheeler' },
  { id: 'car', label: 'Car', mappedType: 'hatchback' },
  { id: 'taxi', label: 'Taxi', mappedType: 'sedan' },
  { id: 'bike', label: 'Bike', mappedType: 'suv' },
];

interface RideWizardExportProps {
  exportStepIdx?: number;
  exportMoreOpen?: boolean;
  exportAiOpen?: boolean;
  exportPhotos?: CapturedPhoto[];
}

export function RideWizardPage({
  exportStepIdx,
  exportMoreOpen = false,
  exportAiOpen = false,
  exportPhotos,
}: RideWizardExportProps = {}) {
  const { id: editListingId } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const { listingDrafts, saveListingDraft, clearListingDraft } = useProviderStore();
  const addToast = useUIStore((s) => s.addToast);
  const theme = SERVICE_THEMES.ride;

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

  const savedDraft = !editListingId ? listingDrafts.ride : undefined;
  const savedVehicles = useMemo(
    () => provider?.savedVehicles ?? [],
    [provider?.savedVehicles],
  );

  // 0 = Step 2 of 4 (Details & Vehicle), 1 = Step 3 of 4 (Photos), 2 = Step 4 of 4 (Preview & Publish)
  const [stepIdx, setStepIdx] = useState<number>(() =>
    exportStepIdx ?? Math.min(2, savedDraft?.step ?? 0),
  );
  const [aiOpen, setAiOpen] = useState(exportAiOpen);

  const [originId, setOriginId] = useState<string>(
    () =>
      PRESET_INDIAN_LOCATIONS.find((l) => l.id === currentLocation.id)?.id ??
      PRESET_INDIAN_LOCATIONS[0]!.id,
  );
  const [destinationId, setDestinationId] = useState<string>(PRESET_INDIAN_LOCATIONS[4]!.id);
  const [title, setTitle] = useState<string>(
    () => (savedDraft?.data.title as string) || 'Indore to Bhopal',
  );
  const [departureDate, setDepartureDate] = useState<string>(() =>
    new Date(Date.now() + 86400 * 1000).toISOString().slice(0, 10),
  );
  const [departureTime, setDepartureTime] = useState<string>('08:00');
  const [availableSeats, setAvailableSeats] = useState<string>(
    () => (savedDraft?.data.availableSeats as string) || '3',
  );
  const [priceRupees, setPriceRupees] = useState<string>(
    () => (savedDraft?.data.priceRupees as string) || '320',
  );

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('new');
  const [vehicleChoice, setVehicleChoice] = useState<'auto' | 'car' | 'taxi' | 'bike'>('car');
  const [makeModel, setMakeModel] = useState<string>('Maruti Swift');
  const [plateLastFour, setPlateLastFour] = useState<string>('4821');
  const [acAvailable, setAcAvailable] = useState<boolean>(true);
  const [luggagePolicy, setLuggagePolicy] =
    useState<RideListing['luggagePolicy']>('medium_suitcase');
  const [moreOpen, setMoreOpen] = useState<boolean>(exportMoreOpen);
  const [smokingAllowed, setSmokingAllowed] = useState<boolean>(false);
  const [petsAllowed, setPetsAllowed] = useState<boolean>(false);
  const [driverNotes, setDriverNotes] = useState<string>('');
  const [docPhotos, setDocPhotos] = useState<CapturedPhoto[]>([]);
  const [vehiclePhotos, setVehiclePhotos] = useState<CapturedPhoto[]>(exportPhotos ?? []);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (savedVehicles.length > 0 && selectedVehicleId === 'new' && !editListingId) {
      const first = savedVehicles[0]!;
      setSelectedVehicleId(first.id);
      setMakeModel(first.makeModel);
      setPlateLastFour(first.plateLastFour);
      setAcAvailable(first.acAvailable);
    }
  }, [savedVehicles, selectedVehicleId, editListingId]);

  useEffect(() => {
    const existing = existingQuery.data?.listing;
    if (existing && existing.category === 'ride') {
      setTitle(existing.title);
      setOriginId(existing.origin.id);
      setDestinationId(existing.destination.id);
      setDepartureDate(existing.departureAt.slice(0, 10));
      setDepartureTime(existing.departureAt.slice(11, 16) || '08:00');
      setPriceRupees(String(Math.round(existing.priceMinor / 100)));
      setMakeModel(existing.vehicle.makeModel);
      setPlateLastFour(existing.vehicle.plateLastFour);
      setAvailableSeats(String(existing.availableSeats));
      setAcAvailable(existing.vehicle.acAvailable);
      setLuggagePolicy(existing.luggagePolicy);
      setSmokingAllowed(Boolean(existing.smokingAllowed));
      setPetsAllowed(Boolean(existing.petsAllowed));
      setDriverNotes(existing.description);
      setVehiclePhotos(
        existing.images.map((url, idx) => ({
          id: `existing-${idx}`,
          dataUrl: url,
          label: idx === 0 ? 'Front' : `Angle ${idx + 1}`,
          capturedAt: existing.updatedAt,
          source: 'simulated_camera_demo',
        })),
      );
    }
  }, [existingQuery.data]);

  const originLoc = PRESET_INDIAN_LOCATIONS.find((l) => l.id === originId) ?? PRESET_INDIAN_LOCATIONS[0]!;
  const destLoc =
    PRESET_INDIAN_LOCATIONS.find((l) => l.id === destinationId) ?? PRESET_INDIAN_LOCATIONS[4]!;

  const handleApplyAI = (patch: AIDraftPatch) => {
    if (patch.title) setTitle(patch.title);
    if (patch.priceRupees) setPriceRupees(patch.priceRupees);
    if (patch.quantity) setAvailableSeats(patch.quantity);
    if (patch.vehicleType)
      setVehicleChoice(patch.vehicleType === 'two_wheeler' ? 'bike' : patch.vehicleType);
    if (patch.originArea) {
      const m = PRESET_INDIAN_LOCATIONS.find((l) =>
        l.area.toLowerCase().includes(patch.originArea!.toLowerCase()),
      );
      if (m) setOriginId(m.id);
    }
    if (patch.destinationArea) {
      const m = PRESET_INDIAN_LOCATIONS.find((l) =>
        l.city.toLowerCase().includes(patch.destinationArea!.toLowerCase()),
      );
      if (m) setDestinationId(m.id);
    }
    addToast({ title: 'AI ride details applied', variant: 'success' });
  };

  const mappedVehicleType =
    VEHICLE_CHOICE_CARDS.find((c) => c.id === vehicleChoice)?.mappedType ?? 'sedan';

  const needsConditionalDocs =
    selectedVehicleId === 'new' &&
    provider?.categoryVerification.ride !== 'approved' &&
    !editListingId;

  const buildPayload = (status: RideListing['status'], providerIdOverride?: string): ListingInput => {
    const departureIso = new Date(`${departureDate}T${departureTime || '08:00'}:00`).toISOString();
    return {
      id: editListingId || undefined,
      providerId: providerIdOverride || provider?.id || 'prv-2',
      category: 'ride',
      title: title.trim() || `${originLoc.area} to ${destLoc.city}`,
      description:
        driverNotes.trim() ||
        `${makeModel} ride from ${originLoc.area} to ${destLoc.city}. Clean & punctual.`,
      images:
        vehiclePhotos.length > 0
          ? vehiclePhotos.map((p) => p.dataUrl)
          : ['/assets/rides/ride-sedan.jpg'],
      publicLocation: originLoc,
      privateAddress: `Exact pickup spot near ${originLoc.area}`,
      priceMinor: Math.max(20, Number(priceRupees) || 250) * 100,
      currency: 'INR',
      status,
      viewCount: existingQuery.data?.listing.viewCount ?? 0,
      unlockCount: existingQuery.data?.listing.unlockCount ?? 0,
      saveCount: existingQuery.data?.listing.saveCount ?? 0,
      publishingFeePaid: existingQuery.data?.listing.publishingFeePaid ?? false,
      contactPreferences: ['chat', 'phone'],
      origin: originLoc,
      destination: destLoc,
      routeStops: [],
      departureAt: departureIso,
      estimatedDurationMinutes: 180,
      availableSeats: Math.max(1, Number(availableSeats) || 3),
      totalSeats: Math.max(Number(availableSeats) || 3, 4),
      vehicle: {
        id: selectedVehicleId !== 'new' ? selectedVehicleId : `veh-${Date.now()}`,
        makeModel: makeModel.trim() || 'Maruti Swift',
        vehicleType: mappedVehicleType,
        color: 'White',
        plateLastFour: plateLastFour.trim() || '4821',
        seatsCapacity: 4,
        acAvailable,
      },
      pickupPoints: [originLoc.area],
      dropoffPoints: [destLoc.area, destLoc.city],
      luggagePolicy,
      smokingAllowed,
      petsAllowed,
      flexiblePickup: true,
      expiresAt: departureIso,
    };
  };

  const handleSaveAndExit = async () => {
    saveListingDraft('ride', stepIdx, { title, priceRupees, availableSeats });
    if (title.trim().length >= 3) {
      const resolvedId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'ride')).id : undefined);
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

    if (stepIdx === 0 && provider && selectedVehicleId === 'new') {
      const savedVeh = await rahiService.saveProviderVehicle(provider.id, {
        makeModel: makeModel.trim(),
        vehicleType: mappedVehicleType,
        color: 'White',
        plateLastFour: plateLastFour.trim(),
        seatsCapacity: 4,
        acAvailable,
      });
      setSelectedVehicleId(savedVeh.id);
      await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
    }

    if (stepIdx < 2) {
      const next = stepIdx + 1;
      setStepIdx(next);
      saveListingDraft('ride', next, { title, priceRupees, availableSeats });
      return;
    }

    setSubmitting(true);
    try {
      const resolvedProviderId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'ride')).id : undefined);

      const existing = existingQuery.data?.listing;
      const isExistingActive = Boolean(existing && existing.status === 'active');

      const saved = await rahiService.createOrUpdateListing(
        buildPayload(existing?.status === 'active' ? 'active' : 'draft', resolvedProviderId),
      );
      clearListingDraft('ride');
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
      ? PROVIDER_PLANS.ride.paidEditFeeMinor
      : PROVIDER_PLANS.ride.priceMinor) / 100,
  );
  const questionHeading =
    stepIdx === 0
      ? 'Where is your ride going?'
      : stepIdx === 1
        ? 'Add photos'
        : 'Review & Publish';

  const previewListing = buildPayload('active') as RideListing;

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
            <SelectField
              label="From"
              value={originId}
              onValueChange={(val) => {
                setOriginId(val);
                const from = PRESET_INDIAN_LOCATIONS.find((l) => l.id === val);
                if (from) setTitle(`${from.area} to ${destLoc.city}`);
              }}
              options={PRESET_INDIAN_LOCATIONS.map((l) => ({
                value: l.id,
                label: `${l.area}, ${l.city}`,
              }))}
            />

            <SelectField
              label="To"
              value={destinationId}
              onValueChange={(val) => {
                setDestinationId(val);
                const to = PRESET_INDIAN_LOCATIONS.find((l) => l.id === val);
                if (to) setTitle(`${originLoc.area} to ${to.city}`);
              }}
              options={PRESET_INDIAN_LOCATIONS.map((l) => ({
                value: l.id,
                label: `${l.area}, ${l.city}`,
              }))}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DatePicker
                label="Travel date"
                value={departureDate}
                onChange={setDepartureDate}
                category="ride"
              />
              <TextField
                label="Travel time"
                type="time"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
              />
            </div>

            <TextField
              label="Price per seat (₹)"
              type="number"
              inputMode="numeric"
              min={20}
              value={priceRupees}
              onChange={(e) => setPriceRupees(e.target.value)}
              placeholder="320"
            />

            <div className="space-y-2">
              <p className="text-[14px] font-medium text-[#111827]">Available seats</p>
              <div className="grid grid-cols-6 gap-2">
                {[1, 2, 3, 4, 5, 6].map((n) => {
                  const active = String(n) === availableSeats;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAvailableSeats(String(n))}
                      className={cn(
                        'flex min-h-[48px] items-center justify-center rounded-[12px] border-[1.5px] text-[15px] font-semibold transition-colors cursor-pointer',
                        active
                          ? 'border-[#7209B7] bg-[#7209B7] text-white'
                          : 'border-[#D1D5DB] bg-white text-[#111827]',
                      )}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expandable Section: Vehicle, Route & Luggage Details */}
            <div className="border-t border-[#E5E7EB] pt-2">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className="flex min-h-[48px] w-full items-center justify-between py-2 text-left text-[15px] font-semibold text-[#111827] cursor-pointer"
              >
                <span>Vehicle, luggage &amp; other details</span>
                <ChevronDown
                  size={18}
                  className={cn('text-[#475569] transition-transform', moreOpen && 'rotate-180')}
                />
              </button>

              {moreOpen && (
                <div className="space-y-5 pt-3">
                  <TextField
                    label="Trip title (optional)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Indore to Bhopal"
                  />

                  {savedVehicles.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[14px] font-medium text-[#111827]">Registered vehicle</p>
                      {savedVehicles.map((veh) => {
                        const active = selectedVehicleId === veh.id;
                        return (
                          <button
                            key={veh.id}
                            type="button"
                            onClick={() => {
                              setSelectedVehicleId(veh.id);
                              setMakeModel(veh.makeModel);
                              setPlateLastFour(veh.plateLastFour);
                              setAcAvailable(veh.acAvailable);
                            }}
                            className={cn(
                              'flex w-full items-center justify-between rounded-[12px] border-[1.5px] p-3 text-left cursor-pointer',
                              active
                                ? 'border-[#7209B7] bg-[#FAF5FF] text-[#7209B7]'
                                : 'border-[#E5E7EB] bg-white text-[#111827]',
                            )}
                          >
                            <div className="flex items-center gap-2.5">
                              <Car size={18} />
                              <div>
                                <p className="text-[14px] font-semibold">{veh.makeModel}</p>
                                <p className="text-[14px] text-[#475569]">**** {veh.plateLastFour}</p>
                              </div>
                            </div>
                            {active && <Check size={17} />}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setSelectedVehicleId('new')}
                        className="text-[14px] font-semibold text-[#7209B7] hover:underline cursor-pointer"
                      >
                        + Use another vehicle
                      </button>
                    </div>
                  )}

                  {selectedVehicleId === 'new' && (
                    <>
                      <div className="space-y-2">
                        <p className="text-[14px] font-medium text-[#111827]">Vehicle type</p>
                        <div className="grid grid-cols-4 gap-2">
                          {VEHICLE_CHOICE_CARDS.map((card) => (
                            <button
                              key={card.id}
                              type="button"
                              onClick={() => setVehicleChoice(card.id)}
                              className={cn(
                                'min-h-[44px] rounded-[12px] border-[1.5px] px-2 text-[14px] font-semibold cursor-pointer',
                                vehicleChoice === card.id
                                  ? 'border-[#7209B7] bg-[#7209B7] text-white'
                                  : 'border-[#D1D5DB] bg-white text-[#374151]',
                              )}
                            >
                              {card.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <TextField
                          label="Vehicle name"
                          value={makeModel}
                          onChange={(e) => setMakeModel(e.target.value)}
                          placeholder="Maruti Swift"
                        />
                        <TextField
                          label="Plate last 4"
                          inputMode="numeric"
                          value={plateLastFour}
                          onChange={(e) =>
                            setPlateLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))
                          }
                          maxLength={4}
                          placeholder="4821"
                        />
                      </div>
                    </>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAcAvailable((v) => !v)}
                      className={cn(
                        'flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] border-[1.5px] text-[14px] font-semibold cursor-pointer',
                        acAvailable
                          ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                          : 'border-[#D1D5DB] bg-white text-[#475569]',
                      )}
                    >
                      <Snowflake size={16} />
                      {acAvailable ? 'AC Available' : 'Non-AC'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLuggagePolicy((p) =>
                          p === 'medium_suitcase'
                            ? 'small_bag'
                            : p === 'small_bag'
                              ? 'no_luggage'
                              : 'medium_suitcase',
                        )
                      }
                      className="flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] border-[1.5px] border-[#D1D5DB] bg-white px-2 text-[14px] font-semibold text-[#111827] cursor-pointer"
                    >
                      <Briefcase size={16} />
                      {luggagePolicy === 'medium_suitcase'
                        ? 'Luggage OK'
                        : luggagePolicy === 'small_bag'
                          ? 'Small bag'
                          : 'No luggage'}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <CheckboxField
                      checked={smokingAllowed}
                      onCheckedChange={setSmokingAllowed}
                      label="Smoking allowed"
                    />
                    <CheckboxField
                      checked={petsAllowed}
                      onCheckedChange={setPetsAllowed}
                      label="Pets allowed"
                    />
                  </div>

                  <TextAreaField
                    label="Pickup note (optional)"
                    rows={2}
                    value={driverNotes}
                    onChange={(e) => setDriverNotes(e.target.value)}
                    placeholder="Preferred pickup square or landmark"
                  />

                  {needsConditionalDocs && (
                    <CameraCapture
                      photos={docPhotos}
                      onChange={setDocPhotos}
                      maxPhotos={2}
                      minPhotos={1}
                      guidedSlots={['Driving Licence', 'Vehicle RC']}
                      accentColor={theme.primaryHex}
                      title="Driver & Vehicle Docs (Private)"
                      description="Tap Take Photo · hidden from riders."
                      fallbackSampleUrls={['/assets/rides/ride-sedan.jpg']}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3 OF 4: ADD PHOTOS */}
        {stepIdx === 1 && (
          <CameraCapture
            variant="grid"
            photos={vehiclePhotos}
            onChange={setVehiclePhotos}
            maxPhotos={4}
            minPhotos={1}
            guidedSlots={['Front', 'Interior', 'Back']}
            accentColor={theme.primaryHex}
          />
        )}

        {/* STEP 4 OF 4: REVIEW & PUBLISH */}
        {stepIdx === 2 && (
          <ReviewAndPublishStep
            category="ride"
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
        categoryHint="ride"
        onApplyDraft={handleApplyAI}
      />
    </>
  );
}
