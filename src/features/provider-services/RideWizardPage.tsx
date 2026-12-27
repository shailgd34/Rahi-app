import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Armchair,
  BatteryCharging,
  Briefcase,
  Calendar,
  Camera,
  Car,
  Check,
  ChevronDown,
  Clock,
  Info,
  MapPin,
  Music,
  Navigation,
  Plane,
  Plus,
  Route,
  ShieldCheck,
  Snowflake,
  UserCheck,
  X,
} from 'lucide-react';
import type { AvailabilityFrequency, RideListing, WeekdayCode } from '@/types/domain';
import type { ListingInput } from '@/services/interfaces';
import { rahiService } from '@/services/mock/rahiService';
import { getEffectiveCommissionPercentage } from '@/utils/pricing';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useProviderStore } from '@/stores/useProviderStore';
import { useTaxiPrototypeStore, type TaxiTripTypeId } from '@/stores/useTaxiPrototypeStore';
import { useUIStore } from '@/stores/useUIStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { CheckboxField, SelectField } from '@/components/ui/Controls';
import { CameraCapture, type CapturedPhoto } from '@/components/shared/CameraCapture';
import { WizardShell } from './WizardShell';
import { FloatingAIButton } from './FloatingAIButton';
import { ReviewAndPublishStep } from './ReviewAndPublishStep';
import { CommissionPricingPreviewCard } from './CommissionPricingPreviewCard';
import { ProviderAIAssistantSheet, type AIDraftPatch } from './ProviderAIAssistantSheet';
import { FieldInfoPopover } from './FieldInfoPopover';
import { StepperField } from './StepperField';
import { RideAddVehicleSheet, type RideVehicleDraft } from './RideAddVehicleSheet';
import { RideAddDriverSheet, type RideDriverDraft } from './RideAddDriverSheet';
import { cn } from '@/utils/cn';

const WEEKDAYS_LIST: WeekdayCode[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const RIDE_FACILITY_ITEMS = [
  { id: 'AC', label: 'AC', icon: Snowflake },
  { id: 'Luggage space', label: 'Luggage space', icon: Briefcase },
  { id: 'Charging port', label: 'Charging port', icon: BatteryCharging },
  { id: 'Music system', label: 'Music system', icon: Music },
];

const TAXI_TRIP_TYPE_OPTIONS: Array<{
  id: TaxiTripTypeId;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
}> = [
  { id: 'local', label: 'Local Trips', icon: Navigation },
  { id: 'outstation', label: 'Outstation', icon: Route },
  { id: 'hourly', label: 'Hourly Rental', icon: Clock },
  { id: 'airport', label: 'Airport Pickup', icon: Plane },
];

const SERVICE_CITIES = [
  { value: 'Indore', label: 'Indore' },
  { value: 'Bhopal', label: 'Bhopal' },
  { value: 'Ujjain', label: 'Ujjain' },
  { value: 'Dewas', label: 'Dewas' },
  { value: 'Pune', label: 'Pune' },
  { value: 'Jaipur', label: 'Jaipur' },
];

interface RideWizardExportProps {
  variant?: 'wizard' | 'desktop';
  exportStepIdx?: number;
  exportMoreOpen?: boolean;
  exportAiOpen?: boolean;
  exportPhotos?: CapturedPhoto[];
}

export function RideWizardPage({
  variant = 'wizard',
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
  const addTaxiService = useTaxiPrototypeStore((s) => s.addTaxiService);
  const addTaxiDriverToStore = useTaxiPrototypeStore((s) => s.addTaxiDriver);
  const addToast = useUIStore((s) => s.addToast);
  const theme = SERVICE_THEMES.ride;

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
  });
  const rideCommissionPct = getEffectiveCommissionPercentage(
    'ride',
    settingsQuery.data?.commissionConfig,
  );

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

  // 0 = Step 2 of 4 (Ride Details), 1 = Step 3 of 4 (Photos), 2 = Step 4 of 4 (Review & Publish)
  const [stepIdx, setStepIdx] = useState<number>(() =>
    exportStepIdx ?? Math.min(2, savedDraft?.step ?? 0),
  );
  const [aiOpen, setAiOpen] = useState(exportAiOpen);

  // Top-level Mode: Personal Ride (fixed route) vs Taxi Service (vehicle for hire)
  const [rideType, setRideType] = useState<NonNullable<RideListing['rideType']>>(
    () => (savedDraft?.data.rideType as NonNullable<RideListing['rideType']>) || 'personal_carpool',
  );
  const isTaxiMode = rideType === 'commercial_taxi';

  // ---------------- PERSONAL RIDE (FIXED ROUTE) STATES ----------------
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
  const [bookingMode, setBookingMode] = useState<'per_seat' | 'full_car'>('per_seat');
  const [priceRupees, setPriceRupees] = useState<string>(
    () => (savedDraft?.data.priceRupees as string) || '320',
  );
  const [fullCarPriceRupees, setFullCarPriceRupees] = useState<string>(
    () => (savedDraft?.data.fullCarPriceRupees as string) || '1800',
  );
  const [availableSeats, setAvailableSeats] = useState<string>(
    () => (savedDraft?.data.availableSeats as string) || '3',
  );
  const [showStopsInput, setShowStopsInput] = useState(false);
  const [stopDraftInput, setStopDraftInput] = useState('');
  const [routeStops, setRouteStops] = useState<string[]>([]);
  const [availabilityFreq, setAvailabilityFreq] = useState<AvailabilityFrequency>('one_time');
  const [selectedDays, setSelectedDays] = useState<WeekdayCode[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [moreOpen, setMoreOpen] = useState<boolean>(exportMoreOpen);
  const [smokingAllowed, setSmokingAllowed] = useState<boolean>(false);
  const [petsAllowed, setPetsAllowed] = useState<boolean>(false);
  const [driverNotes, setDriverNotes] = useState<string>('');

  // ---------------- TAXI SERVICE (VEHICLE FOR HIRE) STATES ----------------
  const [businessName, setBusinessName] = useState<string>(
    () => (savedDraft?.data.businessName as string) || provider?.businessName || '',
  );
  const [taxiCity, setTaxiCity] = useState<string>(() => currentLocation.city || 'Indore');
  const [taxiServiceArea, setTaxiServiceArea] = useState<string>(
    () => `${currentLocation.area || 'Vijay Nagar'} & Nearby`,
  );
  const [taxiPassengerCapacity, setTaxiPassengerCapacity] = useState<string>('4');
  const [taxiTripTypes, setTaxiTripTypes] = useState<TaxiTripTypeId[]>(['local', 'outstation']);
  const [localRatePerKm, setLocalRatePerKm] = useState<string>('16');
  const [outstationRatePerKm, setOutstationRatePerKm] = useState<string>('13');
  const [hourlyRentalRate, setHourlyRentalRate] = useState<string>('350');
  const [airportPickupPrice, setAirportPickupPrice] = useState<string>('499');
  const [moreTaxiPricingOpen, setMoreTaxiPricingOpen] = useState<boolean>(false);
  const [minBookingCharge, setMinBookingCharge] = useState<string>('250');
  const [waitingChargePerHr, setWaitingChargePerHr] = useState<string>('100');
  const [tollsPolicy, setTollsPolicy] = useState<'actuals' | 'included'>('actuals');
  const [taxiDays, setTaxiDays] = useState<WeekdayCode[]>([
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Sun',
  ]);
  const [available24Hours, setAvailable24Hours] = useState<boolean>(true);
  const [workingHoursFrom, setWorkingHoursFrom] = useState<string>('06:00');
  const [workingHoursUntil, setWorkingHoursUntil] = useState<string>('23:00');
  const [taxiAvailableStatus, setTaxiAvailableStatus] = useState<boolean>(true);

  // ---------------- SHARED VEHICLE & DRIVER STATES ----------------
  const [addedVehicles, setAddedVehicles] = useState<RideVehicleDraft[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('new');
  const [makeModel, setMakeModel] = useState<string>('Maruti Swift');
  const [plateLastFour, setPlateLastFour] = useState<string>('4821');
  const [vehicleFacilities, setVehicleFacilities] = useState<string[]>(['AC', 'Luggage space']);
  const [drivingLicenceInput, setDrivingLicenceInput] = useState<string>('');
  const [vehicleRcInput, setVehicleRcInput] = useState<string>('');

  const [drivers, setDrivers] = useState<RideDriverDraft[]>(() => [
    {
      id: 'drv-self',
      name: `${provider?.displayName || 'Rohan Verma'} (Self · Verified)`,
      phone: currentUser?.phone || '9893077881',
      licenceNumber: 'MP09 20180034912',
      photoUrl: '/assets/avatars/driver-rohan.jpg',
    },
    {
      id: 'drv-mahesh',
      name: 'Mahesh Solanki',
      phone: '9826055410',
      licenceNumber: 'MP09 20200081744',
      photoUrl: '/assets/avatars/driver-rohan.jpg',
    },
  ]);
  const [selectedDriverId, setSelectedDriverId] = useState<string>('drv-self');
  const [vehicleSheetOpen, setVehicleSheetOpen] = useState(false);
  const [driverSheetOpen, setDriverSheetOpen] = useState(false);
  const [vehiclePhotos, setVehiclePhotos] = useState<CapturedPhoto[]>(exportPhotos ?? []);

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);

  const combinedVehicles = useMemo(
    () => [
      ...savedVehicles.map((v) => ({
        id: v.id,
        makeModel: v.makeModel,
        plateLastFour: v.plateLastFour,
        seatsCapacity: v.seatsCapacity,
        acAvailable: v.acAvailable,
        label: `${v.makeModel} (****${v.plateLastFour})`,
      })),
      ...addedVehicles.map((v) => ({
        id: v.id,
        makeModel: v.makeModel,
        plateLastFour: v.plateLastFour,
        seatsCapacity: v.seatsCapacity,
        acAvailable: v.facilities.includes('AC'),
        label: `${v.makeModel} (${v.registrationNumber})`,
      })),
    ],
    [savedVehicles, addedVehicles],
  );

  useEffect(() => {
    if (isTaxiMode && !businessName && provider?.businessName) {
      setBusinessName(provider.businessName);
    }
  }, [isTaxiMode, businessName, provider?.businessName]);

  useEffect(() => {
    if (combinedVehicles.length > 0 && selectedVehicleId === 'new' && !editListingId) {
      const first = combinedVehicles[0]!;
      setSelectedVehicleId(first.id);
      setMakeModel(first.makeModel);
      setPlateLastFour(first.plateLastFour);
    }
  }, [combinedVehicles, selectedVehicleId, editListingId]);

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
      if (existing.rideType) setRideType(existing.rideType);
      if (existing.routeStops.length > 0) {
        setRouteStops(existing.routeStops);
        setShowStopsInput(true);
      }
      if (existing.availabilitySchedule) {
        setAvailabilityFreq(existing.availabilitySchedule.frequency);
        if (existing.availabilitySchedule.daysOfWeek?.length) {
          setSelectedDays(existing.availabilitySchedule.daysOfWeek);
        }
      }
      setVehicleFacilities(
        existing.vehicle.acAvailable
          ? ['AC', ...(existing.luggagePolicy !== 'no_luggage' ? ['Luggage space'] : [])]
          : existing.luggagePolicy !== 'no_luggage'
            ? ['Luggage space']
            : [],
      );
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
    if (patch.title) {
      if (isTaxiMode) setBusinessName(patch.title);
      else setTitle(patch.title);
    }
    if (patch.priceRupees) setPriceRupees(patch.priceRupees);
    if (patch.quantity) setAvailableSeats(patch.quantity);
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

  const toggleFacility = (id: string) => {
    setVehicleFacilities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleTaxiTripType = (id: TaxiTripTypeId) => {
    setTaxiTripTypes((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
    if (fieldErrors.tripTypes) {
      setFieldErrors((p) => ({ ...p, tripTypes: '' }));
    }
  };

  const toggleSelectedDay = (day: WeekdayCode, isTaxiList = false) => {
    const setter = isTaxiList ? setTaxiDays : setSelectedDays;
    setter((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day],
    );
  };

  const handleAddStop = () => {
    const trimmed = stopDraftInput.trim();
    if (!trimmed) return;
    if (!routeStops.includes(trimmed)) {
      setRouteStops((prev) => [...prev, trimmed]);
    }
    setStopDraftInput('');
  };

  const acAvailable = vehicleFacilities.includes('AC');
  const luggagePolicy: RideListing['luggagePolicy'] = vehicleFacilities.includes('Luggage space')
    ? 'medium_suitcase'
    : 'small_bag';

  const needsConditionalDocs =
    selectedVehicleId === 'new' &&
    provider?.categoryVerification.ride !== 'approved' &&
    !editListingId;

  const selectedDriver = drivers.find((d) => d.id === selectedDriverId) ?? drivers[0];

  const buildPayload = (status: RideListing['status'], providerIdOverride?: string): ListingInput => {
    const departureIso = new Date(`${departureDate}T${departureTime || '08:00'}:00`).toISOString();
    const primaryPrice =
      bookingMode === 'per_seat'
        ? Math.max(20, Number(priceRupees) || 320)
        : Math.max(100, Number(fullCarPriceRupees) || 1800);

    return {
      id: editListingId || undefined,
      providerId: providerIdOverride || provider?.id || 'prv-2',
      category: 'ride',
      title: title.trim() || `${originLoc.area} to ${destLoc.city}`,
      description: [
        driverNotes.trim() || `${makeModel} ride from ${originLoc.area} to ${destLoc.city}.`,
        bookingMode === 'full_car' ? `Full car booking ₹${fullCarPriceRupees}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      images:
        vehiclePhotos.length > 0
          ? vehiclePhotos.map((p) => p.dataUrl)
          : ['/assets/rides/indore-bhopal-sedan.webp'],
      publicLocation: originLoc,
      privateAddress: `Exact pickup spot near ${originLoc.area}`,
      priceMinor: primaryPrice * 100,
      currency: 'INR',
      status,
      viewCount: existingQuery.data?.listing.viewCount ?? 0,
      unlockCount: existingQuery.data?.listing.unlockCount ?? 0,
      saveCount: existingQuery.data?.listing.saveCount ?? 0,
      publishingFeePaid: existingQuery.data?.listing.publishingFeePaid ?? false,
      contactPreferences: ['chat', 'phone'],
      origin: originLoc,
      destination: destLoc,
      routeStops,
      departureAt: departureIso,
      rideType: 'personal_carpool',
      availabilitySchedule: {
        frequency: availabilityFreq,
        date: availabilityFreq === 'one_time' ? departureDate : undefined,
        startDate: availabilityFreq !== 'one_time' ? departureDate : undefined,
        daysOfWeek: availabilityFreq === 'selected_days' ? selectedDays : undefined,
        fromTime: departureTime || '08:00',
        capacity: Math.max(1, Number(availableSeats) || 3),
      },
      estimatedDurationMinutes: 180,
      availableSeats: Math.max(1, Number(availableSeats) || 3),
      totalSeats: Math.max(Number(availableSeats) || 3, 4),
      vehicle: {
        id: selectedVehicleId !== 'new' ? selectedVehicleId : `veh-${Date.now()}`,
        makeModel: makeModel.trim() || 'Maruti Swift',
        vehicleType: 'hatchback',
        color: 'White',
        plateLastFour: plateLastFour.trim() || '4821',
        seatsCapacity: Math.max(Number(availableSeats) || 4, 4),
        acAvailable,
      },
      pickupPoints: [originLoc.area, ...routeStops],
      dropoffPoints: [destLoc.area, destLoc.city],
      luggagePolicy,
      smokingAllowed,
      petsAllowed,
      flexiblePickup: true,
      expiresAt: departureIso,
    };
  };

  const handleSaveAndExit = async () => {
    saveListingDraft('ride', stepIdx, {
      title,
      priceRupees,
      fullCarPriceRupees,
      availableSeats,
      rideType,
      businessName,
    });
    if (!isTaxiMode && title.trim().length >= 3) {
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
    setFieldErrors({});
    return true;
  };

  const handleContinue = async () => {
    if (!validateCurrentStep()) return;

    if (stepIdx === 0 && provider && selectedVehicleId === 'new' && !isTaxiMode) {
      const savedVeh = await rahiService.saveProviderVehicle(provider.id, {
        makeModel: makeModel.trim(),
        vehicleType: 'hatchback',
        color: 'White',
        plateLastFour: plateLastFour.trim() || '4821',
        seatsCapacity: Math.max(4, Number(availableSeats) || 4),
        acAvailable,
      });
      setSelectedVehicleId(savedVeh.id);
      await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
    }

    if (stepIdx < 2) {
      const next = stepIdx + 1;
      setStepIdx(next);
      saveListingDraft('ride', next, {
        title,
        priceRupees,
        fullCarPriceRupees,
        availableSeats,
        rideType,
        businessName,
      });
      return;
    }

    setSubmitting(true);
    try {
      // Taxi Service prototype publish -> adds directly into Taxi Dispatch Fleet store
      if (isTaxiMode) {
        addTaxiService({
          providerId: provider?.id || 'prv-2',
          businessOrDriverName: businessName.trim() || 'City Taxi Service',
          serviceCity: taxiCity,
          serviceArea: taxiServiceArea.trim() || taxiCity,
          vehicleName: makeModel.trim() || 'Maruti Dzire Sedan',
          vehicleCategory: 'sedan',
          registrationNumber: `MP09 TA ${plateLastFour || '4821'}`,
          passengerCapacity: Math.max(1, Number(taxiPassengerCapacity) || 4),
          facilities: vehicleFacilities,
          photoUrl: vehiclePhotos[0]?.dataUrl || '/assets/rides/indore-bhopal-sedan.webp',
          tripTypes: taxiTripTypes,
          rates: {
            localPerKm: taxiTripTypes.includes('local') ? Number(localRatePerKm) || 16 : undefined,
            outstationPerKm: taxiTripTypes.includes('outstation')
              ? Number(outstationRatePerKm) || 13
              : undefined,
            hourlyRate: taxiTripTypes.includes('hourly') ? Number(hourlyRentalRate) || 350 : undefined,
            airportPrice: taxiTripTypes.includes('airport')
              ? Number(airportPickupPrice) || 499
              : undefined,
            minBookingCharge: Number(minBookingCharge) || undefined,
            waitingChargePerHr: Number(waitingChargePerHr) || undefined,
            tollsPolicy:
              tollsPolicy === 'actuals' ? 'Actual tolls & parking billed separately' : 'Tolls included',
          },
          availableDays: taxiDays,
          available24Hours,
          workingHoursFrom: available24Hours ? '00:00' : workingHoursFrom,
          workingHoursUntil: available24Hours ? '23:59' : workingHoursUntil,
          isAvailable: taxiAvailableStatus,
          driverName: selectedDriver?.name || provider?.displayName || 'Verified Driver',
          driverPhone: selectedDriver?.phone || currentUser?.phone || '9893077881',
        });
        clearListingDraft('ride');
        addToast({
          title: 'Taxi service is live for customer ride requests!',
          variant: 'success',
        });
        navigate('/provider', { replace: true });
        return;
      }

      const resolvedProviderId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'ride')).id : undefined);

      const existing = existingQuery.data?.listing;
      const isExistingActive = Boolean(existing && existing.status === 'active');
      const isRideVerified = Boolean(
        provider &&
          (provider.verificationStatus === 'approved' ||
            provider.categoryVerification.ride === 'approved'),
      );

      if (!isRideVerified && !isExistingActive) {
        await rahiService.createOrUpdateListing(buildPayload('draft', resolvedProviderId));
        clearListingDraft('ride');
        await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
        if (resolvedProviderId) {
          await queryClient.invalidateQueries({ queryKey: ['provider-listings', resolvedProviderId] });
        }
        addToast({
          title: 'Service draft saved. Complete verification to publish live.',
          variant: 'success',
        });
        navigate('/provider', { replace: true });
        return;
      }

      if (isExistingActive && existing) {
        await rahiService.createOrUpdateListing(buildPayload('active', resolvedProviderId));
        clearListingDraft('ride');
        await queryClient.invalidateQueries();
        addToast({ title: 'Ride updated cleanly', variant: 'success' });
        navigate(`/provider/services/${existing.id}`, { replace: true });
        return;
      }

      const saved = await rahiService.createOrUpdateListing(
        buildPayload('draft', resolvedProviderId),
      );
      if (currentUser) {
        await rahiService.publishProviderListing(saved.id, currentUser.id);
      }
      clearListingDraft('ride');
      await queryClient.invalidateQueries();
      navigate(`/provider/services/${saved.id}/published`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue');
    } finally {
      setSubmitting(false);
    }
  };

  const stepNumber = (stepIdx + 2) as 2 | 3 | 4;
  const questionHeading =
    stepIdx === 0
      ? isTaxiMode
        ? 'Offer a taxi for hire'
        : 'Where is your ride going?'
      : stepIdx === 1
        ? 'Add photos'
        : 'Review & Publish';

  const previewListing = buildPayload('active') as RideListing;
  const isVerifiedForRide = Boolean(
    provider &&
      (provider.verificationStatus === 'approved' ||
        provider.categoryVerification.ride === 'approved'),
  );

  const primaryCtaLabel =
    stepIdx === 2
      ? isTaxiMode
        ? 'Publish Taxi Service'
        : existingQuery.data?.listing.status === 'active'
          ? 'Save Changes'
          : isVerifiedForRide
            ? 'Publish Service'
            : 'Save as Draft'
      : 'Continue';

  const wizardBody = (
    <>
      {/* STEP 2 OF 4: FLAT CONDITIONAL PERSONAL RIDE vs TAXI SERVICE */}
      {stepIdx === 0 && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void handleContinue();
          }}
          className="space-y-4 pb-8"
        >
          {/* Top Selector: Personal Ride | Taxi Service */}
          <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Ride service type">
            <button
              type="button"
              role="radio"
              aria-checked={!isTaxiMode}
              onClick={() => {
                setRideType('personal_carpool');
                setError(null);
                setFieldErrors({});
              }}
              className={cn(
                'flex min-h-[46px] items-center justify-between gap-2 rounded-[12px] border px-3 text-[13.5px] font-semibold transition-colors cursor-pointer',
                !isTaxiMode
                  ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95] dark:border-violet-400 dark:bg-violet-950/40 dark:text-violet-200'
                  : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-[var(--rahi-surface)]',
              )}
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Car
                  size={18}
                  strokeWidth={1.9}
                  className={!isTaxiMode ? 'text-[#4C1D95] dark:text-violet-300' : 'text-[#64748B]'}
                />
                <span className="truncate">Personal Ride</span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                  !isTaxiMode
                    ? 'border-[#4C1D95] [background-image:var(--raahi-ride-gradient)] bg-[#4C1D95] text-white'
                    : 'border-[#CBD5E1] bg-white dark:border-slate-600',
                )}
              >
                {!isTaxiMode && <Check size={10} strokeWidth={3} />}
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={isTaxiMode}
              onClick={() => {
                setRideType('commercial_taxi');
                setError(null);
                setFieldErrors({});
              }}
              className={cn(
                'flex min-h-[46px] items-center justify-between gap-2 rounded-[12px] border px-3 text-[13.5px] font-semibold transition-colors cursor-pointer',
                isTaxiMode
                  ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95] dark:border-violet-400 dark:bg-violet-950/40 dark:text-violet-200'
                  : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-[var(--rahi-surface)]',
              )}
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Route
                  size={18}
                  strokeWidth={1.9}
                  className={isTaxiMode ? 'text-[#4C1D95] dark:text-violet-300' : 'text-[#64748B]'}
                />
                <span className="truncate">Taxi Service</span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                  isTaxiMode
                    ? 'border-[#4C1D95] [background-image:var(--raahi-ride-gradient)] bg-[#4C1D95] text-white'
                    : 'border-[#CBD5E1] bg-white dark:border-slate-600',
                )}
              >
                {isTaxiMode && <Check size={10} strokeWidth={3} />}
              </span>
            </button>
          </div>

          {!isTaxiMode ? (
            /* ==================== PERSONAL RIDE (FIXED-ROUTE CARPOOL) ==================== */
            <div
              className={cn(
                'grid grid-cols-1 gap-5',
                variant === 'desktop' && 'lg:grid-cols-12 lg:items-start',
              )}
            >
              {/* Left Column: Route, Date/Time, Vehicle */}
              <div className={cn('space-y-4', variant === 'desktop' && 'lg:col-span-7')}>
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    <MapPin size={18} strokeWidth={1.9} className="text-[#4C1D95]" />
                    <span>Route &amp; Schedule</span>
                    <FieldInfoPopover
                      accent="ride"
                      label="Route & Schedule"
                      content="Exact pickup address stays hidden until a passenger confirms & pays."
                    />
                  </h2>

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

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-3 text-[13px] font-medium text-[#475569]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={15} strokeWidth={1.9} className="text-[#4C1D95]" />
                        <span>Travel date</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={15} strokeWidth={1.9} className="text-[#4C1D95]" />
                        <span>Leaving time</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <TextField
                        label="Travel date"
                        type="date"
                        value={departureDate}
                        onChange={(e) => setDepartureDate(e.target.value)}
                      />
                      <TextField
                        label="Leaving time"
                        type="time"
                        value={departureTime}
                        onChange={(e) => setDepartureTime(e.target.value)}
                      />
                    </div>
                  </div>
                </section>

                {/* Vehicle & Seats */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    <Car size={18} strokeWidth={1.9} className="text-[#4C1D95]" />
                    <span>Vehicle &amp; Seats</span>
                  </h2>

                  {combinedVehicles.length > 0 && (
                    <SelectField
                      label="Saved vehicle"
                      value={selectedVehicleId}
                      onValueChange={(val) => {
                        setSelectedVehicleId(val);
                        const found = combinedVehicles.find((v) => v.id === val);
                        if (found) {
                          setMakeModel(found.makeModel);
                          setPlateLastFour(found.plateLastFour);
                        }
                      }}
                      options={[
                        ...combinedVehicles.map((v) => ({ value: v.id, label: v.label })),
                        { value: 'new', label: '+ Use another vehicle' },
                      ]}
                    />
                  )}

                  {selectedVehicleId === 'new' && (
                    <div className="grid grid-cols-2 gap-3">
                      <TextField
                        label="Vehicle name"
                        value={makeModel}
                        error={fieldErrors.makeModel || undefined}
                        onChange={(e) => {
                          setMakeModel(e.target.value);
                          if (fieldErrors.makeModel) setFieldErrors((p) => ({ ...p, makeModel: '' }));
                        }}
                        placeholder="Maruti Swift"
                      />
                      <TextField
                        label="Vehicle number (last 4)"
                        inputMode="numeric"
                        value={plateLastFour}
                        onChange={(e) =>
                          setPlateLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        maxLength={4}
                        placeholder="4821"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 pt-1">
                    <Armchair size={16} strokeWidth={1.9} className="text-[#4C1D95]" />
                    <span className="text-[13.5px] font-medium text-[#475569]">Seat availability</span>
                  </div>

                  <StepperField
                    accent="ride"
                    label="Available seats"
                    value={availableSeats}
                    onChange={setAvailableSeats}
                    min={1}
                    max={7}
                    step={1}
                    unitLabel="seats"
                  />

                  {needsConditionalDocs ? (
                    <div className="space-y-2.5 border-t border-[#F1F5F9] pt-3">
                      <p className="text-[13px] font-semibold text-[#4C1D95]">
                        Driving licence &amp; vehicle documents
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <TextField
                          label="Driving licence no."
                          value={drivingLicenceInput}
                          onChange={(e) => setDrivingLicenceInput(e.target.value.toUpperCase())}
                          placeholder="MP09 2019001234"
                        />
                        <TextField
                          label="Vehicle RC no."
                          value={vehicleRcInput}
                          onChange={(e) => setVehicleRcInput(e.target.value.toUpperCase())}
                          placeholder="MP09 AB 4821"
                        />
                      </div>
                    </div>
                  ) : (
                    provider && (
                      <div className="flex items-center gap-2 text-[12.5px] text-[#475569]">
                        <ShieldCheck size={15} className="shrink-0 text-[#15803D]" />
                        <span>
                          {provider.categoryVerification.ride === 'approved'
                            ? 'Driving licence & vehicle verification already approved.'
                            : 'Saved vehicle selected — documents already on file.'}
                        </span>
                      </div>
                    )
                  )}
                </section>
              </div>

              {/* Right Column: Facilities, Per Seat / Full Car Pricing, Conditional Extras */}
              <div
                className={cn(
                  'space-y-4',
                  variant === 'desktop' &&
                    'lg:col-span-5 lg:border-l lg:border-[#E5E7EB] lg:pl-6 dark:lg:border-slate-800',
                )}
              >
                <section
                  className={cn(
                    'space-y-2.5 pt-4',
                    variant === 'desktop'
                      ? 'border-t border-[#E5E7EB] lg:border-t-0 lg:pt-0 dark:border-slate-800'
                      : 'border-t border-[#E5E7EB] dark:border-slate-800',
                  )}
                >
                  <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    Vehicle facilities
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {RIDE_FACILITY_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const active = vehicleFacilities.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="checkbox"
                          aria-checked={active}
                          onClick={() => toggleFacility(item.id)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] border px-3 text-[13px] font-semibold cursor-pointer transition-colors',
                            active
                              ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95]'
                              : 'border-[#E5E7EB] bg-white text-[#475569]',
                          )}
                        >
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <Icon size={16} strokeWidth={1.9} className="shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          <span
                            className={cn(
                              'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                              active
                                ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                                : 'border-[#CBD5E1] bg-white',
                            )}
                          >
                            {active && <Check size={11} strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Booking Type & Pricing */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      Booking &amp; Pricing
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#475569] tabular-nums">
                      Raahi commission: {rideCommissionPct}%
                      <FieldInfoPopover
                        accent="ride"
                        align="right"
                        label="Raahi commission"
                        content={`Raahi deducts ${rideCommissionPct}% per completed booking. You keep ${100 - rideCommissionPct}%.`}
                      />
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Booking type">
                    {[
                      { id: 'per_seat' as const, label: 'Per Seat' },
                      { id: 'full_car' as const, label: 'Full Car' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={bookingMode === opt.id}
                        onClick={() => setBookingMode(opt.id)}
                        className={cn(
                          'min-h-[44px] rounded-[10px] border px-2 text-[13.5px] font-semibold cursor-pointer',
                          bookingMode === opt.id
                            ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95]'
                            : 'border-[#E5E7EB] bg-white text-[#475569]',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {bookingMode === 'per_seat' ? (
                    <div className="space-y-1">
                      <TextField
                        label="Price per seat (₹)"
                        type="number"
                        inputMode="numeric"
                        min={20}
                        value={priceRupees}
                        error={fieldErrors.priceRupees || undefined}
                        onChange={(e) => {
                          setPriceRupees(e.target.value);
                          if (fieldErrors.priceRupees) {
                            setFieldErrors((p) => ({ ...p, priceRupees: '' }));
                          }
                        }}
                        placeholder="e.g., 320"
                      />
                      <CommissionPricingPreviewCard
                        category="ride"
                        basePriceRupees={priceRupees}
                        unitLabel="seat"
                        showCommissionPct={false}
                      />
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <TextField
                        label="Full car price (₹)"
                        type="number"
                        inputMode="numeric"
                        min={100}
                        value={fullCarPriceRupees}
                        error={fieldErrors.fullCarPriceRupees || undefined}
                        onChange={(e) => {
                          setFullCarPriceRupees(e.target.value);
                          if (fieldErrors.fullCarPriceRupees) {
                            setFieldErrors((p) => ({ ...p, fullCarPriceRupees: '' }));
                          }
                        }}
                        placeholder="e.g., 1800"
                      />
                      <CommissionPricingPreviewCard
                        category="ride"
                        basePriceRupees={fullCarPriceRupees}
                        unitLabel="trip"
                        showCommissionPct={false}
                      />
                    </div>
                  )}
                </section>

                {/* Expandable Stops, Recurring Trips & Preferences */}
                <section className="border-t border-[#E5E7EB] pt-2 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setMoreOpen((v) => !v)}
                    className="flex min-h-[44px] w-full items-center justify-between text-left text-[15px] font-bold text-[#111827] cursor-pointer dark:text-[var(--rahi-fg)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Info size={18} strokeWidth={1.9} className="text-[#4C1D95]" />
                      <span>Stops, recurring trips &amp; preferences</span>
                    </span>
                    <ChevronDown
                      size={18}
                      className={cn('text-[#475569] transition-transform', moreOpen && 'rotate-180')}
                    />
                  </button>

                  {moreOpen && (
                    <div className="space-y-3.5 pt-2 pb-1">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[13.5px] font-semibold text-[#111827]">
                            Intermediate stops
                          </span>
                          {!showStopsInput && (
                            <button
                              type="button"
                              onClick={() => setShowStopsInput(true)}
                              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#4C1D95] hover:underline cursor-pointer"
                            >
                              <Plus size={14} /> Add Stop
                            </button>
                          )}
                        </div>

                        {showStopsInput && (
                          <div className="space-y-2">
                            <div className="flex gap-2">
                              <input
                                type="text"
                                aria-label="Stop city or locality"
                                placeholder="e.g., Dewas"
                                value={stopDraftInput}
                                onChange={(e) => setStopDraftInput(e.target.value)}
                                className="h-11 flex-1 rounded-[10px] border border-[#E5E7EB] bg-white px-3 text-[14px]"
                              />
                              <button
                                type="button"
                                onClick={handleAddStop}
                                className="h-11 rounded-[10px] bg-[#F5F3FF] px-3.5 text-[13.5px] font-semibold text-[#4C1D95] cursor-pointer"
                              >
                                Add
                              </button>
                            </div>
                            {routeStops.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {routeStops.map((stop) => (
                                  <span
                                    key={stop}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#F5F3FF] px-2.5 py-1 text-[12.5px] font-medium text-[#4C1D95]"
                                  >
                                    {stop}
                                    <button
                                      type="button"
                                      aria-label={`Remove stop ${stop}`}
                                      onClick={() =>
                                        setRouteStops((prev) => prev.filter((s) => s !== stop))
                                      }
                                      className="cursor-pointer"
                                    >
                                      <X size={12} />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2.5 border-t border-[#F1F5F9] pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#111827]">
                            <Calendar size={16} strokeWidth={1.9} className="text-[#4C1D95]" />
                            Recurring trip
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-label="Recurring trip"
                            aria-checked={availabilityFreq !== 'one_time'}
                            onClick={() =>
                              setAvailabilityFreq((prev) =>
                                prev === 'one_time' ? 'selected_days' : 'one_time',
                              )
                            }
                            className={cn(
                              'relative h-7 w-12 rounded-full transition-colors cursor-pointer',
                              availabilityFreq !== 'one_time' ? 'bg-[#4C1D95]' : 'bg-[#CBD5E1]',
                            )}
                          >
                            <span
                              className={cn(
                                'block h-5.5 w-5.5 translate-y-[3px] rounded-full bg-white transition-transform',
                                availabilityFreq !== 'one_time' ? 'translate-x-6' : 'translate-x-1',
                              )}
                            />
                          </button>
                        </div>

                        {availabilityFreq !== 'one_time' && (
                          <div className="grid grid-cols-7 gap-1.5">
                            {WEEKDAYS_LIST.map((day) => {
                              const active = selectedDays.includes(day);
                              return (
                                <button
                                  key={day}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => toggleSelectedDay(day, false)}
                                  className={cn(
                                    'min-h-[40px] rounded-[10px] border text-[12px] font-semibold cursor-pointer',
                                    active
                                      ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95]'
                                      : 'border-[#E5E7EB] bg-white text-[#475569]',
                                  )}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 border-t border-[#F1F5F9] pt-3">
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
                    </div>
                  )}
                </section>
              </div>
            </div>
          ) : (
            /* ==================== TAXI SERVICE (VEHICLE FOR HIRE — NO FIXED ROUTE) ==================== */
            <div
              className={cn(
                'grid grid-cols-1 gap-5',
                variant === 'desktop' && 'lg:grid-cols-12 lg:items-start',
              )}
            >
              {/* Left Column: Basic Details, Fleet & Documents */}
              <div className={cn('space-y-4', variant === 'desktop' && 'lg:col-span-7')}>
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    <Car size={18} strokeWidth={1.9} className="text-[#4C1D95]" />
                    <span>Basic Details</span>
                    <FieldInfoPopover
                      accent="ride"
                      label="Taxi Service Area"
                      content="Customers request pickup and destination anywhere inside your city or outstation."
                    />
                  </h2>

                  <TextField
                    label="Business or driver name"
                    value={businessName}
                    error={fieldErrors.businessName || undefined}
                    onChange={(e) => {
                      setBusinessName(e.target.value);
                      if (fieldErrors.businessName) {
                        setFieldErrors((p) => ({ ...p, businessName: '' }));
                      }
                    }}
                    placeholder="e.g., Malwa Comfort Cabs"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <SelectField
                      label="Service city"
                      value={taxiCity}
                      onValueChange={setTaxiCity}
                      options={SERVICE_CITIES}
                    />
                    <TextField
                      label="Service area"
                      value={taxiServiceArea}
                      error={fieldErrors.serviceArea || undefined}
                      onChange={(e) => {
                        setTaxiServiceArea(e.target.value);
                        if (fieldErrors.serviceArea) {
                          setFieldErrors((p) => ({ ...p, serviceArea: '' }));
                        }
                      }}
                      placeholder="Vijay Nagar & Nearby"
                    />
                  </div>
                </section>

                {/* Vehicle & Driver Details */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      <Car size={18} strokeWidth={1.9} className="text-[#4C1D95]" />
                      <span>Vehicle &amp; Drivers</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setVehicleSheetOpen(true)}
                      className="inline-flex min-h-[36px] items-center gap-1 text-[13px] font-semibold text-[#4C1D95] hover:underline cursor-pointer"
                    >
                      <Plus size={14} /> Add Vehicle
                    </button>
                  </div>

                  {combinedVehicles.length > 0 && (
                    <SelectField
                      label="Select vehicle"
                      value={selectedVehicleId}
                      onValueChange={(val) => {
                        setSelectedVehicleId(val);
                        const found = combinedVehicles.find((v) => v.id === val);
                        if (found) {
                          setMakeModel(found.makeModel);
                          setPlateLastFour(found.plateLastFour);
                        }
                      }}
                      options={[
                        ...combinedVehicles.map((v) => ({ value: v.id, label: v.label })),
                        { value: 'new', label: '+ Enter vehicle details' },
                      ]}
                    />
                  )}

                  {selectedVehicleId === 'new' && (
                    <div className="grid grid-cols-2 gap-3">
                      <TextField
                        label="Vehicle name"
                        value={makeModel}
                        onChange={(e) => setMakeModel(e.target.value)}
                        placeholder="Maruti Dzire Sedan"
                      />
                      <TextField
                        label="Reg. last 4 digits"
                        inputMode="numeric"
                        value={plateLastFour}
                        onChange={(e) =>
                          setPlateLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        maxLength={4}
                        placeholder="4821"
                      />
                    </div>
                  )}

                  <StepperField
                    accent="ride"
                    label="Passenger capacity"
                    value={taxiPassengerCapacity}
                    onChange={setTaxiPassengerCapacity}
                    min={1}
                    max={12}
                    step={1}
                    unitLabel="guests"
                  />

                  <div className="space-y-2 pt-1">
                    <p className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                      Vehicle facilities
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {RIDE_FACILITY_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const active = vehicleFacilities.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="checkbox"
                            aria-checked={active}
                            onClick={() => toggleFacility(item.id)}
                            className={cn(
                              'flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] border px-3 text-[13px] font-semibold cursor-pointer',
                              active
                                ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95]'
                                : 'border-[#E5E7EB] bg-white text-[#475569]',
                            )}
                          >
                            <span className="inline-flex min-w-0 items-center gap-1.5">
                              <Icon size={16} strokeWidth={1.9} className="shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </span>
                            <span
                              className={cn(
                                'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                                active
                                  ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                                  : 'border-[#CBD5E1] bg-white',
                              )}
                            >
                              {active && <Check size={11} strokeWidth={3} />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Driver & Applicable Documents */}
                  <div className="space-y-2 border-t border-[#F1F5F9] pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                        <UserCheck size={16} strokeWidth={1.9} className="text-[#4C1D95]" />
                        <span>Driver &amp; documents</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setDriverSheetOpen(true)}
                        className="inline-flex min-h-[36px] items-center gap-1 text-[13px] font-semibold text-[#4C1D95] hover:underline cursor-pointer"
                      >
                        <Plus size={14} /> Add Driver
                      </button>
                    </div>
                    <SelectField
                      label="Assigned driver"
                      value={selectedDriverId}
                      onValueChange={setSelectedDriverId}
                      options={drivers.map((d) => ({
                        value: d.id,
                        label: `${d.name} · ${d.phone}`,
                      }))}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <TextField
                        label="Commercial permit / RC"
                        value={vehicleRcInput}
                        onChange={(e) => setVehicleRcInput(e.target.value.toUpperCase())}
                        placeholder="MP09-TA-4821"
                      />
                      <TextField
                        label="Driver badge / licence"
                        value={drivingLicenceInput}
                        onChange={(e) => setDrivingLicenceInput(e.target.value.toUpperCase())}
                        placeholder="MP09 2019001234"
                      />
                    </div>
                  </div>
                </section>
              </div>

              {/* Right Column: Trip Types, Conditional Rates, Availability */}
              <div
                className={cn(
                  'space-y-4',
                  variant === 'desktop' &&
                    'lg:col-span-5 lg:border-l lg:border-[#E5E7EB] lg:pl-6 dark:lg:border-slate-800',
                )}
              >
                {/* Trip Types (Multi-select icon checkboxes) */}
                <section
                  className={cn(
                    'space-y-2.5 pt-4',
                    variant === 'desktop'
                      ? 'border-t border-[#E5E7EB] lg:border-t-0 lg:pt-0 dark:border-slate-800'
                      : 'border-t border-[#E5E7EB] dark:border-slate-800',
                  )}
                >
                  <h2 className="flex items-center gap-1 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    <span>Trip Types</span>
                    <FieldInfoPopover
                      accent="ride"
                      label="Trip Types"
                      content="Select every service you offer. Pricing fields appear only for selected trip types."
                    />
                  </h2>

                  <div className="grid grid-cols-2 gap-2">
                    {TAXI_TRIP_TYPE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const checked = taxiTripTypes.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggleTaxiTripType(opt.id)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] border px-3 text-[13px] font-semibold cursor-pointer transition-colors',
                            checked
                              ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95]'
                              : 'border-[#E5E7EB] bg-white text-[#475569]',
                          )}
                        >
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <Icon size={16} strokeWidth={1.9} className="shrink-0" />
                            <span className="truncate">{opt.label}</span>
                          </span>
                          <span
                            className={cn(
                              'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                              checked
                                ? 'border-[#4C1D95] bg-[#4C1D95] text-white'
                                : 'border-[#CBD5E1] bg-white',
                            )}
                          >
                            {checked && <Check size={11} strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {fieldErrors.tripTypes && (
                    <p role="alert" className="text-[13px] font-medium text-rose-600">
                      {fieldErrors.tripTypes}
                    </p>
                  )}
                </section>

                {/* Conditional Pricing per Selected Trip Type */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      Pricing
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#475569] tabular-nums">
                      Raahi commission: {rideCommissionPct}%
                      <FieldInfoPopover
                        accent="ride"
                        align="right"
                        label="Raahi commission"
                        content={`Raahi deducts ${rideCommissionPct}% per paid taxi booking. Estimated net payout updates live below.`}
                      />
                    </span>
                  </div>

                  {taxiTripTypes.includes('local') && (
                    <div>
                      <TextField
                        label="Local rate per kilometre (₹/km)"
                        type="number"
                        inputMode="numeric"
                        min={5}
                        value={localRatePerKm}
                        error={fieldErrors.localRate || undefined}
                        onChange={(e) => {
                          setLocalRatePerKm(e.target.value);
                          if (fieldErrors.localRate) setFieldErrors((p) => ({ ...p, localRate: '' }));
                        }}
                        placeholder="e.g., 16"
                      />
                      <CommissionPricingPreviewCard
                        category="ride"
                        basePriceRupees={localRatePerKm}
                        showCommissionPct={false}
                      />
                    </div>
                  )}

                  {taxiTripTypes.includes('outstation') && (
                    <div>
                      <TextField
                        label="Outstation rate per kilometre (₹/km)"
                        type="number"
                        inputMode="numeric"
                        min={5}
                        value={outstationRatePerKm}
                        error={fieldErrors.outstationRate || undefined}
                        onChange={(e) => {
                          setOutstationRatePerKm(e.target.value);
                          if (fieldErrors.outstationRate) {
                            setFieldErrors((p) => ({ ...p, outstationRate: '' }));
                          }
                        }}
                        placeholder="e.g., 13"
                      />
                      <CommissionPricingPreviewCard
                        category="ride"
                        basePriceRupees={outstationRatePerKm}
                        showCommissionPct={false}
                      />
                    </div>
                  )}

                  {taxiTripTypes.includes('hourly') && (
                    <div>
                      <TextField
                        label="Hourly rental rate (₹/hr)"
                        type="number"
                        inputMode="numeric"
                        min={50}
                        value={hourlyRentalRate}
                        error={fieldErrors.hourlyRate || undefined}
                        onChange={(e) => {
                          setHourlyRentalRate(e.target.value);
                          if (fieldErrors.hourlyRate) setFieldErrors((p) => ({ ...p, hourlyRate: '' }));
                        }}
                        placeholder="e.g., 350"
                      />
                      <CommissionPricingPreviewCard
                        category="ride"
                        basePriceRupees={hourlyRentalRate}
                        showCommissionPct={false}
                      />
                    </div>
                  )}

                  {taxiTripTypes.includes('airport') && (
                    <div>
                      <TextField
                        label="Airport pickup starting price (₹)"
                        type="number"
                        inputMode="numeric"
                        min={100}
                        value={airportPickupPrice}
                        error={fieldErrors.airportPrice || undefined}
                        onChange={(e) => {
                          setAirportPickupPrice(e.target.value);
                          if (fieldErrors.airportPrice) {
                            setFieldErrors((p) => ({ ...p, airportPrice: '' }));
                          }
                        }}
                        placeholder="e.g., 499"
                      />
                      <CommissionPricingPreviewCard
                        category="ride"
                        basePriceRupees={airportPickupPrice}
                        showCommissionPct={false}
                      />
                    </div>
                  )}

                  {/* Expandable Optional Minimum Charges, Waiting & Tolls */}
                  <div className="border-t border-[#F1F5F9] pt-2">
                    <button
                      type="button"
                      onClick={() => setMoreTaxiPricingOpen((v) => !v)}
                      className="flex min-h-[42px] w-full items-center justify-between text-left text-[14px] font-semibold text-[#111827] cursor-pointer"
                    >
                      <span>Minimum charges, waiting &amp; tolls</span>
                      <ChevronDown
                        size={17}
                        className={cn(
                          'text-[#475569] transition-transform',
                          moreTaxiPricingOpen && 'rotate-180',
                        )}
                      />
                    </button>

                    {moreTaxiPricingOpen && (
                      <div className="space-y-3 pt-2 pb-1">
                        <div className="grid grid-cols-2 gap-3">
                          <TextField
                            label="Minimum booking (₹)"
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={minBookingCharge}
                            onChange={(e) => setMinBookingCharge(e.target.value)}
                          />
                          <TextField
                            label="Waiting charge (₹/hr)"
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={waitingChargePerHr}
                            onChange={(e) => setWaitingChargePerHr(e.target.value)}
                          />
                        </div>
                        <SelectField
                          label="Tolls & parking"
                          value={tollsPolicy}
                          onValueChange={(val) => setTollsPolicy(val as 'actuals' | 'included')}
                          options={[
                            { value: 'actuals', label: 'Actuals paid by customer' },
                            { value: 'included', label: 'Included in quote' },
                          ]}
                        />
                      </div>
                    )}
                  </div>
                </section>

                {/* Availability: Days, 24 Hours / Working Hours, Status */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    <Clock size={18} strokeWidth={1.9} className="text-[#4C1D95]" />
                    <span>Availability</span>
                  </h2>

                  <div className="space-y-1.5">
                    <p className="text-[13.5px] font-medium text-[#111827]">Available days</p>
                    <div className="grid grid-cols-7 gap-1.5">
                      {WEEKDAYS_LIST.map((day) => {
                        const active = taxiDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleSelectedDay(day, true)}
                            className={cn(
                              'min-h-[40px] rounded-[10px] border text-[12px] font-semibold cursor-pointer',
                              active
                                ? 'border-[#4C1D95] bg-[#F5F3FF] text-[#4C1D95]'
                                : 'border-[#E5E7EB] bg-white text-[#475569]',
                            )}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex min-h-[44px] items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-[#111827]">
                      Available 24 hours
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-label="Available 24 hours"
                      aria-checked={available24Hours}
                      onClick={() => setAvailable24Hours((v) => !v)}
                      className={cn(
                        'relative h-7 w-12 rounded-full transition-colors cursor-pointer',
                        available24Hours ? 'bg-[#4C1D95]' : 'bg-[#CBD5E1]',
                      )}
                    >
                      <span
                        className={cn(
                          'block h-5.5 w-5.5 translate-y-[3px] rounded-full bg-white transition-transform',
                          available24Hours ? 'translate-x-6' : 'translate-x-1',
                        )}
                      />
                    </button>
                  </div>

                  {!available24Hours && (
                    <div className="grid grid-cols-2 gap-3">
                      <TextField
                        label="Start time"
                        type="time"
                        value={workingHoursFrom}
                        onChange={(e) => setWorkingHoursFrom(e.target.value)}
                      />
                      <TextField
                        label="End time"
                        type="time"
                        value={workingHoursUntil}
                        onChange={(e) => setWorkingHoursUntil(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { val: true, label: 'Available now' },
                      { val: false, label: 'Temporarily unavailable' },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setTaxiAvailableStatus(opt.val)}
                        className={cn(
                          'min-h-[44px] rounded-[10px] border px-2 text-[13px] font-semibold cursor-pointer',
                          taxiAvailableStatus === opt.val
                            ? opt.val
                              ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                              : 'border-[#B45309] bg-[#FFFBEB] text-[#B45309]'
                            : 'border-[#E5E7EB] bg-white text-[#475569]',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}
        </form>
      )}

      {/* STEP 3 OF 4: ADD PHOTOS */}
      {stepIdx === 1 && (
        <div className="space-y-3 border-t border-[#E5E7EB] pt-4 pb-8 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Camera size={18} strokeWidth={1.9} className="text-[#4C1D95]" />
            <span className="text-[15.5px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
              Vehicle photos
            </span>
          </div>
          <CameraCapture
            variant="grid"
            photos={vehiclePhotos}
            onChange={setVehiclePhotos}
            maxPhotos={4}
            minPhotos={1}
            guidedSlots={['Front View', 'Interior Seats', 'Back / Boot']}
            accentColor={theme.primaryHex}
          />
        </div>
      )}

      {/* STEP 4 OF 4: REVIEW & PUBLISH */}
      {stepIdx === 2 &&
        (isTaxiMode ? (
          <div className="space-y-4 pb-8">
            <div className="space-y-2 border-t border-[#E5E7EB] pt-4">
              <span className="inline-flex rounded-full bg-[#F5F3FF] px-2.5 py-0.5 text-[11.5px] font-semibold uppercase text-[#4C1D95]">
                Taxi Service
              </span>
              <h3 className="text-[18px] font-bold text-[#111827]">
                {businessName || 'City Taxi Service'} · {makeModel}
              </h3>
              <p className="text-[13.5px] text-[#475569]">
                {taxiCity} ({taxiServiceArea}) · Up to {taxiPassengerCapacity} passengers
              </p>
              <p className="text-[12.5px] text-[#475569]">
                {available24Hours ? 'Available 24 Hours' : `${workingHoursFrom} – ${workingHoursUntil}`} ·{' '}
                {taxiAvailableStatus ? 'Available' : 'Temporarily unavailable'}
              </p>
            </div>

            <div className="space-y-2 border-t border-[#E5E7EB] pt-4">
              <h4 className="text-[15px] font-bold text-[#111827]">Rates &amp; Trip Types</h4>
              <ul className="space-y-1.5 text-[13.5px] text-[#334155]">
                {taxiTripTypes.includes('local') && (
                  <li>Local Trips: ₹{localRatePerKm}/km</li>
                )}
                {taxiTripTypes.includes('outstation') && (
                  <li>Outstation: ₹{outstationRatePerKm}/km</li>
                )}
                {taxiTripTypes.includes('hourly') && (
                  <li>Hourly Rental: ₹{hourlyRentalRate}/hr</li>
                )}
                {taxiTripTypes.includes('airport') && (
                  <li>Airport Pickup: Starting ₹{airportPickupPrice}</li>
                )}
              </ul>
            </div>
          </div>
        ) : (
          <ReviewAndPublishStep
            category="ride"
            listing={previewListing}
            provider={provider}
            isVerified={isVerifiedForRide}
            actionType={existingQuery.data?.listing.status === 'active' ? 'paid_edit' : 'publish'}
            onEditDetails={() => setStepIdx(0)}
          />
        ))}
    </>
  );

  return (
    <>
      {variant === 'desktop' ? (
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-wider text-[#4C1D95]">
                Step {stepNumber} of 4 · Ride Partner Portal
              </p>
              <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900 dark:text-white">
                {questionHeading}
              </h1>
            </div>
            <div className="flex items-center gap-2.5">
              <Button variant="secondary" onClick={() => void handleSaveAndExit()}>
                Save &amp; Exit
              </Button>
              {stepIdx > 0 && (
                <Button variant="secondary" onClick={() => setStepIdx(stepIdx - 1)}>
                  Back
                </Button>
              )}
              <Button
                loading={submitting}
                onClick={() => void handleContinue()}
                style={{ backgroundImage: theme.gradientCss }}
              >
                {primaryCtaLabel}
              </Button>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F5F3FF]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${(stepNumber / 4) * 100}%`,
                  backgroundImage: theme.gradientCss,
                }}
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[12px] border border-rose-200 bg-rose-50 px-4 py-3 text-[14px] font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          {wizardBody}
        </div>
      ) : (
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
          nextLabel={primaryCtaLabel}
          cleanWhiteSurface
          floatingActionSlot={
            stepIdx === 0 ? (
              <FloatingAIButton
                accentHex={theme.primaryHex}
                onClick={() => setAiOpen(true)}
              />
            ) : undefined
          }
        >
          {wizardBody}
        </WizardShell>
      )}

      <RideAddVehicleSheet
        open={vehicleSheetOpen}
        onOpenChange={setVehicleSheetOpen}
        onSave={(veh) => {
          setAddedVehicles((prev) => [...prev, veh]);
          setSelectedVehicleId(veh.id);
          setMakeModel(veh.makeModel);
          setPlateLastFour(veh.plateLastFour);
          setVehicleFacilities(veh.facilities);
          setTaxiPassengerCapacity(String(veh.seatsCapacity));
          setAvailableSeats(String(veh.seatsCapacity));
          addToast({ title: `${veh.makeModel} added cleanly`, variant: 'success' });
        }}
      />

      <RideAddDriverSheet
        open={driverSheetOpen}
        onOpenChange={setDriverSheetOpen}
        onSave={(drv) => {
          setDrivers((prev) => [...prev, drv]);
          setSelectedDriverId(drv.id);
          addTaxiDriverToStore({
            name: drv.name,
            phone: drv.phone,
            licenceNumber: drv.licenceNumber,
            vehicleAssigned: makeModel,
            available: true,
          });
          addToast({ title: `Driver ${drv.name} added`, variant: 'success' });
        }}
      />

      <ProviderAIAssistantSheet
        open={aiOpen}
        onOpenChange={setAiOpen}
        categoryHint="ride"
        onApplyDraft={handleApplyAI}
      />
    </>
  );
}
