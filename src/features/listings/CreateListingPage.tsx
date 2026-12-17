import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Car,
  CheckCircle,
  FloppyDisk,
  ForkKnife,
  House,
  ShieldWarning,
} from '@phosphor-icons/react';
import type { Listing, PaymentMethod, ServiceCategory, Transaction } from '@/types/domain';
import type { ListingInput } from '@/services/interfaces';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useProviderStore } from '@/stores/useProviderStore';
import { useUIStore } from '@/stores/useUIStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { formatCurrencyMinor } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { CheckboxField, SelectField } from '@/components/ui/Controls';
import { ProgressStepper } from '@/components/ui/Feedback';
import { BottomSheet } from '@/components/ui/Overlay';
import { FileUploadControl, type UploadedMockFile } from '@/components/shared/FileUploadControl';
import { PaymentSummaryCard } from '@/components/shared/PaymentSummaryCard';
import { cn } from '@/utils/cn';

const DEFAULT_IMAGES: Record<ServiceCategory, string> = {
  food: '/assets/food/food-thali.jpg',
  ride: '/assets/rides/ride-sedan.jpg',
  stay: '/assets/stays/stay-room.jpg',
};

export function CreateListingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const { listingDrafts, saveListingDraft, clearListingDraft } = useProviderStore();
  const addToast = useUIStore((s) => s.addToast);

  const [category, setCategory] = useState<ServiceCategory>('food');
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceRupees, setPriceRupees] = useState('120');
  const [locationId, setLocationId] = useState(PRESET_INDIAN_LOCATIONS[0]!.id);
  const [privateAddress, setPrivateAddress] = useState('');
  const [files, setFiles] = useState<UploadedMockFile[]>([]);
  const [declared, setDeclared] = useState(false);

  // Food fields
  const [cuisine, setCuisine] = useState('North Indian Home-Style');
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'tiffin'>('lunch');
  const [foodVeg, setFoodVeg] = useState(true);
  const [foodHomemade, setFoodHomemade] = useState(true);
  const [foodFreshlyCooked, setFoodFreshlyCooked] = useState(true);
  const [foodPickup, setFoodPickup] = useState(true);
  const [foodDelivery, setFoodDelivery] = useState(true);
  const [portionSize, setPortionSize] = useState('1 full thali');
  const [servings, setServings] = useState('6');
  const [allergens, setAllergens] = useState('Dairy (ghee)');

  // Ride fields
  const [destinationId, setDestinationId] = useState(PRESET_INDIAN_LOCATIONS[4]!.id);
  const [departureDate, setDepartureDate] = useState(
    new Date(Date.now() + 86400 * 1000).toISOString().slice(0, 10),
  );
  const [departureTime, setDepartureTime] = useState('08:00');
  const [seats, setSeats] = useState('3');
  const [vehicleModel, setVehicleModel] = useState('Maruti Suzuki Ciaz');
  const [plateLastFour, setPlateLastFour] = useState('4821');
  const [rideAc, setRideAc] = useState(true);
  const [rideMusic, setRideMusic] = useState(true);
  const [rideCharging, setRideCharging] = useState(true);
  const [rideFuel, setRideFuel] = useState<'petrol' | 'diesel' | 'cng' | 'electric' | 'hybrid'>('petrol');
  const [rideLuggage, setRideLuggage] = useState<'small_bag' | 'medium_suitcase' | 'no_luggage'>('medium_suitcase');
  const [rideSmoking, setRideSmoking] = useState(false);
  const [ridePets, setRidePets] = useState(false);
  const [rideFlexiblePickup, setRideFlexiblePickup] = useState(true);

  // Stay fields
  const [propertyType, setPropertyType] = useState<'private_room' | 'shared_room' | 'studio' | '1bhk'>('private_room');
  const [depositRupees, setDepositRupees] = useState('5000');
  const [furnishing, setFurnishing] = useState<'furnished' | 'semi_furnished' | 'unfurnished'>('furnished');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    'Wi-Fi',
    'RO Water',
    'Hot Water',
  ]);
  const [preferredTenants, setPreferredTenants] = useState<'anyone' | 'students' | 'working_professionals' | 'families'>('anyone');
  const [stayPets, setStayPets] = useState(false);
  const [staySmoking, setStaySmoking] = useState(false);
  const [stayGuests, setStayGuests] = useState(true);

  // Payment & moderation
  const [savedListing, setSavedListing] = useState<Listing | null>(null);
  const [paySheetOpen, setPaySheetOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payTx, setPayTx] = useState<Transaction | null>(null);
  const [payErr, setPayErr] = useState<string | null>(null);
  const [publishedDone, setPublishedDone] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
  });

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });

  const editListingQuery = useQuery({
    queryKey: ['edit-listing', editId],
    queryFn: () =>
      editId
        ? rahiService.getListingDetail(editId, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(editId),
  });

  useEffect(() => {
    const existing = editListingQuery.data?.listing;
    if (existing) {
      setCategory(existing.category);
      setTitle(existing.title);
      setDescription(existing.description);
      setPriceRupees(String(Math.round(existing.priceMinor / 100)));
      setLocationId(existing.publicLocation.id);
      setPrivateAddress(existing.privateAddress || '');
      if (existing.category === 'food') {
        setCuisine(existing.cuisine);
        setMealType(existing.mealType);
        setFoodVeg(existing.dietary.includes('veg'));
        setFoodHomemade(existing.isHomemade !== false);
        setFoodFreshlyCooked(existing.isFreshlyCooked !== false);
        setFoodPickup(existing.fulfillmentOptions.includes('pickup'));
        setFoodDelivery(existing.fulfillmentOptions.includes('local_delivery'));
        setPortionSize(existing.portionSize);
        setServings(String(existing.availableServings));
        setAllergens(existing.allergens.join(', '));
      } else if (existing.category === 'ride') {
        setDestinationId(existing.destination.id);
        setSeats(String(existing.availableSeats));
        setVehicleModel(existing.vehicle.makeModel);
        setPlateLastFour(existing.vehicle.plateLastFour);
        setRideAc(existing.vehicle.acAvailable);
        setRideMusic(Boolean(existing.vehicle.musicSystem));
        setRideCharging(Boolean(existing.vehicle.chargingPort));
        setRideFuel(existing.vehicle.fuelType ?? 'petrol');
        setRideLuggage(existing.luggagePolicy);
        setRideSmoking(Boolean(existing.smokingAllowed));
        setRidePets(Boolean(existing.petsAllowed));
        setRideFlexiblePickup(Boolean(existing.flexiblePickup));
      } else if (existing.category === 'stay') {
        setPropertyType(existing.propertyType === '2bhk' || existing.propertyType === 'pg' ? 'studio' : existing.propertyType);
        setDepositRupees(String(Math.round(existing.depositMinor / 100)));
        setFurnishing(existing.furnishing);
        setSelectedAmenities(existing.amenities);
        setPreferredTenants(existing.preferredTenants);
        setStayPets(Boolean(existing.petsAllowed));
        setStaySmoking(Boolean(existing.smokingAllowed));
        setStayGuests(existing.guestsAllowed !== false);
      }
      return;
    }

    const draft = listingDrafts[category];
    if (draft && !title) {
      const d = draft.data;
      if (typeof d.title === 'string') setTitle(d.title);
      if (typeof d.description === 'string') setDescription(d.description);
      if (typeof d.priceRupees === 'string') setPriceRupees(d.priceRupees);
    }
  }, [editListingQuery.data, category, listingDrafts, title]);

  const provider = providerQuery.data;
  const isVerifiedForCategory = provider?.categoryVerification[category] === 'approved';
  const publishFeeMinor = settingsQuery.data?.listingPublishFeeMinor ?? 2900;

  const buildListingPayload = (status: Listing['status']): ListingInput => {
    const publicLoc =
      PRESET_INDIAN_LOCATIONS.find((l) => l.id === locationId) ?? PRESET_INDIAN_LOCATIONS[0]!;
    const images =
      files.map((f) => f.previewUrl).filter((u): u is string => Boolean(u)).length > 0
        ? files.map((f) => f.previewUrl!).filter(Boolean)
        : [DEFAULT_IMAGES[category]];

    const base = {
      id: editId ?? savedListing?.id,
      providerId: provider?.id ?? 'prv-1',
      title: title.trim() || `${category.toUpperCase()} Listing`,
      description: description.trim() || 'Fresh local service shared via Rahi.',
      images,
      publicLocation: publicLoc,
      privateAddress: privateAddress.trim() || `${publicLoc.area}, ${publicLoc.city}`,
      priceMinor: Math.max(2000, Math.round(Number(priceRupees || 100) * 100)),
      currency: 'INR' as const,
      status,
      viewCount: savedListing?.viewCount ?? 0,
      unlockCount: savedListing?.unlockCount ?? 0,
      saveCount: savedListing?.saveCount ?? 0,
      publishingFeePaid: savedListing?.publishingFeePaid ?? false,
      publishingTransactionId: savedListing?.publishingTransactionId,
      contactPreferences: ['chat', 'phone'] as ('chat' | 'phone' | 'whatsapp')[],
      expiresAt: new Date(Date.now() + 14 * 86400 * 1000).toISOString(),
    };

    if (category === 'food') {
      const fulfillments: ('pickup' | 'local_delivery')[] = [];
      if (foodPickup) fulfillments.push('pickup');
      if (foodDelivery) fulfillments.push('local_delivery');
      if (fulfillments.length === 0) fulfillments.push('pickup');

      return {
        ...base,
        category: 'food',
        cuisine,
        mealType,
        dietary: [foodVeg ? 'veg' : 'non_veg'],
        allergens: allergens.split(',').map((s) => s.trim()).filter(Boolean),
        portionSize,
        availableServings: Number(servings || 5),
        prepTimeMinutes: 20,
        availableFrom: '11:30 AM',
        availableUntil: '2:30 PM',
        fulfillmentOptions: fulfillments,
        isHomemade: foodHomemade,
        isFreshlyCooked: foodFreshlyCooked,
      };
    }

    if (category === 'ride') {
      const destLoc =
        PRESET_INDIAN_LOCATIONS.find((l) => l.id === destinationId) ?? PRESET_INDIAN_LOCATIONS[4]!;
      return {
        ...base,
        category: 'ride',
        origin: publicLoc,
        destination: destLoc,
        routeStops: ['Bypass Highway'],
        departureAt: new Date(`${departureDate}T${departureTime}:00`).toISOString(),
        estimatedDurationMinutes: 180,
        availableSeats: Number(seats || 2),
        totalSeats: Number(seats || 3),
        vehicle: {
          ...(provider?.savedVehicles?.[0] ?? {
            id: 'veh-custom',
            vehicleType: 'sedan',
            color: 'Silver',
            seatsCapacity: 4,
          }),
          makeModel: vehicleModel,
          plateLastFour: plateLastFour || '4821',
          acAvailable: rideAc,
          musicSystem: rideMusic,
          chargingPort: rideCharging,
          fuelType: rideFuel,
        },
        pickupPoints: [publicLoc.area],
        dropoffPoints: [destLoc.area],
        luggagePolicy: rideLuggage,
        smokingAllowed: rideSmoking,
        petsAllowed: ridePets,
        flexiblePickup: rideFlexiblePickup,
      };
    }

    return {
      ...base,
      category: 'stay',
      propertyType,
      billingPeriod: 'month',
      depositMinor: Math.max(0, Math.round(Number(depositRupees || 0) * 100)),
      furnishing,
      amenities: selectedAmenities.length > 0 ? selectedAmenities : ['Wi-Fi'],
      availableFrom: new Date(Date.now() + 86400 * 1000).toISOString(),
      minStayLabel: 'Minimum 1 month',
      bedrooms: 1,
      bathrooms: 1,
      houseRules: ['Quiet hours after 10:30 PM'],
      preferredTenants,
      petsAllowed: stayPets,
      smokingAllowed: staySmoking,
      guestsAllowed: stayGuests,
    };
  };

  const handleSaveDraft = async () => {
    saveListingDraft(category, step, { title, description, priceRupees });
    const created = await rahiService.createOrUpdateListing(buildListingPayload('draft'));
    setSavedListing(created);
    await queryClient.invalidateQueries({ queryKey: ['provider-listings'] });
    addToast({ title: 'Draft saved', variant: 'success' });
  };

  const handleProceedToPublish = async () => {
    if (!isVerifiedForCategory) {
      addToast({
        title: 'Verification required first',
        description: `Complete ${category} verification before publishing.`,
        variant: 'warning',
      });
      return;
    }
    const draftSaved = await rahiService.createOrUpdateListing(buildListingPayload('draft'));
    setSavedListing(draftSaved);
    setPayTx(null);
    setPayErr(null);
    setPaySheetOpen(true);
  };

  const handleConfirmPublishPayment = async ({
    method,
    simulateOutcome,
  }: {
    method: PaymentMethod;
    simulateOutcome: 'success' | 'failed' | 'pending';
  }) => {
    if (!currentUser || !savedListing || paying) return;
    setPaying(true);
    setPayErr(null);
    try {
      const res = await rahiService.processListingPublishPayment({
        userId: currentUser.id,
        listingId: savedListing.id,
        method,
        idempotencyKey: `tx-pub-${savedListing.id}-${Date.now()}`,
        simulateOutcome,
      });
      setPayTx(res.transaction);
      if (res.transaction.status === 'succeeded') {
        clearListingDraft(category);
        await queryClient.invalidateQueries({ queryKey: ['provider-listings'] });
      }
    } catch (err) {
      setPayErr(err instanceof Error ? err.message : 'Unable to process publishing payment');
    } finally {
      setPaying(false);
    }
  };

  if (publishedDone) {
    return (
      <div className="mx-auto max-w-lg rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-6 text-center space-y-4">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--rahi-success-tint)] text-[var(--rahi-success-fg)]">
          <CheckCircle className="h-8 w-8" weight="fill" />
        </span>
        <h1 className="type-h2 text-[var(--rahi-fg)]">Listing Submitted for Review</h1>
        <p className="type-body text-[var(--rahi-fg-muted)]">
          Your {category} listing is now in the moderation queue. Approve it in the Admin console (<code>/admin</code>) to make it live in Customer Discovery immediately.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <Button variant="secondary" fullWidth onClick={() => navigate('/provider/listings')}>
            Manage Listings
          </Button>
          <Button fullWidth onClick={() => navigate('/admin')}>
            Review in Admin Console
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="type-h1 text-[var(--rahi-fg)]">
            {editId ? 'Edit Listing' : 'Create New Listing'}
          </h1>
          <p className="type-body text-[var(--rahi-fg-muted)]">
            Publishing fee: {formatCurrencyMinor(publishFeeMinor, 'INR', language)} (charged only after verification).
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleSaveDraft}>
          <FloppyDisk className="h-4 w-4" />
          Save Draft
        </Button>
      </header>

      {/* Category Picker */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: 'food', label: 'Food', icon: ForkKnife },
            { id: 'ride', label: 'Ride', icon: Car },
            { id: 'stay', label: 'Stay', icon: House },
          ] as const
        ).map((c) => {
          const Icon = c.icon;
          const active = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              disabled={Boolean(editId)}
              onClick={() => setCategory(c.id)}
              className={cn(
                'flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--rahi-radius-card)] border px-3 py-2 type-body font-semibold cursor-pointer',
                active
                  ? 'border-[var(--rahi-action-primary)] bg-[var(--rahi-surface-alt)] text-[var(--rahi-action-primary)]'
                  : 'border-[var(--rahi-border)] hover:bg-[var(--rahi-surface)]',
              )}
            >
              <Icon className="h-4 w-4" weight={active ? 'fill' : 'regular'} />
              {c.label}
            </button>
          );
        })}
      </div>

      {!isVerifiedForCategory && (
        <div className="flex items-start justify-between gap-3 rounded-[var(--rahi-radius-card)] border border-[var(--rahi-warning)]/40 bg-[var(--rahi-warning-tint)] p-4 text-[var(--rahi-warning-fg)]">
          <div className="flex items-start gap-2">
            <ShieldWarning className="h-5 w-5 shrink-0 mt-0.5" weight="fill" />
            <div className="type-caption">
              <p className="font-semibold">
                {category.toUpperCase()} verification is {provider?.categoryVerification[category] ?? 'unverified'}
              </p>
              <p>You can save a draft now, but publishing payment stays locked until verified.</p>
            </div>
          </div>
          <Link to="/provider/verification" className="shrink-0">
            <Button size="sm" variant="secondary">
              Verify
            </Button>
          </Link>
        </div>
      )}

      <ProgressStepper steps={['Details', 'Specifics & Photos', 'Preview & Publish']} currentStep={step} />

      <div className="rounded-[var(--rahi-radius-card)] border border-[var(--rahi-border)] p-5 space-y-4">
        {step === 0 && (
          <>
            <TextField
              label="Listing Title"
              placeholder={
                category === 'food'
                  ? 'e.g. Homemade Gujarati Dal-Dhokli Meal'
                  : category === 'ride'
                    ? 'e.g. Indore to Bhopal Morning Sedan Ride'
                    : 'e.g. Bright Furnished Room near Vijay Nagar'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <TextAreaField
              label="Description"
              placeholder="Share clear, honest details for neighbours…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={
                  category === 'stay'
                    ? 'Monthly Rent (₹)'
                    : category === 'ride'
                      ? 'Contribution per seat (₹)'
                      : 'Price (₹)'
                }
                type="number"
                value={priceRupees}
                onChange={(e) => setPriceRupees(e.target.value)}
              />
              <SelectField
                label="Public Neighbourhood (Shown before unlock)"
                value={locationId}
                onValueChange={setLocationId}
                options={PRESET_INDIAN_LOCATIONS.map((l) => ({ value: l.id, label: l.label }))}
              />
            </div>
            <TextField
              label="Private Exact Address / Pickup Spot (Hidden until unlocked)"
              placeholder="e.g. Flat 201, Rose Residency, Lane 4"
              value={privateAddress}
              onChange={(e) => setPrivateAddress(e.target.value)}
              helperText="Customers only see this after paying the ₹9 contact unlock fee."
            />
          </>
        )}

        {step === 1 && (
          <>
            {category === 'food' && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Cuisine" value={cuisine} onChange={(e) => setCuisine(e.target.value)} />
                  <SelectField
                    label="Meal Type"
                    value={mealType}
                    onValueChange={(v) => setMealType(v as typeof mealType)}
                    options={[
                      { value: 'breakfast', label: 'Breakfast' },
                      { value: 'lunch', label: 'Lunch' },
                      { value: 'dinner', label: 'Dinner' },
                      { value: 'snacks', label: 'Snacks' },
                      { value: 'tiffin', label: 'Daily Tiffin' },
                    ]}
                  />
                  <TextField label="Portion Size" value={portionSize} onChange={(e) => setPortionSize(e.target.value)} />
                  <TextField label="Available Servings" type="number" value={servings} onChange={(e) => setServings(e.target.value)} />
                  <TextField
                    label="Declared Allergens (comma separated)"
                    value={allergens}
                    onChange={(e) => setAllergens(e.target.value)}
                    className="sm:col-span-2"
                  />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 pt-1">
                  <CheckboxField label="Pure Vegetarian" checked={foodVeg} onCheckedChange={setFoodVeg} />
                  <CheckboxField label="Homemade" checked={foodHomemade} onCheckedChange={setFoodHomemade} />
                  <CheckboxField label="Freshly cooked" checked={foodFreshlyCooked} onCheckedChange={setFoodFreshlyCooked} />
                  <CheckboxField label="Takeaway available" checked={foodPickup} onCheckedChange={setFoodPickup} />
                  <CheckboxField label="Local delivery available" checked={foodDelivery} onCheckedChange={setFoodDelivery} />
                </div>
              </div>
            )}

            {category === 'ride' && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    label="Destination"
                    value={destinationId}
                    onValueChange={setDestinationId}
                    options={PRESET_INDIAN_LOCATIONS.map((l) => ({ value: l.id, label: l.label }))}
                  />
                  <TextField label="Available Seats" type="number" value={seats} onChange={(e) => setSeats(e.target.value)} />
                  <DatePicker
                    label="Travel Date"
                    value={departureDate}
                    onChange={setDepartureDate}
                    category="ride"
                    title="Select travel date"
                  />
                  <TextField label="Departure Time" type="time" value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} />
                  <TextField label="Vehicle Model" value={vehicleModel} onChange={(e) => setVehicleModel(e.target.value)} />
                  <TextField label="Plate Last 4 Digits" maxLength={4} value={plateLastFour} onChange={(e) => setPlateLastFour(e.target.value)} />
                  <SelectField
                    label="Fuel Type"
                    value={rideFuel}
                    onValueChange={(v) => setRideFuel(v as typeof rideFuel)}
                    options={[
                      { value: 'petrol', label: 'Petrol' },
                      { value: 'diesel', label: 'Diesel' },
                      { value: 'cng', label: 'CNG' },
                      { value: 'electric', label: 'Electric' },
                      { value: 'hybrid', label: 'Hybrid' },
                    ]}
                  />
                  <SelectField
                    label="Luggage Space"
                    value={rideLuggage}
                    onValueChange={(v) => setRideLuggage(v as typeof rideLuggage)}
                    options={[
                      { value: 'medium_suitcase', label: 'Medium suitcase' },
                      { value: 'small_bag', label: 'Small cabin bag' },
                      { value: 'no_luggage', label: 'No luggage' },
                    ]}
                  />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 pt-1">
                  <CheckboxField label="Air conditioned (AC)" checked={rideAc} onCheckedChange={setRideAc} />
                  <CheckboxField label="Music system" checked={rideMusic} onCheckedChange={setRideMusic} />
                  <CheckboxField label="Charging port" checked={rideCharging} onCheckedChange={setRideCharging} />
                  <CheckboxField label="Flexible pickup points" checked={rideFlexiblePickup} onCheckedChange={setRideFlexiblePickup} />
                  <CheckboxField label="Smoking allowed" checked={rideSmoking} onCheckedChange={setRideSmoking} />
                  <CheckboxField label="Pets allowed" checked={ridePets} onCheckedChange={setRidePets} />
                </div>
              </div>
            )}

            {category === 'stay' && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    label="Property Type"
                    value={propertyType}
                    onValueChange={(v) => setPropertyType(v as typeof propertyType)}
                    options={[
                      { value: 'private_room', label: 'Private Room' },
                      { value: 'shared_room', label: 'Shared Room' },
                      { value: 'studio', label: 'Studio' },
                      { value: '1bhk', label: '1 BHK' },
                    ]}
                  />
                  <SelectField
                    label="Furnishing"
                    value={furnishing}
                    onValueChange={(v) => setFurnishing(v as typeof furnishing)}
                    options={[
                      { value: 'furnished', label: 'Furnished' },
                      { value: 'semi_furnished', label: 'Semi-furnished' },
                      { value: 'unfurnished', label: 'Unfurnished' },
                    ]}
                  />
                  <TextField label="Security Deposit (₹)" type="number" value={depositRupees} onChange={(e) => setDepositRupees(e.target.value)} />
                  <SelectField
                    label="Preferred Tenants"
                    value={preferredTenants}
                    onValueChange={(v) => setPreferredTenants(v as typeof preferredTenants)}
                    options={[
                      { value: 'anyone', label: 'Anyone welcome' },
                      { value: 'students', label: 'Students' },
                      { value: 'working_professionals', label: 'Working professionals' },
                      { value: 'families', label: 'Families' },
                    ]}
                  />
                </div>

                <div>
                  <p className="mb-2 type-label text-[var(--rahi-fg)]">Amenities</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Wi-Fi',
                      'AC',
                      'TV',
                      'Kitchen',
                      'Refrigerator',
                      'Washing Machine',
                      'Balcony',
                      'Parking',
                      'Power Backup',
                      'Hot Water',
                      'Lift',
                      'RO Water',
                    ].map((amenity) => {
                      const active = selectedAmenities.includes(amenity);
                      return (
                        <button
                          key={amenity}
                          type="button"
                          onClick={() =>
                            setSelectedAmenities((prev) =>
                              prev.includes(amenity)
                                ? prev.filter((item) => item !== amenity)
                                : [...prev, amenity],
                            )
                          }
                          className={cn(
                            'rounded-full px-3 py-1.5 text-[14px] font-medium transition-colors cursor-pointer min-h-[36px]',
                            active
                              ? 'bg-[#DB2777] text-white'
                              : 'bg-[#F5F6F8] text-[#374151] hover:bg-[#E5E7EB]',
                          )}
                        >
                          {amenity}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-3 pt-1">
                  <CheckboxField label="Pets allowed" checked={stayPets} onCheckedChange={setStayPets} />
                  <CheckboxField label="Smoking allowed" checked={staySmoking} onCheckedChange={setStaySmoking} />
                  <CheckboxField label="Daytime guests allowed" checked={stayGuests} onCheckedChange={setStayGuests} />
                </div>
              </div>
            )}

            <FileUploadControl
              label="Listing Photos (Optional — uses curated local photo if empty)"
              allowPdf={false}
              files={files}
              onAddFile={(f) => setFiles((prev) => [...prev, f])}
              onRemoveFile={(id) => setFiles((prev) => prev.filter((x) => x.id !== id))}
            />
          </>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-[var(--rahi-radius-badge)] bg-[var(--rahi-surface)] p-4 space-y-2">
              <p className="type-caption font-semibold uppercase text-[var(--rahi-action-primary)]">
                Listing Preview ({category})
              </p>
              <h2 className="type-title text-[var(--rahi-fg)]">{title || 'Untitled Listing'}</h2>
              <p className="type-body text-[var(--rahi-fg-muted)]">{description}</p>
              <p className="type-body font-bold">
                ₹{priceRupees} · Public area:{' '}
                {PRESET_INDIAN_LOCATIONS.find((l) => l.id === locationId)?.label}
              </p>
            </div>

            <CheckboxField
              label={
                category === 'food'
                  ? 'I confirm clean preparation practices and accurate allergen disclosures.'
                  : category === 'ride'
                    ? 'I confirm valid licence/insurance and safe ride-sharing conduct.'
                    : 'I confirm ownership or authorisation to list this accommodation.'
              }
              checked={declared}
              onCheckedChange={setDeclared}
            />
          </div>
        )}

        <div className="flex gap-3 pt-2">
          {step > 0 && (
            <Button variant="secondary" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          {step < 2 ? (
            <Button fullWidth onClick={() => setStep((s) => s + 1)}>
              Continue
            </Button>
          ) : (
            <Button
              fullWidth
              disabled={!declared || !isVerifiedForCategory || title.trim().length < 4}
              onClick={handleProceedToPublish}
            >
              Pay {formatCurrencyMinor(publishFeeMinor, 'INR', language)} & Submit
            </Button>
          )}
        </div>
      </div>

      <BottomSheet
        open={paySheetOpen}
        onOpenChange={setPaySheetOpen}
        title="Publishing Fee Payment"
        description="Complete simulated ₹29 publishing fee to submit for moderation"
      >
        <PaymentSummaryCard
          purpose="listing_publish"
          listingTitle={title || 'Listing'}
          amountMinor={publishFeeMinor}
          isSubmitting={paying}
          resultTx={payTx}
          errorMessage={payErr}
          onConfirm={handleConfirmPublishPayment}
          onClose={() => setPaySheetOpen(false)}
          onSuccessContinue={() => {
            setPaySheetOpen(false);
            setPublishedDone(true);
          }}
        />
      </BottomSheet>
    </div>
  );
}
