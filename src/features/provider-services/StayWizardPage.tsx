import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BedDouble,
  Calendar,
  Camera,
  Car,
  Check,
  ChevronDown,
  Clock,
  Droplets,
  Hotel,
  House,
  Info,
  MapPin,
  PawPrint,
  Pencil,
  Plus,
  Shield,
  ShowerHead,
  Snowflake,
  Trash2,
  Tv,
  Users,
  UtensilsCrossed,
  WashingMachine,
  Wifi,
  Wind,
} from 'lucide-react';
import type { AvailabilityFrequency, StayListing, WeekdayCode } from '@/types/domain';
import type { ListingInput } from '@/services/interfaces';
import { rahiService } from '@/services/mock/rahiService';
import { getEffectiveCommissionPercentage } from '@/utils/pricing';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useProviderStore } from '@/stores/useProviderStore';
import { useUIStore } from '@/stores/useUIStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { Button } from '@/components/ui/Button';
import { CameraCapture, type CapturedPhoto } from '@/components/shared/CameraCapture';
import { WizardShell } from './WizardShell';
import { FloatingAIButton } from './FloatingAIButton';
import { ReviewAndPublishStep } from './ReviewAndPublishStep';
import { CommissionPricingPreviewCard } from './CommissionPricingPreviewCard';
import { ProviderAIAssistantSheet, type AIDraftPatch } from './ProviderAIAssistantSheet';
import { StayRoomTypeSheet, type StayRoomTypeDraft } from './StayRoomTypeSheet';
import { FieldInfoPopover } from './FieldInfoPopover';
import { StepperField } from './StepperField';
import { cn } from '@/utils/cn';

const WEEKDAYS_LIST: WeekdayCode[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const HOMESTAY_FACILITIES = [
  { id: 'High-speed Wi-Fi', label: 'Wi-Fi', icon: Wifi },
  { id: 'AC', label: 'AC', icon: Snowflake },
  { id: 'Parking', label: 'Parking', icon: Car },
  { id: 'Hot Water', label: 'Geyser', icon: Droplets },
  { id: 'Kitchen', label: 'Kitchen', icon: UtensilsCrossed },
  { id: 'TV', label: 'TV', icon: Tv },
];

const HOTEL_COMMON_FACILITIES = [
  { id: 'Wi-Fi', label: 'Wi-Fi', icon: Wifi },
  { id: 'Parking', label: 'Parking', icon: Car },
  { id: 'Restaurant', label: 'Restaurant', icon: UtensilsCrossed },
  { id: 'AC', label: 'AC Lounge', icon: Snowflake },
  { id: 'Power backup', label: 'Power backup', icon: Shield },
  { id: 'Reception', label: '24x7 Desk', icon: Clock },
];

interface StayWizardExportProps {
  variant?: 'wizard' | 'desktop';
  exportStepIdx?: number;
  exportMoreOpen?: boolean;
  exportAiOpen?: boolean;
  exportPhotos?: CapturedPhoto[];
}

export function StayWizardPage({
  variant = 'wizard',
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

  const stayPropsQuery = useQuery({
    queryKey: ['provider-stay-properties', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderStayProperties(provider.id) : []),
    enabled: Boolean(provider),
  });
  const existingStayProperties = stayPropsQuery.data ?? [];

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
  });
  const stayCommissionPct = getEffectiveCommissionPercentage(
    'stay',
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

  const savedDraft = !editListingId ? listingDrafts.stay : undefined;

  // 0 = Step 2 of 4 (Stay Details), 1 = Step 3 of 4 (Photos), 2 = Step 4 of 4 (Review & Publish)
  const [stepIdx, setStepIdx] = useState<number>(() =>
    exportStepIdx ?? Math.min(2, savedDraft?.step ?? 0),
  );
  const [aiOpen, setAiOpen] = useState(exportAiOpen);

  // Mode: 'homestay' vs 'hotel'
  const [propertyType, setPropertyType] = useState<StayListing['propertyType']>(
    () => (savedDraft?.data.propertyType as StayListing['propertyType']) || 'private_room',
  );
  const [lastHomestayType, setLastHomestayType] = useState<'private_room' | 'entire_home' | 'homestay'>(
    () =>
      propertyType === 'entire_home' || propertyType === 'homestay'
        ? propertyType
        : 'private_room',
  );
  const isHotelMode =
    propertyType === 'hotel' ||
    propertyType === 'hostel' ||
    propertyType === 'guest_house' ||
    propertyType === 'apartment';

  // Home Stay fields (preserved when toggling)
  const [title, setTitle] = useState<string>(() => (savedDraft?.data.title as string) || '');
  const [priceRupees, setPriceRupees] = useState<string>(
    () => (savedDraft?.data.priceRupees as string) || '1200',
  );
  const [guestsAllowed, setGuestsAllowed] = useState<string>('2');
  const [bedsCount, setBedsCount] = useState<string>('1');
  const [homestayBathroomType, setHomestayBathroomType] = useState<'attached' | 'shared'>('attached');
  const [amenities, setAmenities] = useState<string[]>(['High-speed Wi-Fi', 'Hot Water']);
  const [availabilityFreq, setAvailabilityFreq] = useState<AvailabilityFrequency>('daily');
  const [selectedDays, setSelectedDays] = useState<WeekdayCode[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  const [availableFrom, setAvailableFrom] = useState<string>(() =>
    new Date(Date.now() + 86400 * 1000).toISOString().slice(0, 10),
  );
  const [depositRupees, setDepositRupees] = useState<string>('0');
  const [petsAllowed, setPetsAllowed] = useState<boolean>(false);
  const [moreOpen, setMoreOpen] = useState<boolean>(exportMoreOpen);
  const [homestayDescription, setHomestayDescription] = useState<string>('');
  const [houseRulesInput, setHouseRulesInput] = useState<string>('No loud music after 10 PM');

  // Shared Location & Check-in/Check-out
  const [locationId, setLocationId] = useState<string>(
    () =>
      PRESET_INDIAN_LOCATIONS.find((l) => l.id === currentLocation.id)?.id ??
      PRESET_INDIAN_LOCATIONS[0]!.id,
  );
  const [privateAddress, setPrivateAddress] = useState<string>(
    currentUser?.address || `Near main lane, ${currentLocation.area}, ${currentLocation.city}`,
  );
  const [checkInTime, setCheckInTime] = useState<string>(
    () => (savedDraft?.data.checkInTime as string) || '12:00 PM',
  );
  const [checkOutTime, setCheckOutTime] = useState<string>(
    () => (savedDraft?.data.checkOutTime as string) || '11:00 AM',
  );

  // Hotel fields (preserved when toggling)
  const [propertyBusinessName, setPropertyBusinessName] = useState<string>(
    () => (savedDraft?.data.propertyBusinessName as string) || '',
  );
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    () => (savedDraft?.data.selectedPropertyId as string) || 'new',
  );
  const [propertyDescription, setPropertyDescription] = useState<string>(
    () => (savedDraft?.data.propertyDescription as string) || '',
  );
  const [cancellationPolicy, setCancellationPolicy] = useState<string>(
    () => (savedDraft?.data.cancellationPolicy as string) || 'Free cancellation up to 24 hours before check-in.',
  );
  const [propertyVerificationNote, setPropertyVerificationNote] = useState<string>('');
  const [propertyAmenities, setPropertyAmenities] = useState<string[]>(() =>
    Array.isArray(savedDraft?.data.propertyAmenities)
      ? (savedDraft.data.propertyAmenities as string[])
      : ['Wi-Fi', 'Parking', 'Reception'],
  );
  const [roomTypes, setRoomTypes] = useState<StayRoomTypeDraft[]>(() =>
    Array.isArray(savedDraft?.data.roomTypes)
      ? (savedDraft.data.roomTypes as StayRoomTypeDraft[])
      : [],
  );
  const [roomSheetOpen, setRoomSheetOpen] = useState(false);
  const [editingRoomDraft, setEditingRoomDraft] = useState<StayRoomTypeDraft | null>(null);
  const [moreHotelOpen, setMoreHotelOpen] = useState(false);

  const [propertyPhotos, setPropertyPhotos] = useState<CapturedPhoto[]>(exportPhotos ?? []);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    const existing = existingQuery.data?.listing;
    if (existing && existing.category === 'stay') {
      setTitle(existing.title);
      setPropertyType(existing.propertyType);
      setPropertyBusinessName(existing.propertyBusinessName || '');
      if (existing.maxAdults) setGuestsAllowed(String(existing.maxAdults));
      if (existing.bedrooms) setBedsCount(String(existing.bedrooms));
      if (existing.bathroomType) setHomestayBathroomType(existing.bathroomType);
      if (existing.checkInTime) setCheckInTime(existing.checkInTime);
      if (existing.checkOutTime) setCheckOutTime(existing.checkOutTime);
      if (existing.availabilitySchedule) {
        setAvailabilityFreq(existing.availabilitySchedule.frequency);
        if (existing.availabilitySchedule.daysOfWeek?.length) {
          setSelectedDays(existing.availabilitySchedule.daysOfWeek);
        }
      }
      setLocationId(existing.publicLocation.id);
      setPrivateAddress(existing.privateAddress || '');
      setPriceRupees(String(Math.round(existing.priceMinor / 100)));
      setDepositRupees(String(Math.round(existing.depositMinor / 100)));
      setAvailableFrom(existing.availableFrom);
      setAmenities(existing.amenities);
      setPetsAllowed(Boolean(existing.petsAllowed));
      setHomestayDescription(existing.description);
      setHouseRulesInput(existing.houseRules.join(', '));
      setPropertyPhotos(
        existing.images.map((url, idx) => ({
          id: `existing-${idx}`,
          dataUrl: url,
          label: idx === 0 ? 'Main View' : `Room ${idx + 1}`,
          capturedAt: existing.updatedAt,
          source: 'simulated_camera_demo',
        })),
      );
    }
  }, [existingQuery.data]);

  const selectedLoc =
    PRESET_INDIAN_LOCATIONS.find((l) => l.id === locationId) ?? PRESET_INDIAN_LOCATIONS[0]!;

  const handleApplyAI = (patch: AIDraftPatch) => {
    if (patch.title) {
      if (isHotelMode) {
        setPropertyBusinessName(patch.title);
      } else {
        setTitle(patch.title);
      }
    }
    if (patch.priceRupees) setPriceRupees(patch.priceRupees);
    if (patch.propertyType) setPropertyType(patch.propertyType);
    if (patch.locationArea) {
      const m = PRESET_INDIAN_LOCATIONS.find((l) =>
        l.area.toLowerCase().includes(patch.locationArea!.toLowerCase()),
      );
      if (m) setLocationId(m.id);
    }
    addToast({ title: 'AI stay details applied', variant: 'success' });
  };

  const toggleAmenity = (label: string) => {
    setAmenities((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const togglePropertyAmenity = (label: string) => {
    setPropertyAmenities((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  };

  const toggleSelectedDay = (day: WeekdayCode) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day],
    );
  };

  const handleSelectExistingProperty = (propId: string) => {
    setSelectedPropertyId(propId);
    if (propId === 'new') return;
    const matched = existingStayProperties.find((p) => p.id === propId);
    if (matched) {
      setPropertyBusinessName(matched.name);
      setPropertyDescription(matched.description);
      setPropertyType(matched.propertyType);
      setLocationId(matched.publicLocation.id);
      if (matched.privateAddress) setPrivateAddress(matched.privateAddress);
      setCheckInTime(matched.checkInTime);
      setCheckOutTime(matched.checkOutTime);
      if (matched.cancellationPolicy) setCancellationPolicy(matched.cancellationPolicy);
      if (matched.verificationNote) setPropertyVerificationNote(matched.verificationNote);
      if (matched.propertyAmenities.length > 0) setPropertyAmenities(matched.propertyAmenities);
      if (matched.houseRules.length > 0) setHouseRulesInput(matched.houseRules.join(', '));
    }
  };

  const handleSaveRoomDraft = (draft: StayRoomTypeDraft) => {
    setFieldErrors((prev) => ({ ...prev, rooms: '' }));
    setRoomTypes((prev) => {
      const idx = prev.findIndex((r) => r.localId === draft.localId);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = draft;
        return next;
      }
      return [...prev, draft];
    });
  };

  const buildPayload = (status: StayListing['status'], providerIdOverride?: string): ListingInput => ({
    id: editListingId || undefined,
    providerId: providerIdOverride || provider?.id || 'prv-3',
    category: 'stay',
    title: title.trim() || 'Home Stay',
    description:
      homestayDescription.trim() ||
      `Comfortable ${propertyType.replace('_', ' ')} near ${selectedLoc.area}.`,
    images:
      propertyPhotos.length > 0
        ? propertyPhotos.map((p) => p.dataUrl)
        : ['/assets/stays/furnished-room.webp'],
    publicLocation: selectedLoc,
    privateAddress: privateAddress.trim() || `${selectedLoc.area}, ${selectedLoc.city}`,
    priceMinor: Math.max(100, Number(priceRupees) || 1200) * 100,
    currency: 'INR',
    status,
    viewCount: existingQuery.data?.listing.viewCount ?? 0,
    unlockCount: existingQuery.data?.listing.unlockCount ?? 0,
    saveCount: existingQuery.data?.listing.saveCount ?? 0,
    publishingFeePaid: existingQuery.data?.listing.publishingFeePaid ?? false,
    contactPreferences: ['chat', 'phone'],
    propertyType: isHotelMode ? 'homestay' : propertyType,
    propertyUnitsOrRoomsCount: 1,
    maxAdults: Math.max(1, Number(guestsAllowed) || 2),
    bathroomType: homestayBathroomType,
    checkInTime,
    checkOutTime,
    checkInOutTime: `${checkInTime} – ${checkOutTime}`,
    availabilitySchedule: {
      frequency: availabilityFreq,
      date: availabilityFreq === 'one_time' ? availableFrom : undefined,
      startDate: availabilityFreq !== 'one_time' ? availableFrom : undefined,
      daysOfWeek: availabilityFreq === 'selected_days' ? selectedDays : undefined,
      fromTime: checkInTime,
      untilTime: checkOutTime,
      capacity: 1,
    },
    billingPeriod: 'night',
    depositMinor: Math.max(0, Number(depositRupees) || 0) * 100,
    furnishing: 'furnished',
    amenities,
    availableFrom,
    minStayLabel: '1 night minimum',
    bedrooms: Math.max(1, Number(bedsCount) || 1),
    bathrooms: 1,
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

  const buildRoomListingPayload = (
    rt: StayRoomTypeDraft,
    propertyId: string,
    propertyName: string,
    status: StayListing['status'],
    providerIdOverride: string,
  ): ListingInput => {
    const countNum = Math.max(1, Number(rt.totalRooms) || 1);
    return {
      id: rt.existingListingId || undefined,
      providerId: providerIdOverride,
      propertyId,
      propertyBusinessName: propertyName,
      roomTypeName: rt.roomTypeName,
      category: 'stay',
      title: `${rt.roomTypeName} — ${propertyName}`,
      description: rt.description,
      images:
        rt.images.length > 0
          ? rt.images
          : propertyPhotos.length > 0
            ? propertyPhotos.map((p) => p.dataUrl)
            : ['/assets/stays/hotel-deluxe-king.webp'],
      publicLocation: selectedLoc,
      privateAddress: privateAddress.trim() || `${selectedLoc.area}, ${selectedLoc.city}`,
      priceMinor: Math.max(100, Number(rt.priceRupees) || 1800) * 100,
      currency: 'INR',
      status,
      viewCount: 0,
      unlockCount: 0,
      saveCount: 0,
      publishingFeePaid: false,
      contactPreferences: ['chat', 'phone'],
      propertyType: 'hotel',
      propertyUnitsOrRoomsCount: countNum,
      totalRooms: countNum,
      availableRooms: countNum,
      bedType: rt.bedType,
      maxAdults: Math.max(1, Number(rt.maxAdults) || 2),
      maxChildren: Math.max(0, Number(rt.maxChildren) || 0),
      acAvailable: rt.acAvailable,
      bathroomType: rt.bathroomType,
      roomSizeSqFt: rt.roomSizeSqFt ? Number(rt.roomSizeSqFt) : undefined,
      roomAmenities: rt.roomAmenities,
      mealPlan: rt.mealPlan,
      extraGuestChargeMinor: rt.breakfastPriceRupees
        ? Math.max(0, Number(rt.breakfastPriceRupees) || 0) * 100
        : undefined,
      blockedDates: rt.blockedDates,
      checkInTime,
      checkOutTime,
      checkInOutTime: `${checkInTime} – ${checkOutTime}`,
      cancellationPolicy: cancellationPolicy.trim() || undefined,
      billingPeriod: 'night',
      depositMinor: 0,
      furnishing: 'furnished',
      amenities: Array.from(new Set([...propertyAmenities, ...rt.roomAmenities])),
      availableFrom,
      minStayLabel: '1 night minimum',
      bedrooms: Math.max(1, Number(rt.bedsCount) || 1),
      bathrooms: 1,
      houseRules: houseRulesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      preferredTenants: 'anyone',
      petsAllowed,
      guestsAllowed: true,
      expiresAt: new Date(Date.now() + 45 * 86400 * 1000).toISOString(),
    };
  };

  const persistStayDraftSnapshot = (nextStep: number) => {
    saveListingDraft('stay', nextStep, {
      title,
      priceRupees,
      propertyType,
      propertyBusinessName,
      selectedPropertyId,
      propertyDescription,
      checkInTime,
      checkOutTime,
      cancellationPolicy,
      propertyAmenities,
      roomTypes,
    });
  };

  const handleSaveAndExit = async () => {
    persistStayDraftSnapshot(stepIdx);
    const hasName = (isHotelMode ? propertyBusinessName : title).trim().length >= 2;
    if (hasName) {
      const resolvedId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'stay')).id : undefined);
      if (isHotelMode && roomTypes.length > 0 && resolvedId) {
        const propName = propertyBusinessName.trim() || 'Stay Hotel';
        const savedProp = await rahiService.createOrUpdateStayProperty({
          id: selectedPropertyId !== 'new' ? selectedPropertyId : undefined,
          providerId: resolvedId,
          name: propName,
          propertyType: 'hotel',
          description: propertyDescription.trim() || `${propName} in ${selectedLoc.area}.`,
          coverImage: propertyPhotos[0]?.dataUrl || roomTypes[0]?.images[0] || '/assets/stays/hotel-lobby.webp',
          galleryImages: propertyPhotos.map((p) => p.dataUrl),
          publicLocation: selectedLoc,
          privateAddress: privateAddress.trim() || `${selectedLoc.area}, ${selectedLoc.city}`,
          propertyAmenities,
          checkInTime,
          checkOutTime,
          houseRules: houseRulesInput.split(',').map((s) => s.trim()).filter(Boolean),
          cancellationPolicy: cancellationPolicy.trim() || undefined,
          verificationNote: propertyVerificationNote.trim() || undefined,
          status: 'draft',
        });
        for (const rt of roomTypes) {
          await rahiService.createOrUpdateListing(
            buildRoomListingPayload(rt, savedProp.id, savedProp.name, 'draft', resolvedId),
          );
        }
      } else if (!isHotelMode) {
        await rahiService.createOrUpdateListing(buildPayload('draft', resolvedId));
      }
      await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
      if (resolvedId) {
        await queryClient.invalidateQueries({ queryKey: ['provider-listings', resolvedId] });
        await queryClient.invalidateQueries({ queryKey: ['provider-stay-properties', resolvedId] });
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

    if (stepIdx < 2) {
      const next = stepIdx + 1;
      setStepIdx(next);
      persistStayDraftSnapshot(next);
      return;
    }

    setSubmitting(true);
    try {
      const resolvedProviderId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'stay')).id : undefined);

      const existing = existingQuery.data?.listing;
      const isExistingActive = Boolean(existing && existing.status === 'active');
      const isStayVerified = Boolean(
        provider &&
          (provider.verificationStatus === 'approved' ||
            provider.categoryVerification.stay === 'approved'),
      );

      // Multi-room Hotel submission
      if (isHotelMode && roomTypes.length > 0 && resolvedProviderId) {
        const propName = propertyBusinessName.trim() || 'Stay Hotel';
        const propStatus = isStayVerified ? 'active' : 'draft';
        const savedProp = await rahiService.createOrUpdateStayProperty({
          id: selectedPropertyId !== 'new' ? selectedPropertyId : undefined,
          providerId: resolvedProviderId,
          name: propName,
          propertyType: 'hotel',
          description:
            propertyDescription.trim() || `Comfortable hotel stay in ${selectedLoc.area}.`,
          coverImage: propertyPhotos[0]?.dataUrl || roomTypes[0]?.images[0] || '/assets/stays/hotel-lobby.webp',
          galleryImages:
            propertyPhotos.length > 0
              ? propertyPhotos.map((p) => p.dataUrl)
              : ['/assets/stays/hotel-lobby.webp', '/assets/stays/hotel-deluxe-king.webp'],
          publicLocation: selectedLoc,
          privateAddress: privateAddress.trim() || `${selectedLoc.area}, ${selectedLoc.city}`,
          propertyAmenities,
          checkInTime,
          checkOutTime,
          houseRules: houseRulesInput.split(',').map((s) => s.trim()).filter(Boolean),
          cancellationPolicy: cancellationPolicy.trim() || undefined,
          verificationNote: propertyVerificationNote.trim() || undefined,
          status: propStatus,
        });

        let firstListingId = '';
        for (const rt of roomTypes) {
          const savedRoom = await rahiService.createOrUpdateListing(
            buildRoomListingPayload(rt, savedProp.id, savedProp.name, 'draft', resolvedProviderId),
          );
          if (!firstListingId) firstListingId = savedRoom.id;
          if (isStayVerified && currentUser) {
            await rahiService.publishProviderListing(savedRoom.id, currentUser.id);
          }
        }

        clearListingDraft('stay');
        await queryClient.invalidateQueries();
        if (!isStayVerified) {
          addToast({
            title: 'Hotel & room drafts saved. Complete verification to publish live.',
            variant: 'success',
          });
          navigate('/provider', { replace: true });
          return;
        }
        navigate(`/provider/services/${firstListingId}/published`, { replace: true });
        return;
      }

      if (!isStayVerified && !isExistingActive) {
        await rahiService.createOrUpdateListing(buildPayload('draft', resolvedProviderId));
        clearListingDraft('stay');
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
        clearListingDraft('stay');
        await queryClient.invalidateQueries();
        addToast({ title: 'Stay updated cleanly', variant: 'success' });
        navigate(`/provider/services/${existing.id}`, { replace: true });
        return;
      }

      const saved = await rahiService.createOrUpdateListing(
        buildPayload('draft', resolvedProviderId),
      );
      if (currentUser) {
        await rahiService.publishProviderListing(saved.id, currentUser.id);
      }
      clearListingDraft('stay');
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
      ? isHotelMode
        ? 'Hotel & Room Types'
        : 'Tell us about your stay'
      : stepIdx === 1
        ? isHotelMode
          ? 'Hotel photos'
          : 'Add photos'
        : 'Review & Publish';

  const previewListing = buildPayload('active') as StayListing;
  const isVerifiedForStay = Boolean(
    provider &&
      (provider.verificationStatus === 'approved' ||
        provider.categoryVerification.stay === 'approved'),
  );

  const primaryCtaLabel =
    stepIdx === 2
      ? existingQuery.data?.listing.status === 'active'
        ? 'Save Changes'
        : isVerifiedForStay
          ? isHotelMode && roomTypes.length > 0
            ? 'Publish Property'
            : 'Publish Service'
          : 'Save as Draft'
      : 'Continue';

  const wizardBody = (
    <>
      {/* STEP 2 OF 4: FLAT CONDITIONAL STAY FORM */}
      {stepIdx === 0 && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void handleContinue();
          }}
          className="space-y-4 pb-8"
        >
          {/* Compact Top Selector: Home Stay | Hotel */}
          <div
            className="grid grid-cols-2 gap-2.5"
            role="radiogroup"
            aria-label="Stay type"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!isHotelMode}
              onClick={() => {
                setPropertyType(lastHomestayType);
                setError(null);
                setFieldErrors({});
              }}
              className={cn(
                'flex min-h-[46px] items-center justify-between gap-2 rounded-[12px] border px-3 text-[13.5px] font-semibold transition-colors cursor-pointer',
                !isHotelMode
                  ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D] dark:border-rose-400 dark:bg-rose-950/40 dark:text-rose-200'
                  : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-[var(--rahi-surface)] dark:text-slate-200',
              )}
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <House
                  size={18}
                  strokeWidth={1.9}
                  className={!isHotelMode ? 'text-[#BE185D] dark:text-rose-300' : 'text-[#64748B]'}
                />
                <span className="truncate">Home Stay</span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                  !isHotelMode
                    ? 'border-[#BE185D] [background-image:var(--raahi-stay-gradient)] bg-[#BE185D] text-white'
                    : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                )}
              >
                {!isHotelMode && <Check size={10} strokeWidth={3} />}
              </span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={isHotelMode}
              onClick={() => {
                setPropertyType('hotel');
                setError(null);
                setFieldErrors({});
              }}
              className={cn(
                'flex min-h-[46px] items-center justify-between gap-2 rounded-[12px] border px-3 text-[13.5px] font-semibold transition-colors cursor-pointer',
                isHotelMode
                  ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D] dark:border-rose-400 dark:bg-rose-950/40 dark:text-rose-200'
                  : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-[var(--rahi-surface)] dark:text-slate-200',
              )}
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Hotel
                  size={18}
                  strokeWidth={1.9}
                  className={isHotelMode ? 'text-[#BE185D] dark:text-rose-300' : 'text-[#64748B]'}
                />
                <span className="truncate">Hotel</span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                  isHotelMode
                    ? 'border-[#BE185D] [background-image:var(--raahi-stay-gradient)] bg-[#BE185D] text-white'
                    : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                )}
              >
                {isHotelMode && <Check size={10} strokeWidth={3} />}
              </span>
            </button>
          </div>

          {!isHotelMode ? (
            /* ==================== HOME STAY FORM (FLAT WHITE) ==================== */
            <div
              className={cn(
                'grid grid-cols-1 gap-5',
                variant === 'desktop' && 'lg:grid-cols-12 lg:items-start',
              )}
            >
              <div className={cn('space-y-4', variant === 'desktop' && 'lg:col-span-7')}>
                {/* Basic Details */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <TextField
                    label="Name of your place"
                    value={title}
                    error={fieldErrors.title || undefined}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: '' }));
                    }}
                    placeholder="e.g., Cozy Private Room near Vijay Nagar"
                    className="bg-white text-[15.5px]"
                  />

                  <div className="space-y-1.5">
                    <p className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                      Space type
                    </p>
                    <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Space type">
                      {[
                        { id: 'private_room' as const, label: 'Private Room' },
                        { id: 'entire_home' as const, label: 'Entire Home' },
                      ].map((opt) => {
                        const active = propertyType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => {
                              setPropertyType(opt.id);
                              setLastHomestayType(opt.id);
                            }}
                            className={cn(
                              'min-h-[44px] rounded-[10px] border text-[13.5px] font-semibold transition-colors cursor-pointer',
                              active
                                ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                                : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700',
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Location & Address */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    <MapPin size={18} strokeWidth={1.9} className="text-[#BE185D]" />
                    <span>Address &amp; Location</span>
                  </h2>

                  <SelectField
                    label="Area or locality"
                    value={locationId}
                    onValueChange={setLocationId}
                    options={PRESET_INDIAN_LOCATIONS.map((l) => ({
                      value: l.id,
                      label: `${l.area}, ${l.city}`,
                    }))}
                  />

                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                        Exact address
                      </span>
                      <FieldInfoPopover
                        accent="stay"
                        label="Exact address"
                        content="Shared privately only after a guest confirms booking payment."
                      />
                    </div>
                    <TextAreaField
                      aria-label="Exact address"
                      rows={2}
                      value={privateAddress}
                      onChange={(e) => setPrivateAddress(e.target.value)}
                      className="bg-white text-[15.5px]"
                    />
                  </div>
                </section>

                {/* Capacity, Beds & Bathroom */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    <Users size={18} strokeWidth={1.9} className="text-[#BE185D]" />
                    <span>Guests &amp; Sleeping</span>
                  </h2>

                  <StepperField
                    accent="stay"
                    label="Guests allowed"
                    value={guestsAllowed}
                    onChange={setGuestsAllowed}
                    min={1}
                    max={20}
                    step={1}
                    unitLabel="guests"
                  />

                  <StepperField
                    accent="stay"
                    label="Number of beds"
                    value={bedsCount}
                    onChange={setBedsCount}
                    min={1}
                    max={12}
                    step={1}
                    unitLabel="beds"
                  />

                  <div className="space-y-1.5 pt-1">
                    <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                      <ShowerHead size={16} strokeWidth={1.9} className="text-[#BE185D]" />
                      Bathroom
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { val: 'attached' as const, label: 'Private bathroom' },
                        { val: 'shared' as const, label: 'Shared bathroom' },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setHomestayBathroomType(opt.val)}
                          className={cn(
                            'min-h-[44px] rounded-[10px] border text-[13.5px] font-semibold cursor-pointer',
                            homestayBathroomType === opt.val
                              ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                              : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700',
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              </div>

              {/* Right Column on Desktop */}
              <div
                className={cn(
                  'space-y-4',
                  variant === 'desktop' &&
                    'lg:col-span-5 lg:border-l lg:border-[#E5E7EB] lg:pl-6 dark:lg:border-slate-800',
                )}
              >
                {/* Facilities */}
                <section
                  className={cn(
                    'space-y-3 pt-4',
                    variant === 'desktop'
                      ? 'border-t border-[#E5E7EB] lg:border-t-0 lg:pt-0 dark:border-slate-800'
                      : 'border-t border-[#E5E7EB] dark:border-slate-800',
                  )}
                >
                  <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    Available facilities
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {HOMESTAY_FACILITIES.map((item) => {
                      const Icon = item.icon;
                      const active = amenities.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="checkbox"
                          aria-checked={active}
                          onClick={() => toggleAmenity(item.id)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] border px-3 text-[13.5px] font-semibold cursor-pointer transition-colors',
                            active
                              ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                              : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700',
                          )}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Icon size={16} strokeWidth={1.9} />
                            <span>{item.label}</span>
                          </span>
                          <span
                            className={cn(
                              'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                              active
                                ? 'border-[#BE185D] bg-[#BE185D] text-white'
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

                {/* Nightly Pricing & Single Commission */}
                <section className="space-y-2 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      Pricing
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#475569] tabular-nums">
                      Raahi commission: {stayCommissionPct}%
                      <FieldInfoPopover
                        accent="stay"
                        align="right"
                        label="Raahi commission"
                        content={`Raahi deducts ${stayCommissionPct}% per confirmed stay booking. You receive ${100 - stayCommissionPct}%.`}
                      />
                    </span>
                  </div>

                  <TextField
                    label="Price per night (₹)"
                    type="number"
                    inputMode="numeric"
                    min={100}
                    value={priceRupees}
                    error={fieldErrors.priceRupees || undefined}
                    onChange={(e) => {
                      setPriceRupees(e.target.value);
                      if (fieldErrors.priceRupees) setFieldErrors((p) => ({ ...p, priceRupees: '' }));
                    }}
                    placeholder="e.g., 1200"
                    className="bg-white text-[15.5px]"
                  />

                  <CommissionPricingPreviewCard
                    category="stay"
                    basePriceRupees={priceRupees}
                    unitLabel="night"
                    showCommissionPct={false}
                  />
                </section>

                {/* Availability & Timings */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <Calendar size={18} strokeWidth={1.9} className="text-[#BE185D]" />
                    <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      Availability
                    </h2>
                    <FieldInfoPopover
                      accent="stay"
                      label="Availability"
                      content="Choose whether your space accepts bookings every day or only on specific days/dates."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAvailabilityFreq('daily')}
                      className={cn(
                        'min-h-[44px] rounded-[10px] border text-[13.5px] font-semibold cursor-pointer',
                        availabilityFreq === 'daily'
                          ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                          : 'border-[#E5E7EB] bg-white text-[#475569]',
                      )}
                    >
                      Available every day
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvailabilityFreq('selected_days')}
                      className={cn(
                        'min-h-[44px] rounded-[10px] border text-[13.5px] font-semibold cursor-pointer',
                        availabilityFreq !== 'daily'
                          ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                          : 'border-[#E5E7EB] bg-white text-[#475569]',
                      )}
                    >
                      Selected dates
                    </button>
                  </div>

                  {availabilityFreq !== 'daily' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-7 gap-1.5">
                        {WEEKDAYS_LIST.map((day) => {
                          const active = selectedDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleSelectedDay(day)}
                              className={cn(
                                'min-h-[40px] rounded-[10px] border text-[12px] font-semibold cursor-pointer',
                                active
                                  ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                                  : 'border-[#E5E7EB] bg-white text-[#475569]',
                              )}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                      <TextField
                        label="Starting from date"
                        type="date"
                        value={availableFrom}
                        onChange={(e) => setAvailableFrom(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label="Check-in time"
                      value={checkInTime}
                      onChange={(e) => setCheckInTime(e.target.value)}
                      placeholder="12:00 PM"
                    />
                    <TextField
                      label="Check-out time"
                      value={checkOutTime}
                      onChange={(e) => setCheckOutTime(e.target.value)}
                      placeholder="11:00 AM"
                    />
                  </div>
                </section>

                {/* Expandable Optional Details */}
                <section className="border-t border-[#E5E7EB] pt-2 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setMoreOpen((v) => !v)}
                    className="flex min-h-[44px] w-full items-center justify-between text-left text-[15px] font-bold text-[#111827] cursor-pointer dark:text-[var(--rahi-fg)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Info size={18} strokeWidth={1.9} className="text-[#BE185D]" />
                      <span>Description, rules &amp; extra facilities</span>
                    </span>
                    <ChevronDown
                      size={18}
                      className={cn('text-[#475569] transition-transform', moreOpen && 'rotate-180')}
                    />
                  </button>

                  {moreOpen && (
                    <div className="space-y-3 pt-2 pb-1">
                      <TextAreaField
                        label="Description (optional)"
                        rows={2}
                        value={homestayDescription}
                        onChange={(e) => setHomestayDescription(e.target.value)}
                        placeholder="Peaceful neighborhood, sunlight, home vibe..."
                      />
                      <TextAreaField
                        label="House rules (optional)"
                        rows={2}
                        value={houseRulesInput}
                        onChange={(e) => setHouseRulesInput(e.target.value)}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'Washing Machine', label: 'Washing', icon: WashingMachine },
                          { id: 'Balcony', label: 'Balcony', icon: Wind },
                        ].map((item) => {
                          const Icon = item.icon;
                          const active = amenities.includes(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => toggleAmenity(item.id)}
                              className={cn(
                                'flex min-h-[44px] items-center justify-between rounded-[10px] border px-3 text-[13.5px] font-semibold cursor-pointer',
                                active
                                  ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                                  : 'border-[#E5E7EB] bg-white text-[#475569]',
                              )}
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Icon size={16} />
                                {item.label}
                              </span>
                              {active && <Check size={13} />}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setPetsAllowed((v) => !v)}
                          className={cn(
                            'col-span-2 flex min-h-[44px] items-center justify-between rounded-[10px] border px-3 text-[13.5px] font-semibold cursor-pointer',
                            petsAllowed
                              ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                              : 'border-[#E5E7EB] bg-white text-[#475569]',
                          )}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <PawPrint size={16} />
                            Pets allowed
                          </span>
                          {petsAllowed && <Check size={13} />}
                        </button>
                      </div>
                      <TextField
                        label="Security deposit (optional ₹)"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={depositRupees}
                        onChange={(e) => setDepositRupees(e.target.value)}
                      />
                    </div>
                  )}
                </section>
              </div>
            </div>
          ) : (
            /* ==================== HOTEL MULTI-ROOM FORM (FLAT WHITE) ==================== */
            <div
              className={cn(
                'grid grid-cols-1 gap-5',
                variant === 'desktop' && 'lg:grid-cols-12 lg:items-start',
              )}
            >
              {/* Left / Main Column */}
              <div className={cn('space-y-4', variant === 'desktop' && 'lg:col-span-7')}>
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  {existingStayProperties.length > 0 && (
                    <SelectField
                      label="Existing hotel or create new"
                      value={selectedPropertyId}
                      onValueChange={handleSelectExistingProperty}
                      options={[
                        { value: 'new', label: '+ Create new hotel' },
                        ...existingStayProperties.map((p) => ({
                          value: p.id,
                          label: `${p.name} (${p.publicLocation.area})`,
                        })),
                      ]}
                    />
                  )}

                  <TextField
                    label="Hotel name"
                    value={propertyBusinessName}
                    error={fieldErrors.hotelName || undefined}
                    onChange={(e) => {
                      setPropertyBusinessName(e.target.value);
                      if (fieldErrors.hotelName) setFieldErrors((p) => ({ ...p, hotelName: '' }));
                    }}
                    placeholder="e.g., Malwa Grand Palace Hotel"
                    className="bg-white text-[15.5px]"
                  />

                  <div className="flex items-center gap-1.5 pt-1">
                    <MapPin size={18} strokeWidth={1.9} className="text-[#BE185D]" />
                    <span className="text-[14px] font-semibold text-[#111827] dark:text-[var(--rahi-fg)]">
                      Address &amp; Location
                    </span>
                  </div>

                  <SelectField
                    label="Area or locality"
                    value={locationId}
                    onValueChange={setLocationId}
                    options={PRESET_INDIAN_LOCATIONS.map((l) => ({
                      value: l.id,
                      label: `${l.area}, ${l.city}`,
                    }))}
                  />

                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                        Hotel address
                      </span>
                      <FieldInfoPopover
                        accent="stay"
                        label="Hotel address"
                        content="Full street address is revealed automatically after booking confirmation."
                      />
                    </div>
                    <TextAreaField
                      aria-label="Hotel address"
                      rows={2}
                      value={privateAddress}
                      onChange={(e) => setPrivateAddress(e.target.value)}
                      className="bg-white text-[15.5px]"
                    />
                  </div>
                </section>

                {/* Your Rooms Section (Each room carries its own nightly price) */}
                <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      <BedDouble size={18} strokeWidth={1.9} className="text-[#BE185D]" />
                      <span>Your Rooms ({roomTypes.length})</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRoomDraft(null);
                        setRoomSheetOpen(true);
                      }}
                      style={{
                        backgroundColor: theme.primaryHex,
                        backgroundImage: theme.gradientCss,
                      }}
                      className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[12px] px-3.5 text-[13.5px] font-semibold text-white cursor-pointer"
                    >
                      <Plus size={15} />
                      Add Room Type
                    </button>
                  </div>

                  {fieldErrors.rooms && (
                    <p role="alert" className="text-[13px] font-medium text-rose-600">
                      {fieldErrors.rooms}
                    </p>
                  )}

                  {roomTypes.length === 0 ? (
                    <div className="border-y border-dashed border-[#FECDD3] py-4 text-center">
                      <p className="text-[14px] font-medium text-[#475569]">
                        No room types added yet
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] dark:divide-slate-800 dark:border-slate-800">
                      {roomTypes.map((rt) => (
                        <li key={rt.localId} className="flex items-center gap-3 py-2.5">
                          <img
                            src={rt.images[0] || '/assets/stays/hotel-deluxe-king.webp'}
                            alt={rt.roomTypeName}
                            className="h-12 w-12 shrink-0 rounded-[10px] object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[14.5px] font-bold text-[#111827] dark:text-white">
                              {rt.roomTypeName}
                            </p>
                            <p className="text-[12.5px] font-semibold text-[#BE185D] tabular-nums">
                              ₹{rt.priceRupees}/night · {rt.totalRooms} {Number(rt.totalRooms) === 1 ? 'room' : 'rooms'}
                            </p>
                            <p className="text-[12px] text-[#475569] dark:text-slate-400">
                              Max {rt.maxAdults} guests · {rt.bedType} ·{' '}
                              {rt.bathroomType === 'attached' ? 'Private bath' : 'Shared bath'}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Edit ${rt.roomTypeName}`}
                              onClick={() => {
                                setEditingRoomDraft(rt);
                                setRoomSheetOpen(true);
                              }}
                              className="inline-flex h-10 items-center gap-1 rounded-[10px] border border-[#E5E7EB] px-2.5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#F8FAFC] cursor-pointer"
                            >
                              <Pencil size={13} />
                              Edit
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${rt.roomTypeName}`}
                              onClick={() =>
                                setRoomTypes((prev) =>
                                  prev.filter((item) => item.localId !== rt.localId),
                                )
                              }
                              className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {/* Right Column on Desktop */}
              <div
                className={cn(
                  'space-y-4',
                  variant === 'desktop' &&
                    'lg:col-span-5 lg:border-l lg:border-[#E5E7EB] lg:pl-6 dark:lg:border-slate-800',
                )}
              >
                {/* Check-in & Check-out times */}
                <section
                  className={cn(
                    'space-y-3 pt-4',
                    variant === 'desktop'
                      ? 'border-t border-[#E5E7EB] lg:border-t-0 lg:pt-0 dark:border-slate-800'
                      : 'border-t border-[#E5E7EB] dark:border-slate-800',
                  )}
                >
                  <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    <Clock size={18} strokeWidth={1.9} className="text-[#BE185D]" />
                    <span>Check-in &amp; Check-out</span>
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <TextField
                      label="Check-in time"
                      value={checkInTime}
                      onChange={(e) => setCheckInTime(e.target.value)}
                      placeholder="12:00 PM"
                    />
                    <TextField
                      label="Check-out time"
                      value={checkOutTime}
                      onChange={(e) => setCheckOutTime(e.target.value)}
                      placeholder="11:00 AM"
                    />
                  </div>
                </section>

                {/* Common Hotel Facilities */}
                <section className="space-y-2.5 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                    Common hotel facilities
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {HOTEL_COMMON_FACILITIES.map((item) => {
                      const Icon = item.icon;
                      const active = propertyAmenities.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="checkbox"
                          aria-checked={active}
                          onClick={() => togglePropertyAmenity(item.id)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] border px-3 text-[13.5px] font-semibold cursor-pointer',
                            active
                              ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                              : 'border-[#E5E7EB] bg-white text-[#475569]',
                          )}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Icon size={16} strokeWidth={1.9} />
                            <span>{item.label}</span>
                          </span>
                          <span
                            className={cn(
                              'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                              active
                                ? 'border-[#BE185D] bg-[#BE185D] text-white'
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

                {/* Expandable Hotel Description, Rules & Verification */}
                <section className="border-t border-[#E5E7EB] pt-2 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setMoreHotelOpen((v) => !v)}
                    className="flex min-h-[44px] w-full items-center justify-between text-left text-[15px] font-bold text-[#111827] cursor-pointer dark:text-[var(--rahi-fg)]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Info size={18} strokeWidth={1.9} className="text-[#BE185D]" />
                      <span>Description, rules &amp; verification</span>
                    </span>
                    <ChevronDown
                      size={18}
                      className={cn('text-[#475569] transition-transform', moreHotelOpen && 'rotate-180')}
                    />
                  </button>

                  {moreHotelOpen && (
                    <div className="space-y-3 pt-2 pb-1">
                      <TextAreaField
                        label="Property description"
                        rows={2}
                        value={propertyDescription}
                        onChange={(e) => setPropertyDescription(e.target.value)}
                        placeholder="Describe ambience, nearby landmarks..."
                      />
                      <TextAreaField
                        label="House rules"
                        rows={2}
                        value={houseRulesInput}
                        onChange={(e) => setHouseRulesInput(e.target.value)}
                      />
                      <TextField
                        label="Cancellation policy"
                        value={cancellationPolicy}
                        onChange={(e) => setCancellationPolicy(e.target.value)}
                      />
                      <TextField
                        label="GST / Tourism registration (optional)"
                        value={propertyVerificationNote}
                        onChange={(e) => setPropertyVerificationNote(e.target.value)}
                      />
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </form>
      )}

      {/* STEP 3 OF 4: PHOTOS */}
      {stepIdx === 1 && (
        <div className="space-y-4 pb-8">
          <div className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Camera size={18} strokeWidth={1.9} className="text-[#BE185D]" />
              <span className="text-[15.5px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                {isHotelMode ? 'Hotel & common area photos' : 'Stay photos'}
              </span>
            </div>
            <CameraCapture
              variant="grid"
              photos={propertyPhotos}
              onChange={setPropertyPhotos}
              maxPhotos={4}
              minPhotos={1}
              guidedSlots={['Exterior / Entrance', 'Room View', 'Bathroom / Lounge']}
              accentColor={theme.primaryHex}
            />
          </div>

          {isHotelMode && roomTypes.length > 0 && (
            <div className="space-y-2.5 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
              <h3 className="text-[15px] font-bold text-[#111827]">
                Room Type Pricing &amp; Commission Summary
              </h3>
              <ul className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
                {roomTypes.map((rt) => (
                  <li key={rt.localId} className="space-y-1 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[14px] font-bold text-[#111827]">
                        {rt.roomTypeName} · {rt.totalRooms} rooms
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoomDraft(rt);
                          setRoomSheetOpen(true);
                        }}
                        className="text-[12.5px] font-semibold text-[#BE185D] cursor-pointer"
                      >
                        Edit pricing
                      </button>
                    </div>
                    <CommissionPricingPreviewCard
                      category="stay"
                      basePriceRupees={rt.priceRupees}
                      unitLabel="night"
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* STEP 4 OF 4: REVIEW & PUBLISH */}
      {stepIdx === 2 &&
        (isHotelMode && roomTypes.length > 0 ? (
          <div className="space-y-4 pb-8">
            <div className="space-y-2 border-t border-[#E5E7EB] pt-4">
              <span className="inline-flex rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[11.5px] font-semibold uppercase text-[#BE185D]">
                Hotel
              </span>
              <h3 className="text-[18px] font-bold text-[#111827]">
                {propertyBusinessName || 'Stay Property'}
              </h3>
              <p className="text-[13.5px] text-[#475569]">
                {selectedLoc.area}, {selectedLoc.city} · Check-in {checkInTime} · Out {checkOutTime}
              </p>
              {propertyAmenities.length > 0 && (
                <p className="text-[12.5px] text-[#475569]">
                  Facilities: {propertyAmenities.join(', ')}
                </p>
              )}
            </div>

            <div className="space-y-2.5 border-t border-[#E5E7EB] pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-[15px] font-bold text-[#111827]">
                  Room Types ({roomTypes.length} {roomTypes.length === 1 ? 'room type' : 'room types'})
                </h4>
                <button
                  type="button"
                  onClick={() => setStepIdx(0)}
                  className="text-[13px] font-semibold text-[#BE185D] cursor-pointer"
                >
                  Edit rooms
                </button>
              </div>
              <ul className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
                {roomTypes.map((rt) => (
                  <li key={rt.localId} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={rt.images[0] || '/assets/stays/hotel-deluxe-king.webp'}
                        alt={rt.roomTypeName}
                        className="h-11 w-11 shrink-0 rounded-[8px] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#111827]">
                          {rt.roomTypeName}
                        </p>
                        <p className="text-[12px] text-[#475569]">
                          {rt.totalRooms} rooms · Max {rt.maxAdults} guests · {rt.bedType}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[14px] font-bold text-[#BE185D] tabular-nums">
                      ₹{rt.priceRupees}/night
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <ReviewAndPublishStep
            category="stay"
            listing={previewListing}
            provider={provider}
            isVerified={isVerifiedForStay}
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
              <p className="text-[12px] font-bold uppercase tracking-wider text-[#BE185D]">
                Step {stepNumber} of 4 · Stay Partner Portal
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
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#FFF1F2]">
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

      <StayRoomTypeSheet
        open={roomSheetOpen}
        onOpenChange={setRoomSheetOpen}
        initialDraft={editingRoomDraft}
        hideRoomCount={!isHotelMode}
        onSave={handleSaveRoomDraft}
      />

      <ProviderAIAssistantSheet
        open={aiOpen}
        onOpenChange={setAiOpen}
        categoryHint="stay"
        onApplyDraft={handleApplyAI}
      />
    </>
  );
}
