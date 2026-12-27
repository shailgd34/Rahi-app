import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bike,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CookingPot,
  Info,
  MapPin,
  Pencil,
  Plus,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { AvailabilityFrequency, FoodListing, WeekdayCode } from '@/types/domain';
import type { ListingInput } from '@/services/interfaces';
import { rahiService } from '@/services/mock/rahiService';
import { getEffectiveCommissionPercentage } from '@/utils/pricing';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useProviderStore } from '@/stores/useProviderStore';
import { useUIStore } from '@/stores/useUIStore';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { CameraCapture, type CapturedPhoto } from '@/components/shared/CameraCapture';
import { Button } from '@/components/ui/Button';
import { WizardShell } from './WizardShell';
import { FloatingAIButton } from './FloatingAIButton';
import { CommissionPricingPreviewCard } from './CommissionPricingPreviewCard';
import { AvailabilityScheduleSection } from './AvailabilityScheduleSection';
import { FieldInfoPopover } from './FieldInfoPopover';
import { StepperField } from './StepperField';
import { ProviderAIAssistantSheet, type AIDraftPatch } from './ProviderAIAssistantSheet';
import {
  createEmptyMenuItemDraft,
  FoodMenuItemSheet,
  type WizardMenuItemDraft,
} from './FoodMenuItemSheet';
import { cn } from '@/utils/cn';

const BUSINESS_TYPES: Array<{
  id: Exclude<NonNullable<FoodListing['foodSource']>, 'homemade'>;
  label: string;
  hiLabel: string;
}> = [
  { id: 'restaurant_hotel', label: 'Restaurant', hiLabel: 'रेस्टोरेंट' },
  { id: 'hotel_kitchen', label: 'Hotel Kitchen', hiLabel: 'होटल किचन' },
  { id: 'tiffin_service', label: 'Tiffin Service', hiLabel: 'टिफिन सेवा' },
  { id: 'cloud_kitchen', label: 'Cloud Kitchen', hiLabel: 'क्लाउड किचन' },
];

const WEEKDAYS_LIST: WeekdayCode[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const ALLERGEN_OPTIONS = ['Peanuts', 'Dairy', 'Gluten', 'Eggs', 'Soy'];
const MEAL_CHOICES: Array<{ id: FoodListing['mealType']; label: string }> = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'tiffin', label: 'Tiffin' },
  { id: 'snacks', label: 'Snacks' },
  { id: 'dinner', label: 'Dinner' },
];

interface WizardExportProps {
  variant?: 'wizard' | 'desktop';
  exportStepIdx?: number;
  exportMoreOpen?: boolean;
  exportAiOpen?: boolean;
  exportAiInitialState?: import('./ProviderAIAssistantSheet').ProviderAIExportState;
  exportPhotos?: CapturedPhoto[];
}

export function FoodWizardPage({
  variant = 'wizard',
  exportStepIdx,
  exportMoreOpen = false,
  exportAiOpen = false,
  exportAiInitialState,
  exportPhotos,
}: WizardExportProps = {}) {
  const { id: editListingId } = useParams<{ id?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const preselectedEstId = new URLSearchParams(location.search).get('establishmentId') || '';

  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const language = usePreferencesStore((s) => s.language);
  const isHi = language === 'hi';
  const { listingDrafts, saveListingDraft, clearListingDraft } = useProviderStore();
  const addToast = useUIStore((s) => s.addToast);
  const theme = SERVICE_THEMES.food;

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });
  const provider = providerQuery.data;

  const estsQuery = useQuery({
    queryKey: ['provider-food-establishments', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderFoodEstablishments(provider.id) : []),
    enabled: Boolean(provider),
  });
  const providerEstablishments = useMemo(() => estsQuery.data ?? [], [estsQuery.data]);

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
  });
  const foodCommissionPct = getEffectiveCommissionPercentage(
    'food',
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

  const savedDraft = !editListingId ? listingDrafts.food : undefined;

  // 0 = Step 2 of 4 (Details), 1 = Step 3 of 4 (Photos), 2 = Step 4 of 4 (Review & Publish)
  const [stepIdx, setStepIdx] = useState<number>(() =>
    exportStepIdx ?? Math.min(2, savedDraft?.step ?? 0),
  );
  const [aiOpen, setAiOpen] = useState(exportAiOpen);

  // Common + Homemade single-item states
  const [title, setTitle] = useState<string>(() => (savedDraft?.data.title as string) || '');
  const [priceRupees, setPriceRupees] = useState<string>(
    () => (savedDraft?.data.priceRupees as string) || '',
  );
  const [deliveryPriceRupees, setDeliveryPriceRupees] = useState<string>(
    () => (savedDraft?.data.deliveryPriceRupees as string) || '',
  );
  const [deliveryRadiusKm, setDeliveryRadiusKm] = useState<string>(
    () => (savedDraft?.data.deliveryRadiusKm as string) || '4',
  );
  const [deliveryFrom, setDeliveryFrom] = useState<string>(
    () => (savedDraft?.data.deliveryFrom as string) || '11:30 AM',
  );
  const [deliveryUntil, setDeliveryUntil] = useState<string>(
    () => (savedDraft?.data.deliveryUntil as string) || '2:30 PM',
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
  const [availableFrom, setAvailableFrom] = useState<string>(
    () => (savedDraft?.data.availableFrom as string) || '11:30 AM',
  );
  const [availableUntil, setAvailableUntil] = useState<string>(
    () => (savedDraft?.data.availableUntil as string) || '2:30 PM',
  );
  const [description, setDescription] = useState<string>(
    () => (savedDraft?.data.description as string) || '',
  );
  const [isVeg, setIsVeg] = useState<boolean>(() =>
    typeof savedDraft?.data.isVeg === 'boolean' ? savedDraft.data.isVeg : true,
  );
  const [foodSource, setFoodSource] = useState<NonNullable<FoodListing['foodSource']>>(
    () => (savedDraft?.data.foodSource as NonNullable<FoodListing['foodSource']>) || 'homemade',
  );
  const [mealType, setMealType] = useState<FoodListing['mealType']>(
    () => (savedDraft?.data.mealType as FoodListing['mealType']) || 'lunch',
  );
  const [availabilityFreq, setAvailabilityFreq] = useState<AvailabilityFrequency>('daily');
  const [selectedDays, setSelectedDays] = useState<WeekdayCode[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [allowPickup, setAllowPickup] = useState<boolean>(() =>
    typeof savedDraft?.data.allowPickup === 'boolean' ? savedDraft.data.allowPickup : true,
  );
  const [allowDelivery, setAllowDelivery] = useState<boolean>(() =>
    typeof savedDraft?.data.allowDelivery === 'boolean' ? savedDraft.data.allowDelivery : false,
  );
  const [moreOpen, setMoreOpen] = useState<boolean>(exportMoreOpen);
  const [portionSize, setPortionSize] = useState<string>('1 full plate');
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [allergenStatus, setAllergenStatus] = useState<'declared' | 'none' | 'unknown'>('unknown');

  // Business / Multi-Item Menu states (conditional when foodSource !== 'homemade')
  const [selectedEstablishmentId, setSelectedEstablishmentId] = useState<string>(
    () => preselectedEstId || (savedDraft?.data.selectedEstablishmentId as string) || '__new__',
  );
  const [kitchenOrBusinessName, setKitchenOrBusinessName] = useState<string>(
    () => (savedDraft?.data.kitchenOrBusinessName as string) || '',
  );
  const [cuisinesInput, setCuisinesInput] = useState<string>(
    () => (savedDraft?.data.cuisinesInput as string) || 'North Indian, South Indian',
  );
  const [fssaiNumber, setFssaiNumber] = useState<string>(
    () => (savedDraft?.data.fssaiNumber as string) || '',
  );
  const [kitchenDietaryType, setKitchenDietaryType] = useState<
    'pure_veg' | 'veg_non_veg' | 'non_veg_only'
  >(() => (savedDraft?.data.kitchenDietaryType as 'pure_veg' | 'veg_non_veg' | 'non_veg_only') || 'veg_non_veg');
  const [dineInAvailable, setDineInAvailable] = useState<boolean>(
    () => typeof savedDraft?.data.dineInAvailable === 'boolean' ? savedDraft.data.dineInAvailable : false,
  );
  const [seatingCapacity, setSeatingCapacity] = useState<string>(
    () => (savedDraft?.data.seatingCapacity as string) || '24',
  );
  const [avgPrepTimeMinutes, setAvgPrepTimeMinutes] = useState<string>(
    () => (savedDraft?.data.avgPrepTimeMinutes as string) || '20',
  );
  const [packagingChargeRupees, setPackagingChargeRupees] = useState<string>(
    () => (savedDraft?.data.packagingChargeRupees as string) || '0',
  );
  const [tiffinPlanType, setTiffinPlanType] = useState<'per_meal' | 'weekly' | 'monthly'>(
    () => (savedDraft?.data.tiffinPlanType as 'per_meal' | 'weekly' | 'monthly') || 'per_meal',
  );
  const [menuCategory, setMenuCategory] = useState<string>(
    () => (savedDraft?.data.menuCategory as string) || 'Main Course',
  );
  const [menuItems, setMenuItems] = useState<WizardMenuItemDraft[]>(() =>
    Array.isArray(savedDraft?.data.menuItems)
      ? (savedDraft.data.menuItems as WizardMenuItemDraft[])
      : [],
  );
  const [tiffinPlansEnabled, setTiffinPlansEnabled] = useState<
    Array<'per_meal' | 'weekly' | 'monthly'>
  >(() =>
    Array.isArray(savedDraft?.data.tiffinPlansEnabled)
      ? (savedDraft.data.tiffinPlansEnabled as Array<'per_meal' | 'weekly' | 'monthly'>)
      : ['per_meal'],
  );
  const [tiffinPerMealPrice, setTiffinPerMealPrice] = useState<string>(
    () => (savedDraft?.data.tiffinPerMealPrice as string) || '90',
  );
  const [tiffinWeeklyPrice, setTiffinWeeklyPrice] = useState<string>(
    () => (savedDraft?.data.tiffinWeeklyPrice as string) || '1150',
  );
  const [tiffinMonthlyPrice, setTiffinMonthlyPrice] = useState<string>(
    () => (savedDraft?.data.tiffinMonthlyPrice as string) || '4200',
  );
  const [menuSheetOpen, setMenuSheetOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<WizardMenuItemDraft | null>(null);
  const [lastBusinessType, setLastBusinessType] = useState<
    Exclude<NonNullable<FoodListing['foodSource']>, 'homemade'>
  >(() =>
    foodSource !== 'homemade' ? foodSource : 'restaurant_hotel',
  );
  const [packagingDispatchNote, setPackagingDispatchNote] = useState<string>('');

  const [photos, setPhotos] = useState<CapturedPhoto[]>(exportPhotos ?? []);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);

  const isHomemadeSource = foodSource === 'homemade';
  const isBusinessMultiMode = !isHomemadeSource && !editListingId;

  useEffect(() => {
    if (!preselectedEstId || editListingId) return;
    const matched = providerEstablishments.find((e) => e.id === preselectedEstId);
    if (matched) {
      setFoodSource(matched.foodSource === 'homemade' ? 'restaurant_hotel' : matched.foodSource);
      setSelectedEstablishmentId(matched.id);
      setKitchenOrBusinessName(matched.name);
      setCuisinesInput(matched.cuisines.join(', '));
      setDescription(matched.description);
      setLocationId(matched.publicLocation.id);
      if (matched.privateAddress) setPrivateAddress(matched.privateAddress);
      setAvailableFrom(matched.operatingHours.from);
      setAvailableUntil(matched.operatingHours.until);
      setDeliveryFrom(matched.operatingHours.from);
      setDeliveryUntil(matched.operatingHours.until);
      if (matched.deliveryRadiusKm) setDeliveryRadiusKm(String(matched.deliveryRadiusKm));
      if (matched.menuCategories[0]) setMenuCategory(matched.menuCategories[0]);
      setAllowPickup(matched.fulfillmentOptions.includes('pickup'));
      setAllowDelivery(matched.fulfillmentOptions.includes('local_delivery'));
      if (matched.fssaiNumber) setFssaiNumber(matched.fssaiNumber);
    }
  }, [preselectedEstId, editListingId, providerEstablishments]);

  useEffect(() => {
    const existing = existingQuery.data?.listing;
    if (existing && existing.category === 'food') {
      if (existing.establishmentId) setSelectedEstablishmentId(existing.establishmentId);
      if (existing.menuCategory) setMenuCategory(existing.menuCategory);
      setTitle(existing.title);
      setPriceRupees(
        String(Math.round((existing.pickupPriceMinor ?? existing.priceMinor) / 100)),
      );
      setDeliveryPriceRupees(
        String(Math.round((existing.deliveryPriceMinor ?? existing.priceMinor) / 100)),
      );
      if (existing.deliveryRadiusKm) setDeliveryRadiusKm(String(existing.deliveryRadiusKm));
      if (existing.deliveryFrom) setDeliveryFrom(existing.deliveryFrom);
      if (existing.deliveryUntil) setDeliveryUntil(existing.deliveryUntil);
      setPortionSize(existing.portionSize);
      setMealType(existing.mealType);
      setDescription(existing.description);
      setCuisinesInput(existing.cuisine);
      setAvailableFrom(existing.availableFrom);
      setAvailableUntil(existing.availableUntil);
      if (existing.availabilitySchedule) {
        setAvailabilityFreq(existing.availabilitySchedule.frequency);
        if (existing.availabilitySchedule.date) setAvailableDate(existing.availabilitySchedule.date);
        if (existing.availabilitySchedule.daysOfWeek?.length) {
          setSelectedDays(existing.availabilitySchedule.daysOfWeek);
        }
      }
      setAvailableServings(String(existing.availableServings));
      setLocationId(existing.publicLocation.id);
      setPrivateAddress(existing.privateAddress || '');
      setAllowPickup(existing.fulfillmentOptions.includes('pickup'));
      setAllowDelivery(existing.fulfillmentOptions.includes('local_delivery'));
      setIsVeg(!existing.dietary.includes('non_veg'));
      setFoodSource(
        existing.foodSource ?? (existing.isHomemade === false ? 'tiffin_service' : 'homemade'),
      );
      setKitchenOrBusinessName(existing.kitchenOrBusinessName || '');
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

  const resolvedSelectedEstablishment = !isHomemadeSource
    ? providerEstablishments.find((e) => e.id === selectedEstablishmentId)
    : undefined;

  const businessLabel =
    foodSource === 'restaurant_hotel'
      ? 'Restaurant'
      : foodSource === 'hotel_kitchen'
        ? 'Hotel Kitchen'
        : foodSource === 'tiffin_service'
          ? 'Tiffin Service'
          : foodSource === 'cloud_kitchen'
            ? 'Cloud Kitchen'
            : foodSource === 'other'
              ? 'Food Business'
              : 'Homemade Food';

  const persistDraftSnapshot = (nextStep: number, nextMenuItems = menuItems) => {
    saveListingDraft('food', nextStep, {
      title,
      priceRupees,
      deliveryPriceRupees,
      deliveryRadiusKm,
      deliveryFrom,
      deliveryUntil,
      allowPickup,
      allowDelivery,
      availableFrom,
      availableUntil,
      availableServings,
      description,
      cuisinesInput,
      fssaiNumber,
      mealType,
      isVeg,
      foodSource,
      selectedEstablishmentId,
      kitchenOrBusinessName,
      menuCategory,
      menuItems: nextMenuItems,
      kitchenDietaryType,
      dineInAvailable,
      seatingCapacity,
      tiffinPlanType,
      tiffinPlansEnabled,
      tiffinPerMealPrice,
      tiffinWeeklyPrice,
      tiffinMonthlyPrice,
      packagingDispatchNote,
    });
  };

  const handleApplyAI = (patch: AIDraftPatch) => {
    if (isBusinessMultiMode) {
      if (patch.title) setKitchenOrBusinessName(patch.title);
      if (patch.description) setDescription(patch.description);
    } else {
      if (patch.title) setTitle(patch.title);
      if (patch.priceRupees) setPriceRupees(patch.priceRupees);
      if (patch.quantity) setAvailableServings(patch.quantity);
      if (patch.description) setDescription(patch.description);
      if (patch.mealType) setMealType(patch.mealType);
      if (typeof patch.isVeg === 'boolean') setIsVeg(patch.isVeg);
    }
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
    if (isBusinessMultiMode) {
      const bName = kitchenOrBusinessName.trim() || businessLabel;
      setDescription(
        `${bName} serving freshly prepared ${cuisinesInput.trim() || 'Indian'} dishes from ${availableFrom} to ${availableUntil}.`,
      );
      return;
    }
    const base = title.trim() || 'home meal';
    setDescription(
      `Freshly prepared homemade ${base.toLowerCase()}, packed cleanly for pickup.`,
    );
  };

  const buildPayload = (
    status: FoodListing['status'],
    providerIdOverride?: string,
    establishmentIdOverride?: string,
    menuItem?: WizardMenuItemDraft,
  ): ListingInput => {
    const resolvedEstName = !isHomemadeSource
      ? resolvedSelectedEstablishment?.name || kitchenOrBusinessName.trim() || businessLabel
      : undefined;
    const itemTitle = menuItem?.title || title.trim() || 'Home Meal';
    const itemPickup = menuItem
      ? menuItem.allowPickup
        ? Math.max(10, Number(menuItem.pickupPriceRupees) || 50) * 100
        : undefined
      : allowPickup
        ? Math.max(10, Number(priceRupees) || 50) * 100
        : undefined;
    const itemDelivery = menuItem
      ? menuItem.allowDelivery
        ? Math.max(10, Number(menuItem.deliveryPriceRupees) || Number(menuItem.pickupPriceRupees) || 70) * 100
        : undefined
      : allowDelivery
        ? Math.max(10, Number(deliveryPriceRupees) || Number(priceRupees) || 70) * 100
        : undefined;

    const resolvedBaseMinor =
      itemPickup !== undefined && itemDelivery !== undefined
        ? Math.min(itemPickup, itemDelivery)
        : itemPickup ?? itemDelivery ?? 5000;

    const useAllergens = menuItem ? menuItem.allergens : selectedAllergens;
    const useAllergenStatus = menuItem ? menuItem.allergenStatus : allergenStatus;
    const resolvedAllergens =
      useAllergenStatus === 'unknown'
        ? ['Allergen details not declared']
        : useAllergenStatus === 'none'
          ? []
          : useAllergens;

    const itemAllowPickup = menuItem ? menuItem.allowPickup : allowPickup;
    const itemAllowDelivery = menuItem ? menuItem.allowDelivery : allowDelivery;
    const itemServings = menuItem
      ? Math.max(0, Number(menuItem.availableServings) || 1)
      : Math.max(0, Number(availableServings) || 1);
    const itemImages = menuItem
      ? [menuItem.photoUrl, ...photos.map((p) => p.dataUrl).filter((u) => u !== menuItem.photoUrl)]
      : photos.length > 0
        ? photos.map((p) => p.dataUrl)
        : ['/assets/food/special-thali.webp'];

    return {
      id: editListingId || undefined,
      providerId: providerIdOverride || provider?.id || 'prv-1',
      category: 'food',
      establishmentId: !isHomemadeSource
        ? establishmentIdOverride ??
          (selectedEstablishmentId && selectedEstablishmentId !== '__new__'
            ? selectedEstablishmentId
            : undefined)
        : undefined,
      menuCategory: !isHomemadeSource ? menuItem?.menuCategory || menuCategory : undefined,
      isAvailableToday: menuItem ? menuItem.isAvailableToday : true,
      title: itemTitle,
      description:
        menuItem?.description.trim() ||
        description.trim() ||
        `Freshly prepared ${itemTitle.toLowerCase()} available now.`,
      images: itemImages.length > 0 ? itemImages : ['/assets/food/special-thali.webp'],
      publicLocation: selectedLocation,
      privateAddress: privateAddress.trim() || `${selectedLocation.area}, ${selectedLocation.city}`,
      priceMinor: resolvedBaseMinor,
      pickupPriceMinor: itemPickup,
      deliveryPriceMinor: itemDelivery,
      deliveryRadiusKm: itemAllowDelivery ? Math.max(1, Number(deliveryRadiusKm) || 4) : undefined,
      deliveryFrom: itemAllowDelivery ? deliveryFrom.trim() || availableFrom.trim() : undefined,
      deliveryUntil: itemAllowDelivery ? deliveryUntil.trim() || availableUntil.trim() : undefined,
      currency: 'INR',
      status,
      viewCount: existingQuery.data?.listing.viewCount ?? 0,
      unlockCount: existingQuery.data?.listing.unlockCount ?? 0,
      saveCount: existingQuery.data?.listing.saveCount ?? 0,
      publishingFeePaid: existingQuery.data?.listing.publishingFeePaid ?? false,
      contactPreferences: ['chat', 'phone'],
      cuisine: !isHomemadeSource
        ? cuisinesInput.split(',')[0]?.trim() || 'Indian'
        : mealType === 'snacks'
          ? 'Snacks & Chaat'
          : 'Home Kitchen',
      mealType:
        menuItem?.menuCategory === 'Breakfast'
          ? 'breakfast'
          : menuItem?.menuCategory === 'Snacks & Bowls'
            ? 'snacks'
            : menuItem?.menuCategory === 'Thali'
              ? 'tiffin'
              : mealType,
      dietary: [
        (menuItem ? menuItem.isVeg : isVeg) ? 'veg' : 'non_veg',
        ...(menuItem?.isJainAvailable ? (['jain'] as const) : []),
      ],
      allergens: resolvedAllergens,
      allergenStatus: useAllergenStatus,
      portionSize: menuItem?.portionSize || portionSize.trim() || '1 plate',
      availableServings: itemServings,
      prepTimeMinutes: menuItem
        ? Math.max(5, Number(menuItem.prepTimeMinutes) || 15)
        : Math.max(5, Number(avgPrepTimeMinutes) || 15),
      spiceLevel: menuItem?.spiceLevel,
      isJainAvailable: menuItem?.isJainAvailable,
      isBestseller: menuItem?.isBestseller,
      addOnsNote: menuItem?.addOnsNote?.trim() || undefined,
      availableFrom: availableFrom.trim() || '11:30 AM',
      availableUntil: availableUntil.trim() || '2:30 PM',
      availabilitySchedule: {
        frequency: availabilityFreq,
        date: availabilityFreq === 'one_time' ? availableDate : undefined,
        startDate: availabilityFreq !== 'one_time' ? availableDate : undefined,
        daysOfWeek: availabilityFreq === 'selected_days' ? selectedDays : undefined,
        fromTime: availableFrom.trim() || '11:30 AM',
        untilTime: availableUntil.trim() || '2:30 PM',
        capacity: itemServings,
      },
      fulfillmentOptions: [
        ...(itemAllowPickup ? (['pickup'] as const) : []),
        ...(itemAllowDelivery ? (['local_delivery'] as const) : []),
      ],
      foodSource,
      kitchenOrBusinessName: resolvedEstName,
      isHomemade: isHomemadeSource,
      isFreshlyCooked: true,
      fssaiNumber: !isHomemadeSource ? fssaiNumber.trim() || undefined : undefined,
      expiresAt:
        existingQuery.data?.listing.expiresAt ||
        new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
    };
  };

  const ensureBusinessEstablishment = async (resolvedProviderId: string): Promise<string | undefined> => {
    if (isHomemadeSource) return undefined;
    const existingEstId =
      selectedEstablishmentId && selectedEstablishmentId !== '__new__'
        ? selectedEstablishmentId
        : undefined;
    if (existingEstId) {
      // Keep establishment details in sync if edited
      const currentEst = providerEstablishments.find((e) => e.id === existingEstId);
      if (currentEst) {
        const categoriesUnion = Array.from(
          new Set([
            ...currentEst.menuCategories,
            ...menuItems.map((m) => m.menuCategory),
          ]),
        );
        await rahiService.createOrUpdateFoodEstablishment({
          ...currentEst,
          name: kitchenOrBusinessName.trim() || currentEst.name,
          description: description.trim() || currentEst.description,
          coverImage: photos[0]?.dataUrl || currentEst.coverImage,
          cuisines: cuisinesInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          menuCategories: categoriesUnion,
          publicLocation: selectedLocation,
          privateAddress: privateAddress.trim() || currentEst.privateAddress,
          deliveryRadiusKm: allowDelivery ? Math.max(1, Number(deliveryRadiusKm) || 4) : currentEst.deliveryRadiusKm,
          operatingHours: {
            from: availableFrom.trim() || currentEst.operatingHours.from,
            until: availableUntil.trim() || currentEst.operatingHours.until,
          },
          fssaiNumber: fssaiNumber.trim() || currentEst.fssaiNumber,
          kitchenDietaryType,
          dineInAvailable:
            foodSource === 'restaurant_hotel' || foodSource === 'hotel_kitchen' ? dineInAvailable : false,
          seatingCapacity:
            (foodSource === 'restaurant_hotel' || foodSource === 'hotel_kitchen') && dineInAvailable
              ? Math.max(1, Number(seatingCapacity) || 20)
              : undefined,
          avgPrepTimeMinutes: Math.max(5, Number(avgPrepTimeMinutes) || 20),
          packagingChargeMinor: Math.max(0, Number(packagingChargeRupees) || 0) * 100,
          tiffinPlanType: foodSource === 'tiffin_service' ? tiffinPlanType : undefined,
        });
      }
      return existingEstId;
    }

    const estName = kitchenOrBusinessName.trim() || businessLabel;
    const createdEst = await rahiService.createOrUpdateFoodEstablishment({
      providerId: resolvedProviderId,
      name: estName,
      foodSource,
      description:
        description.trim() || `${estName} serving freshly prepared meals across local menus.`,
      coverImage: photos[0]?.dataUrl || menuItems[0]?.photoUrl || '/assets/food/cat-restaurant.webp',
      cuisines: cuisinesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      menuCategories: Array.from(
        new Set([
          'Breakfast',
          'Main Course',
          'Thali',
          'Snacks & Bowls',
          ...menuItems.map((m) => m.menuCategory),
        ]),
      ),
      publicLocation: selectedLocation,
      privateAddress: privateAddress.trim() || `${selectedLocation.area}, ${selectedLocation.city}`,
      fulfillmentOptions: [
        ...(allowPickup ? (['pickup'] as const) : []),
        ...(allowDelivery ? (['local_delivery'] as const) : []),
      ],
      deliveryRadiusKm: allowDelivery ? Math.max(1, Number(deliveryRadiusKm) || 4) : undefined,
      operatingHours: {
        from: availableFrom.trim() || '8:00 AM',
        until: availableUntil.trim() || '10:00 PM',
      },
      fssaiNumber: fssaiNumber.trim() || undefined,
      kitchenDietaryType,
      dineInAvailable:
        foodSource === 'restaurant_hotel' || foodSource === 'hotel_kitchen' ? dineInAvailable : false,
      seatingCapacity:
        (foodSource === 'restaurant_hotel' || foodSource === 'hotel_kitchen') && dineInAvailable
          ? Math.max(1, Number(seatingCapacity) || 20)
          : undefined,
      avgPrepTimeMinutes: Math.max(5, Number(avgPrepTimeMinutes) || 20),
      packagingChargeMinor: Math.max(0, Number(packagingChargeRupees) || 0) * 100,
      tiffinPlanType: foodSource === 'tiffin_service' ? tiffinPlanType : undefined,
      isAcceptingOrders: true,
      status: 'active',
    });
    return createdEst.id;
  };

  const handleSaveAndExit = async () => {
    persistDraftSnapshot(stepIdx);
    const hasDraftItems = isBusinessMultiMode
      ? kitchenOrBusinessName.trim().length >= 2 || menuItems.length > 0
      : title.trim().length >= 2;
    if (hasDraftItems) {
      const resolvedId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'food')).id : undefined);
      if (resolvedId) {
        if (isBusinessMultiMode && menuItems.length > 0) {
          const estId = await ensureBusinessEstablishment(resolvedId);
          for (const item of menuItems) {
            await rahiService.createOrUpdateListing(buildPayload('draft', resolvedId, estId, item));
          }
        } else if (!isBusinessMultiMode) {
          await rahiService.createOrUpdateListing(buildPayload('draft', resolvedId));
        }
        await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
        await queryClient.invalidateQueries({ queryKey: ['provider-listings', resolvedId] });
        await queryClient.invalidateQueries({
          queryKey: ['provider-food-establishments', resolvedId],
        });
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
      persistDraftSnapshot(next);
      return;
    }

    setSubmitting(true);
    try {
      const resolvedProviderId =
        provider?.id ??
        (currentUser ? (await rahiService.ensureProviderProfile(currentUser.id, 'food')).id : undefined);
      if (!resolvedProviderId) throw new Error('Unable to load provider account');

      const existing = existingQuery.data?.listing;
      const isExistingActive = Boolean(existing && existing.status === 'active');
      const isFoodVerified = Boolean(
        provider &&
          (provider.verificationStatus === 'approved' ||
            provider.categoryVerification.food === 'approved'),
      );

      // Multi-item Restaurant / Business Publish Flow
      if (isBusinessMultiMode && menuItems.length > 0) {
        const estId = await ensureBusinessEstablishment(resolvedProviderId);
        const savedListings: FoodListing[] = [];

        for (const item of menuItems) {
          const saved = await rahiService.createOrUpdateListing(
            buildPayload('draft', resolvedProviderId, estId, item),
          );
          if (isFoodVerified && currentUser) {
            const pub = await rahiService.publishProviderListing(saved.id, currentUser.id);
            if (pub.category === 'food') savedListings.push(pub);
          } else if (saved.category === 'food') {
            savedListings.push(saved);
          }
        }

        clearListingDraft('food');
        await queryClient.invalidateQueries();

        if (!isFoodVerified) {
          addToast({
            title: 'Restaurant & menu saved as draft. Complete verification to publish live.',
            variant: 'success',
          });
          navigate('/provider', { replace: true });
          return;
        }

        navigate(`/provider/services/${savedListings[0]!.id}/published`, { replace: true });
        return;
      }

      // Single-Item / Homemade / Edit Flow
      const resolvedEstId = !isHomemadeSource
        ? await ensureBusinessEstablishment(resolvedProviderId)
        : undefined;

      if (!isFoodVerified && !isExistingActive) {
        await rahiService.createOrUpdateListing(
          buildPayload('draft', resolvedProviderId, resolvedEstId),
        );
        clearListingDraft('food');
        await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
        await queryClient.invalidateQueries({ queryKey: ['provider-listings', resolvedProviderId] });
        addToast({
          title: 'Service draft saved. Complete verification to publish live.',
          variant: 'success',
        });
        navigate('/provider', { replace: true });
        return;
      }

      if (isExistingActive && existing && existing.category === 'food') {
        await rahiService.createOrUpdateListing(
          buildPayload('active', resolvedProviderId, resolvedEstId),
        );
        clearListingDraft('food');
        await queryClient.invalidateQueries({ queryKey: ['provider-profile', currentUser?.id] });
        await queryClient.invalidateQueries({ queryKey: ['provider-listings', resolvedProviderId] });
        addToast({ title: 'Service updated cleanly', variant: 'success' });
        navigate(`/provider/services/${existing.id}`, { replace: true });
        return;
      }

      const saved = await rahiService.createOrUpdateListing(
        buildPayload('draft', resolvedProviderId, resolvedEstId),
      );
      if (currentUser) {
        await rahiService.publishProviderListing(saved.id, currentUser.id);
      }
      clearListingDraft('food');
      await queryClient.invalidateQueries();
      navigate(`/provider/services/${saved.id}/published`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveMenuItem = (item: WizardMenuItemDraft) => {
    setError(null);
    setMenuItems((prev) => {
      const idx = prev.findIndex((x) => x.id === item.id);
      const next =
        idx !== -1 ? prev.map((x, i) => (i === idx ? item : x)) : [...prev, item];
      persistDraftSnapshot(stepIdx, next);
      return next;
    });
    setEditingMenuItem(null);
  };

  const handleRemoveMenuItem = (itemId: string) => {
    setMenuItems((prev) => {
      const next = prev.filter((x) => x.id !== itemId);
      persistDraftSnapshot(stepIdx, next);
      return next;
    });
  };

  const toggleAllergen = (item: string) => {
    setAllergenStatus('declared');
    setSelectedAllergens((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const toggleOperatingDay = (day: WeekdayCode) => {
    setSelectedDays((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day];
    });
  };

  const toggleTiffinPlan = (plan: 'per_meal' | 'weekly' | 'monthly') => {
    setTiffinPlansEnabled((prev) => {
      const next = prev.includes(plan)
        ? prev.length > 1
          ? prev.filter((p) => p !== plan)
          : prev
        : [...prev, plan];
      setTiffinPlanType(next[0] ?? 'per_meal');
      return next;
    });
  };

  const stepNumber = (stepIdx + 2) as 2 | 3 | 4;
  const questionHeading =
    stepIdx === 0
      ? isBusinessMultiMode
        ? isHi
          ? 'बिजनेस विवरण और मेन्यू'
          : 'Business details & menu'
        : isHi
          ? 'अपने भोजन के बारे में बताएं'
          : 'Tell us about your food'
      : stepIdx === 1
        ? isBusinessMultiMode
          ? isHi
            ? 'रेस्टोरेंट या किचन की फोटो जोड़ें'
            : 'Add restaurant or kitchen photos'
          : isHi
            ? 'डिश की फोटो जोड़ें'
            : 'Add dish photos'
        : isHi
          ? 'समीक्षा करें और प्रकाशित करें'
          : 'Review & Publish';

  const isVerifiedForFood = Boolean(
    provider &&
      (provider.verificationStatus === 'approved' ||
        provider.categoryVerification.food === 'approved'),
  );

  const primaryCtaLabel =
    stepIdx === 2
      ? existingQuery.data?.listing.status === 'active'
        ? isHi
          ? 'बदलाव सेव करें'
          : 'Save Changes'
        : isVerifiedForFood
          ? isBusinessMultiMode
            ? isHi
              ? 'मेन्यू प्रकाशित करें'
              : 'Publish Menu'
            : isHi
              ? 'सेवा प्रकाशित करें'
              : 'Publish Service'
          : isHi
            ? 'ड्राफ्ट सेव करें'
            : 'Save as Draft'
      : isHi
        ? 'आगे बढ़ें'
        : 'Continue';

  const wizardBody = (
    <>
        {/* STEP 2 OF 4: CLEAN FLAT WHITE FOOD FORM (HOMEMADE vs FOOD BUSINESS) */}
        {stepIdx === 0 && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void handleContinue();
            }}
            className="space-y-4 pb-8"
          >
            {/* Compact horizontal Food Source pills with meaningful icons & selection indicator */}
            <div className="space-y-2">
              <div
                className="grid grid-cols-2 gap-2.5"
                role="radiogroup"
                aria-label={isHi ? 'फूड प्रकार चुनें' : 'Food source'}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isHomemadeSource}
                  onClick={() => {
                    setFoodSource('homemade');
                    setError(null);
                    setFieldErrors({});
                  }}
                  className={cn(
                    'flex min-h-[46px] items-center justify-between gap-2 rounded-[12px] border px-3 text-[13.5px] font-semibold transition-colors cursor-pointer',
                    isHomemadeSource
                      ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-[var(--rahi-surface)] dark:text-slate-200',
                  )}
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <CookingPot
                      size={18}
                      strokeWidth={1.9}
                      className={cn(
                        'shrink-0',
                        isHomemadeSource ? 'text-[#1E3A8A] dark:text-blue-300' : 'text-[#64748B]',
                      )}
                    />
                    <span className="truncate">Homemade Food</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                      isHomemadeSource
                        ? 'border-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] bg-[#1E3A8A] text-white'
                        : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                    )}
                  >
                    {isHomemadeSource && <Check size={10} strokeWidth={3} />}
                  </span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!isHomemadeSource}
                  onClick={() => {
                    setFoodSource(lastBusinessType);
                    setError(null);
                    setFieldErrors({});
                  }}
                  className={cn(
                    'flex min-h-[46px] items-center justify-between gap-2 rounded-[12px] border px-3 text-[13.5px] font-semibold transition-colors cursor-pointer',
                    !isHomemadeSource
                      ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-[var(--rahi-surface)] dark:text-slate-200',
                  )}
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <Store
                      size={18}
                      strokeWidth={1.9}
                      className={cn(
                        'shrink-0',
                        !isHomemadeSource ? 'text-[#1E3A8A] dark:text-blue-300' : 'text-[#64748B]',
                      )}
                    />
                    <span className="truncate">Food Business</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                      !isHomemadeSource
                        ? 'border-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] bg-[#1E3A8A] text-white'
                        : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                    )}
                  >
                    {!isHomemadeSource && <Check size={10} strokeWidth={3} />}
                  </span>
                </button>
              </div>
            </div>

            {isBusinessMultiMode ? (
              /* ==================== FOOD BUSINESS FORM (FLAT WHITE, CONDITIONAL) ==================== */
              <div
                className={cn(
                  'grid grid-cols-1 gap-5',
                  variant === 'desktop' && 'lg:grid-cols-12 lg:items-start',
                )}
              >
                {/* Left / Main Column */}
                <div className={cn('space-y-4', variant === 'desktop' && 'lg:col-span-7')}>
                  {/* Section 1: Business Details */}
                  <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                    <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      {isHi ? 'बिजनेस विवरण' : 'Business Details'}
                    </h2>

                    <SelectField
                      label={isHi ? 'बिजनेस प्रकार' : 'Business type'}
                      value={foodSource === 'other' ? 'restaurant_hotel' : foodSource}
                      onValueChange={(val) => {
                        const typed = val as Exclude<NonNullable<FoodListing['foodSource']>, 'homemade'>;
                        setLastBusinessType(typed);
                        setFoodSource(typed);
                        setError(null);
                        setFieldErrors({});
                      }}
                      options={BUSINESS_TYPES.map((bt) => ({
                        value: bt.id,
                        label: isHi ? bt.hiLabel : bt.label,
                      }))}
                    />

                    <TextField
                      label={isHi ? 'बिजनेस नाम' : 'Business name'}
                      value={kitchenOrBusinessName}
                      onChange={(e) => {
                        setKitchenOrBusinessName(e.target.value);
                        if (fieldErrors.businessName) {
                          setFieldErrors((prev) => ({ ...prev, businessName: '' }));
                        }
                      }}
                      error={fieldErrors.businessName || undefined}
                      placeholder={
                        foodSource === 'restaurant_hotel'
                          ? 'e.g., Annapurna Family Restaurant'
                          : foodSource === 'hotel_kitchen'
                            ? 'e.g., Malwa Palace Hotel Kitchen'
                            : foodSource === 'tiffin_service'
                              ? 'e.g., Meera Tiffin Service'
                              : 'e.g., Palasia Cloud Kitchen'
                      }
                      className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                    />

                    {/* Food Served: Veg, Non-veg, Both */}
                    <div className="space-y-1.5">
                      <p className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                        {isHi ? 'परोसा जाने वाला भोजन' : 'Food served'}
                      </p>
                      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Food served">
                        {[
                          { id: 'pure_veg' as const, label: 'Veg' },
                          { id: 'non_veg_only' as const, label: 'Non-veg' },
                          { id: 'veg_non_veg' as const, label: 'Both' },
                        ].map((kd) => {
                          const active = kitchenDietaryType === kd.id;
                          return (
                            <button
                              key={kd.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setKitchenDietaryType(kd.id)}
                              className={cn(
                                'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border px-2 text-[13.5px] font-semibold cursor-pointer transition-colors',
                                active
                                  ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                                  : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                              )}
                            >
                              {kd.id === 'pure_veg' && (
                                <span
                                  aria-hidden="true"
                                  className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border border-[#15803D] bg-white"
                                >
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                                </span>
                              )}
                              {kd.id === 'non_veg_only' && (
                                <span
                                  aria-hidden="true"
                                  className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border border-[#92400E] bg-white"
                                >
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#92400E]" />
                                </span>
                              )}
                              {kd.id === 'veg_non_veg' && (
                                <span aria-hidden="true" className="inline-flex items-center gap-0.5 shrink-0">
                                  <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                                  <span className="h-2 w-2 rounded-full bg-[#92400E]" />
                                </span>
                              )}
                              <span>{kd.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <TextField
                      label={isHi ? 'व्यंजन प्रकार (Cuisine)' : 'Cuisine'}
                      value={cuisinesInput}
                      onChange={(e) => setCuisinesInput(e.target.value)}
                      placeholder="North Indian, South Indian, Chinese"
                      className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                    />

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                          {isHi ? 'विवरण' : 'Description'}
                        </span>
                        <button
                          type="button"
                          onClick={handleSuggestDescription}
                          className="inline-flex min-h-[34px] items-center gap-1 text-[13px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
                        >
                          <Sparkles size={15} strokeWidth={1.9} />
                          Suggest text
                        </button>
                      </div>
                      <TextAreaField
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Specialty dishes, hygiene, and fresh preparation."
                        className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                      />
                    </div>

                    <div className="flex items-center gap-1 pt-1">
                      <MapPin size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
                      <span className="text-[14px] font-semibold text-[#111827] dark:text-[var(--rahi-fg)]">
                        {isHi ? 'स्थान और पता' : 'Location'}
                      </span>
                    </div>

                    <SelectField
                      label={isHi ? 'एरिया / लोकेलिटी' : 'Area or locality'}
                      value={locationId}
                      onValueChange={setLocationId}
                      options={PRESET_INDIAN_LOCATIONS.map((loc) => ({
                        value: loc.id,
                        label: `${loc.area}, ${loc.city}`,
                      }))}
                    />

                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <span className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                          {isHi ? 'बिजनेस का पता' : 'Business address'}
                        </span>
                        <FieldInfoPopover
                          label="Business address"
                          content="Only shown to customers after they confirm an order, never displayed publicly."
                        />
                      </div>
                      <TextAreaField
                        aria-label={isHi ? 'बिजनेस का पता' : 'Business address'}
                        rows={2}
                        value={privateAddress}
                        onChange={(e) => setPrivateAddress(e.target.value)}
                        className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                      />
                    </div>
                  </section>

                  {/* Section 2: Opening Hours & Available Days */}
                  <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                    <h2 className="flex items-center gap-2 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      <Clock size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
                      <span>{isHi ? 'खुलने का समय' : 'Opening Hours'}</span>
                    </h2>

                    <div className="grid grid-cols-2 gap-3">
                      <TextField
                        label={isHi ? 'खुलने का समय' : 'Opening time'}
                        value={availableFrom}
                        onChange={(e) => setAvailableFrom(e.target.value)}
                        placeholder="8:00 AM"
                        className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                      />
                      <TextField
                        label={isHi ? 'बंद होने का समय' : 'Closing time'}
                        value={availableUntil}
                        onChange={(e) => setAvailableUntil(e.target.value)}
                        placeholder="10:00 PM"
                        className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[13.5px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                        {isHi ? 'उपलब्ध दिन' : 'Available days'}
                      </p>
                      <div className="grid grid-cols-7 gap-1.5">
                        {WEEKDAYS_LIST.map((day) => {
                          const active = selectedDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleOperatingDay(day)}
                              className={cn(
                                'min-h-[44px] rounded-[10px] border text-[12.5px] font-semibold cursor-pointer',
                                active
                                  ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                                  : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                              )}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Your Menu (Add, Edit, Remove — dish pricing & qty inside menu items) */}
                  <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="flex items-center gap-2 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                        <Utensils size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
                        <span>
                          {isHi ? `आपका मेन्यू (${menuItems.length})` : `Your Menu (${menuItems.length})`}
                        </span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMenuItem(
                            createEmptyMenuItemDraft({
                              allowPickup,
                              allowDelivery,
                              menuCategory,
                            }),
                          );
                          setMenuSheetOpen(true);
                        }}
                        style={{ backgroundImage: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)' }}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[12px] px-3.5 text-[13.5px] font-semibold text-white cursor-pointer"
                      >
                        <Plus size={15} />
                        Add Food Item
                      </button>
                    </div>

                    {fieldErrors.menu && (
                      <p role="alert" className="text-[13px] font-medium text-rose-600 dark:text-rose-400">
                        {fieldErrors.menu}
                      </p>
                    )}

                    {menuItems.length === 0 ? (
                      <div className="border-y border-dashed border-[#CBD5E1] py-4 text-center dark:border-slate-700">
                        <p className="text-[14px] font-medium text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                          {isHi ? 'अभी कोई डिश नहीं जोड़ी गई' : 'No dishes added yet'}
                        </p>
                      </div>
                    ) : (
                      <ul className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB] dark:divide-slate-800 dark:border-slate-800">
                        {menuItems.map((item) => (
                          <li key={item.id} className="flex items-center gap-3 py-2.5">
                            <img
                              src={item.photoUrl}
                              alt={item.title}
                              className="h-12 w-12 shrink-0 rounded-[10px] object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'h-2.5 w-2.5 shrink-0 rounded-full',
                                    item.isVeg ? 'bg-[#15803D]' : 'bg-[#B91C1C]',
                                  )}
                                />
                                <p className="truncate text-[14.5px] font-bold text-[#111827] dark:text-white">
                                  {item.title}
                                </p>
                              </div>
                              <p className="text-[12.5px] font-semibold text-[#1E3A8A] tabular-nums dark:text-blue-300">
                                {item.allowPickup && `Pickup ₹${item.pickupPriceRupees}`}
                                {item.allowPickup && item.allowDelivery && ' · '}
                                {item.allowDelivery && `Delivery ₹${item.deliveryPriceRupees}`}
                              </p>
                              <p className="text-[12px] text-[#475569] dark:text-slate-400">
                                {item.menuCategory} ·{' '}
                                <span className="font-medium text-[#15803D]">
                                  {Number(item.availableServings) > 0
                                    ? `${item.availableServings} available`
                                    : 'Sold out'}
                                </span>
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                aria-label={`Edit ${item.title}`}
                                onClick={() => {
                                  setEditingMenuItem(item);
                                  setMenuSheetOpen(true);
                                }}
                                className="inline-flex h-10 items-center gap-1 rounded-[10px] border border-[#E5E7EB] px-2.5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:text-slate-200"
                              >
                                <Pencil size={13} />
                                Edit
                              </button>
                              <button
                                type="button"
                                aria-label={`Remove ${item.title}`}
                                onClick={() => handleRemoveMenuItem(item.id)}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer dark:border-rose-900/50 dark:text-rose-400"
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

                {/* Right Column on Desktop (Stacks cleanly on Mobile) */}
                <div
                  className={cn(
                    'space-y-4',
                    variant === 'desktop' &&
                      'lg:col-span-5 lg:border-l lg:border-[#E5E7EB] lg:pl-6 dark:lg:border-slate-800',
                  )}
                >
                  {/* Section 4: Pickup & Delivery */}
                  <section
                    className={cn(
                      'space-y-3 pt-4',
                      variant === 'desktop'
                        ? 'border-t border-[#E5E7EB] lg:border-t-0 lg:pt-0 dark:border-slate-800'
                        : 'border-t border-[#E5E7EB] dark:border-slate-800',
                    )}
                  >
                    <h2 className="flex items-center gap-1 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      <span>{isHi ? 'पिकअप और डिलीवरी' : 'Pickup & Delivery'}</span>
                      <FieldInfoPopover
                        label="Pickup & Delivery"
                        content="Enable self-pickup at your kitchen, local delivery within range, or both."
                      />
                    </h2>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        role="checkbox"
                        aria-label="Enable Pickup"
                        aria-checked={allowPickup}
                        onClick={() => {
                          setAllowPickup((v) => !v);
                          if (fieldErrors.fulfillment) {
                            setFieldErrors((prev) => ({ ...prev, fulfillment: '' }));
                          }
                        }}
                        className={cn(
                          'inline-flex min-h-[44px] flex-1 items-center justify-between gap-2 rounded-[10px] border px-3 text-[14px] font-semibold transition-colors cursor-pointer',
                          allowPickup
                            ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/35 dark:text-blue-200'
                            : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <ShoppingBag
                            size={18}
                            strokeWidth={1.9}
                            className={allowPickup ? 'text-[#1E3A8A] dark:text-blue-300' : 'text-[#64748B]'}
                          />
                          <span>Pickup</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                            allowPickup
                              ? 'border-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] bg-[#1E3A8A] text-white'
                              : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                          )}
                        >
                          {allowPickup && <Check size={11} strokeWidth={3} />}
                        </span>
                      </button>

                      <button
                        type="button"
                        role="checkbox"
                        aria-label="Enable Delivery"
                        aria-checked={allowDelivery}
                        onClick={() => {
                          setAllowDelivery((v) => !v);
                          if (fieldErrors.fulfillment) {
                            setFieldErrors((prev) => ({ ...prev, fulfillment: '' }));
                          }
                        }}
                        className={cn(
                          'inline-flex min-h-[44px] flex-1 items-center justify-between gap-2 rounded-[10px] border px-3 text-[14px] font-semibold transition-colors cursor-pointer',
                          allowDelivery
                            ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/35 dark:text-blue-200'
                            : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Bike
                            size={18}
                            strokeWidth={1.9}
                            className={allowDelivery ? 'text-[#1E3A8A] dark:text-blue-300' : 'text-[#64748B]'}
                          />
                          <span>Delivery</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                            allowDelivery
                              ? 'border-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] bg-[#1E3A8A] text-white'
                              : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                          )}
                        >
                          {allowDelivery && <Check size={11} strokeWidth={3} />}
                        </span>
                      </button>
                    </div>

                    {fieldErrors.fulfillment && (
                      <p role="alert" className="text-[13px] font-medium text-rose-600 dark:text-rose-400">
                        {fieldErrors.fulfillment}
                      </p>
                    )}

                    {allowDelivery && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <span className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                            {isHi ? 'डिलीवरी दूरी (km)' : 'Delivery distance (km)'}
                          </span>
                          <FieldInfoPopover
                            label="Delivery distance"
                            content="Maximum distance from your kitchen where customers can order delivery."
                          />
                        </div>
                        <TextField
                          aria-label={isHi ? 'डिलीवरी दूरी (km)' : 'Delivery distance (km)'}
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={25}
                          value={deliveryRadiusKm}
                          onChange={(e) => setDeliveryRadiusKm(e.target.value)}
                          className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                        />
                      </div>
                    )}
                  </section>

                  {/* Section 5: Conditional Business-Type Fields */}
                  {(foodSource === 'restaurant_hotel' || foodSource === 'hotel_kitchen') && (
                    <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                      <div className="flex min-h-[44px] items-center justify-between gap-2">
                        <span className="text-[14.5px] font-semibold text-[#111827] dark:text-[var(--rahi-fg)]">
                          Dine-in Available
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-label="Dine-in Available"
                          aria-checked={dineInAvailable}
                          onClick={() => setDineInAvailable((v) => !v)}
                          className={cn(
                            'relative h-7 w-12 rounded-full transition-colors cursor-pointer',
                            dineInAvailable ? 'bg-[#1E3A8A]' : 'bg-[#CBD5E1]',
                          )}
                        >
                          <span
                            className={cn(
                              'block h-5.5 w-5.5 translate-y-[3px] rounded-full bg-white transition-transform',
                              dineInAvailable ? 'translate-x-6' : 'translate-x-1',
                            )}
                          />
                        </button>
                      </div>
                      {dineInAvailable && (
                        <StepperField
                          label="Seating capacity"
                          value={seatingCapacity}
                          onChange={setSeatingCapacity}
                          min={2}
                          max={300}
                          step={2}
                          unitLabel="seats"
                        />
                      )}
                    </section>
                  )}

                  {foodSource === 'tiffin_service' && (
                    <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                      <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                        {isHi ? 'टिफिन प्लान' : 'Meal plans'}
                      </h2>

                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'per_meal' as const, label: 'Per Meal' },
                          { id: 'weekly' as const, label: 'Weekly' },
                          { id: 'monthly' as const, label: 'Monthly' },
                        ].map((tp) => {
                          const checked = tiffinPlansEnabled.includes(tp.id);
                          return (
                            <button
                              key={tp.id}
                              type="button"
                              role="checkbox"
                              aria-label={tp.label}
                              aria-checked={checked}
                              onClick={() => toggleTiffinPlan(tp.id)}
                              className={cn(
                                'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border px-2 text-[13.5px] font-semibold cursor-pointer',
                                checked
                                  ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                                  : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border',
                                  checked
                                    ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                                    : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                                )}
                              >
                                {checked && <Check size={10} strokeWidth={3} />}
                              </span>
                              <span>{tp.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {tiffinPlansEnabled.includes('per_meal') && (
                        <TextField
                          label="Per meal price (₹)"
                          type="number"
                          inputMode="numeric"
                          min={20}
                          value={tiffinPerMealPrice}
                          onChange={(e) => setTiffinPerMealPrice(e.target.value)}
                          placeholder="90"
                          className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                        />
                      )}

                      {tiffinPlansEnabled.includes('weekly') && (
                        <TextField
                          label="Weekly plan price (₹)"
                          type="number"
                          inputMode="numeric"
                          min={100}
                          value={tiffinWeeklyPrice}
                          onChange={(e) => setTiffinWeeklyPrice(e.target.value)}
                          placeholder="1150"
                          className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                        />
                      )}

                      {tiffinPlansEnabled.includes('monthly') && (
                        <TextField
                          label="Monthly plan price (₹)"
                          type="number"
                          inputMode="numeric"
                          min={500}
                          value={tiffinMonthlyPrice}
                          onChange={(e) => setTiffinMonthlyPrice(e.target.value)}
                          placeholder="4200"
                          className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                        />
                      )}
                    </section>
                  )}

                  {foodSource === 'cloud_kitchen' && (
                    <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                      <h2 className="flex items-center gap-2 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                        <Clock size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
                        <span>{isHi ? 'तैयारी और पैकेजिंग' : 'Preparation & Packaging'}</span>
                      </h2>

                      <StepperField
                        label={isHi ? 'तैयारी समय (मिनट)' : 'Preparation time'}
                        value={avgPrepTimeMinutes}
                        onChange={setAvgPrepTimeMinutes}
                        min={5}
                        max={180}
                        step={5}
                        unitLabel="mins"
                      />

                      <TextField
                        label={isHi ? 'पैकेजिंग शुल्क (₹)' : 'Packaging charges (₹)'}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={packagingChargeRupees}
                        onChange={(e) => setPackagingChargeRupees(e.target.value)}
                        className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                      />

                      <TextField
                        label="Packaging & dispatch note"
                        value={packagingDispatchNote}
                        onChange={(e) => setPackagingDispatchNote(e.target.value)}
                        placeholder="e.g., Tamper-proof spill-free containers ready in 15 mins"
                        className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                      />
                    </section>
                  )}

                  {/* Section 6: Applicable Registration Details */}
                  <section className="space-y-2.5 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                    <h2 className="flex items-center gap-1 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      <span>{isHi ? 'पंजीकरण विवरण' : 'Applicable registration details'}</span>
                      <FieldInfoPopover
                        label="Business verification"
                        content="Add your optional FSSAI registration. Identity verification must pass before listings publish live."
                      />
                    </h2>

                    <TextField
                      label="FSSAI / Business registration number (optional)"
                      value={fssaiNumber}
                      onChange={(e) => setFssaiNumber(e.target.value)}
                      placeholder="14-digit FSSAI registration"
                      className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                    />

                    <div className="flex items-center gap-2 text-[12.5px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                      <Shield
                        size={14}
                        className={isVerifiedForFood ? 'text-[#15803D]' : 'text-[#B45309]'}
                      />
                      <span>
                        {isVerifiedForFood
                          ? 'Identity verification approved.'
                          : 'Identity verification pending — drafts can be saved.'}
                      </span>
                    </div>
                  </section>
                </div>
              </div>
            ) : (
              /* ==================== HOMEMADE FOOD FORM (FLAT WHITE) ==================== */
              <div
                className={cn(
                  'grid grid-cols-1 gap-5',
                  variant === 'desktop' && 'lg:grid-cols-12 lg:items-start',
                )}
              >
                <div className={cn('space-y-4', variant === 'desktop' && 'lg:col-span-7')}>
                  {/* Section 1: Food Details */}
                  <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                    <h2 className="text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      {isHi ? 'भोजन विवरण' : 'Food Details'}
                    </h2>

                    <TextField
                      label={isHi ? 'आप क्या बेच रहे हैं? (डिश का नाम)' : 'What are you selling?'}
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (fieldErrors.title) {
                          setFieldErrors((prev) => ({ ...prev, title: '' }));
                        }
                      }}
                      error={fieldErrors.title || undefined}
                      placeholder="e.g., Poha, Veg Thali, Rajma Chawal"
                      className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                    />

                    <div className="space-y-1.5">
                      <p className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                        {isHi ? 'वेज या नॉन-वेज' : 'Veg or Non-veg'}
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setIsVeg(true)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border text-[14.5px] font-semibold transition-colors cursor-pointer',
                            isVeg
                              ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                              : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-[var(--rahi-surface)]',
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] border border-[#15803D] bg-white"
                          >
                            <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                          </span>
                          Veg
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsVeg(false)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border text-[14.5px] font-semibold transition-colors cursor-pointer',
                            !isVeg
                              ? 'border-[#92400E] bg-[#FEF3C7]/60 text-[#78350F]'
                              : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-[var(--rahi-surface)]',
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] border border-[#92400E] bg-white"
                          >
                            <span className="h-2 w-2 rounded-full bg-[#92400E]" />
                          </span>
                          Non-veg
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                          {isHi ? 'विवरण (वैकल्पिक)' : 'Description (optional)'}
                        </span>
                        <button
                          type="button"
                          onClick={handleSuggestDescription}
                          className="inline-flex min-h-[34px] items-center gap-1 text-[13px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
                        >
                          <Sparkles size={15} strokeWidth={1.9} />
                          Suggest text
                        </button>
                      </div>
                      <TextAreaField
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Freshly cooked at home with mild spices."
                        className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                      />
                    </div>
                  </section>

                  {/* Section 2: Pickup & Delivery (Inline Checkboxes + Single Commission Label) */}
                  <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="flex items-center gap-1 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                        <span>{isHi ? 'पिकअप और डिलीवरी' : 'Pickup & Delivery'}</span>
                        <FieldInfoPopover
                          label="Pickup & Delivery"
                          content="Choose how customers collect or receive their meals, and set separate pricing per option."
                        />
                      </h2>
                      {(allowPickup || allowDelivery) && (
                        <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#475569] tabular-nums dark:text-slate-400">
                          Raahi commission: {foodCommissionPct}%
                          <FieldInfoPopover
                            label="Raahi commission"
                            align="right"
                            content={`Raahi deducts ${foodCommissionPct}% from your selling price per order. You keep ${100 - foodCommissionPct}%.`}
                          />
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        role="checkbox"
                        aria-label="Pickup"
                        aria-checked={allowPickup}
                        onClick={() => {
                          setAllowPickup((v) => !v);
                          if (fieldErrors.fulfillment) {
                            setFieldErrors((prev) => ({ ...prev, fulfillment: '' }));
                          }
                        }}
                        className={cn(
                          'inline-flex min-h-[44px] flex-1 items-center justify-between gap-2 rounded-[10px] border px-3 text-[14px] font-semibold transition-colors cursor-pointer',
                          allowPickup
                            ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/35 dark:text-blue-200'
                            : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <ShoppingBag
                            size={18}
                            strokeWidth={1.9}
                            className={allowPickup ? 'text-[#1E3A8A] dark:text-blue-300' : 'text-[#64748B]'}
                          />
                          <span>Pickup</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                            allowPickup
                              ? 'border-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] bg-[#1E3A8A] text-white'
                              : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                          )}
                        >
                          {allowPickup && <Check size={11} strokeWidth={3} />}
                        </span>
                      </button>

                      <button
                        type="button"
                        role="checkbox"
                        aria-label="Delivery"
                        aria-checked={allowDelivery}
                        onClick={() => {
                          setAllowDelivery((v) => !v);
                          if (fieldErrors.fulfillment) {
                            setFieldErrors((prev) => ({ ...prev, fulfillment: '' }));
                          }
                        }}
                        className={cn(
                          'inline-flex min-h-[44px] flex-1 items-center justify-between gap-2 rounded-[10px] border px-3 text-[14px] font-semibold transition-colors cursor-pointer',
                          allowDelivery
                            ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/35 dark:text-blue-200'
                            : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Bike
                            size={18}
                            strokeWidth={1.9}
                            className={allowDelivery ? 'text-[#1E3A8A] dark:text-blue-300' : 'text-[#64748B]'}
                          />
                          <span>Delivery</span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                            allowDelivery
                              ? 'border-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] bg-[#1E3A8A] text-white'
                              : 'border-[#CBD5E1] bg-white dark:border-slate-600 dark:bg-slate-800',
                          )}
                        >
                          {allowDelivery && <Check size={11} strokeWidth={3} />}
                        </span>
                      </button>
                    </div>

                    {fieldErrors.fulfillment && (
                      <p role="alert" className="text-[13px] font-medium text-rose-600 dark:text-rose-400">
                        {fieldErrors.fulfillment}
                      </p>
                    )}

                    {allowPickup && (
                      <div className="space-y-1">
                        <TextField
                          label="Pickup price per plate (₹)"
                          type="number"
                          inputMode="numeric"
                          min={10}
                          value={priceRupees}
                          onChange={(e) => {
                            setPriceRupees(e.target.value);
                            if (fieldErrors.priceRupees) {
                              setFieldErrors((prev) => ({ ...prev, priceRupees: '' }));
                            }
                          }}
                          error={fieldErrors.priceRupees || undefined}
                          placeholder="e.g., 70"
                          className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                        />
                        <CommissionPricingPreviewCard
                          category="food"
                          basePriceRupees={priceRupees}
                          unitLabel="plate"
                          showCommissionPct={false}
                        />
                      </div>
                    )}

                    {allowDelivery && (
                      <div className="space-y-3 pt-1">
                        <div className="space-y-1">
                          <TextField
                            label="Delivery price per plate (₹)"
                            type="number"
                            inputMode="numeric"
                            min={10}
                            value={deliveryPriceRupees}
                            onChange={(e) => {
                              setDeliveryPriceRupees(e.target.value);
                              if (fieldErrors.deliveryPriceRupees) {
                                setFieldErrors((prev) => ({ ...prev, deliveryPriceRupees: '' }));
                              }
                            }}
                            error={fieldErrors.deliveryPriceRupees || undefined}
                            placeholder="e.g., 90"
                            className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                          />
                          <CommissionPricingPreviewCard
                            category="food"
                            basePriceRupees={deliveryPriceRupees}
                            unitLabel="plate"
                            showCommissionPct={false}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1">
                            <span className="text-[13px] font-medium text-[#475569] dark:text-slate-300">
                              Delivery distance &amp; timings
                            </span>
                            <FieldInfoPopover
                              label="Delivery distance"
                              content="Maximum delivery range in kilometers and the hours you deliver orders."
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2.5">
                            <TextField
                              label="Distance (km)"
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={25}
                              value={deliveryRadiusKm}
                              onChange={(e) => setDeliveryRadiusKm(e.target.value)}
                              placeholder="4"
                              className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                            />
                            <TextField
                              label="From"
                              value={deliveryFrom}
                              onChange={(e) => setDeliveryFrom(e.target.value)}
                              placeholder="11:30 AM"
                              className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                            />
                            <TextField
                              label="Until"
                              value={deliveryUntil}
                              onChange={(e) => setDeliveryUntil(e.target.value)}
                              placeholder="2:30 PM"
                              className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                </div>

                {/* Right / Secondary Column */}
                <div
                  className={cn(
                    'space-y-4',
                    variant === 'desktop' &&
                      'lg:col-span-5 lg:border-l lg:border-[#E5E7EB] lg:pl-6 dark:lg:border-slate-800',
                  )}
                >
                  {/* Section 3: Availability */}
                  <section
                    className={cn(
                      'space-y-3 pt-4',
                      variant === 'desktop'
                        ? 'border-t border-[#E5E7EB] lg:border-t-0 lg:pt-0 dark:border-slate-800'
                        : 'border-t border-[#E5E7EB] dark:border-slate-800',
                    )}
                  >
                    <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      <CalendarClock size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
                      <span>{isHi ? 'उपलब्धता' : 'Availability'}</span>
                      <FieldInfoPopover
                        label="Availability"
                        content="Set how many plates you cook and when customers can order or pick up."
                      />
                    </h2>

                    <StepperField
                      label={isHi ? 'कितनी प्लेट उपलब्ध हैं?' : 'Available plates'}
                      value={availableServings}
                      onChange={setAvailableServings}
                      min={1}
                      max={500}
                      step={1}
                      unitLabel="plates"
                    />

                    <AvailabilityScheduleSection
                      category="food"
                      accentHex={theme.primaryHex}
                      frequency={availabilityFreq}
                      onFrequencyChange={setAvailabilityFreq}
                      date={availableDate}
                      onDateChange={setAvailableDate}
                      daysOfWeek={selectedDays}
                      onDaysChange={setSelectedDays}
                      fromTime={availableFrom}
                      onFromTimeChange={setAvailableFrom}
                      untilTime={availableUntil}
                      onUntilTimeChange={setAvailableUntil}
                      fromTimeLabel="Available from"
                      untilTimeLabel="Available until"
                      capacityLabel="Available plates"
                      capacityValue={availableServings}
                      onCapacityChange={setAvailableServings}
                      simpleLabels
                      hideCapacity
                    />
                  </section>

                  {/* Section 4: Location */}
                  <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                    <h2 className="flex items-center gap-1.5 text-[16px] leading-[22px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                      <MapPin size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
                      <span>{isHi ? 'स्थान और पिकअप पता' : 'Location'}</span>
                    </h2>

                    <SelectField
                      label={isHi ? 'एरिया या लोकेलिटी' : 'Area or locality'}
                      value={locationId}
                      onValueChange={setLocationId}
                      options={PRESET_INDIAN_LOCATIONS.map((loc) => ({
                        value: loc.id,
                        label: `${loc.area}, ${loc.city}`,
                      }))}
                    />

                    <div className="space-y-1">
                      <div className="flex items-center gap-1">
                        <span className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                          {isHi ? 'सटीक पिकअप पता' : 'Exact pickup address'}
                        </span>
                        <FieldInfoPopover
                          label="Exact pickup address"
                          content="Shared privately with the customer only after payment confirmation."
                        />
                      </div>
                      <TextAreaField
                        aria-label={isHi ? 'सटीक पिकअप पता' : 'Exact pickup address'}
                        rows={2}
                        value={privateAddress}
                        onChange={(e) => setPrivateAddress(e.target.value)}
                        className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                      />
                    </div>
                  </section>

                  {/* Section 5: Allergens (Always accessible) & Expandable More Food Details */}
                  <section className="space-y-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                    <div className="space-y-2">
                      <div className="flex items-center gap-1">
                        <p className="text-[14px] font-semibold text-[#111827] dark:text-[var(--rahi-fg)]">
                          Allergens
                        </p>
                        <FieldInfoPopover
                          label="Allergens"
                          content="Let customers know about ingredients like nuts, dairy, or gluten before ordering."
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ALLERGEN_OPTIONS.map((item) => {
                          const active =
                            allergenStatus === 'declared' && selectedAllergens.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleAllergen(item)}
                              className={cn(
                                'inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 text-[13px] font-semibold cursor-pointer',
                                active
                                  ? '[background-image:var(--raahi-primary-gradient)] bg-[#1E3A8A] text-white'
                                  : 'border border-[#E5E7EB] bg-white text-[#374151] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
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
                            'min-h-[38px] rounded-full px-3 text-[13px] font-semibold cursor-pointer',
                            allergenStatus === 'none'
                              ? 'bg-[#15803D] text-white'
                              : 'border border-[#E5E7EB] bg-white text-[#374151] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                          )}
                        >
                          No allergens
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAllergenStatus('unknown');
                            setSelectedAllergens([]);
                          }}
                          className={cn(
                            'min-h-[38px] rounded-full px-3 text-[13px] font-semibold cursor-pointer',
                            allergenStatus === 'unknown'
                              ? 'border border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                              : 'border border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                          )}
                        >
                          Not declared yet
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-[#F1F5F9] pt-2 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setMoreOpen((v) => !v)}
                        className="flex min-h-[44px] w-full items-center justify-between text-left text-[15px] font-bold text-[#111827] cursor-pointer dark:text-[var(--rahi-fg)]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Info size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
                          <span>{isHi ? 'अधिक जानकारी (मील, मात्रा)' : 'More Food Details'}</span>
                        </span>
                        <ChevronDown
                          size={18}
                          className={cn('text-[#475569] transition-transform', moreOpen && 'rotate-180')}
                        />
                      </button>

                      {moreOpen && (
                        <div className="space-y-3 pt-2 pb-1">
                          <TextField
                            label="Serving / Portion size"
                            value={portionSize}
                            onChange={(e) => setPortionSize(e.target.value)}
                            placeholder="1 full plate"
                            className="bg-white text-[15.5px] dark:bg-[var(--rahi-surface)]"
                          />

                          <div className="space-y-1.5">
                            <p className="text-[13.5px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                              Meal category
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {MEAL_CHOICES.map((cat) => (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() => setMealType(cat.id)}
                                  className={cn(
                                    'min-h-[40px] rounded-full px-3.5 text-[13.5px] font-semibold transition-colors cursor-pointer',
                                    mealType === cat.id
                                      ? '[background-image:var(--raahi-primary-gradient)] bg-[#1E3A8A] text-white'
                                      : 'border border-[#E5E7EB] bg-white text-[#374151] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
                                  )}
                                >
                                  {cat.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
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
                <Camera size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
                <span className="text-[15.5px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                  {isBusinessMultiMode
                    ? isHi
                      ? 'रेस्टोरेंट या किचन की फोटो'
                      : 'Kitchen & counter photos'
                    : isHi
                      ? 'डिश की फोटो'
                      : 'Dish photos'}
                </span>
              </div>
              <p className="text-[13.5px] text-[#475569] dark:text-slate-300">
                {isBusinessMultiMode
                  ? isHi
                    ? 'हर डिश की फोटो उसके मेन्यू आइटम में सेव रहती है।'
                    : 'Individual dish photos stay attached to each menu item.'
                  : isHi
                    ? 'ताज़े बने भोजन की साफ फोटो जोड़ें।'
                    : 'Add clear photos of your dish and packing.'}
              </p>
              <CameraCapture
                variant="grid"
                photos={photos}
                onChange={setPhotos}
                maxPhotos={4}
                minPhotos={1}
                guidedSlots={
                  isBusinessMultiMode
                    ? ['Kitchen / Counter', 'Storefront', 'Dining / Packaging']
                    : ['Dish Photo', 'Close-up', 'Portion / Pack']
                }
                accentColor={theme.primaryHex}
              />
            </div>
          </div>
        )}

        {/* STEP 4 OF 4: CUSTOMER-FACING PREVIEW (REVIEW & PUBLISH) */}
        {stepIdx === 2 && (
          <div className="space-y-4 pb-8">
            {/* 1. Food or Business Details */}
            <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={
                      photos[0]?.dataUrl ||
                      menuItems[0]?.photoUrl ||
                      '/assets/food/cat-restaurant.webp'
                    }
                    alt={isBusinessMultiMode ? kitchenOrBusinessName || businessLabel : title || 'Food'}
                    className="h-14 w-14 shrink-0 rounded-[12px] object-cover"
                  />
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#1E3A8A] dark:text-blue-300">
                      <Store size={12} />
                      {businessLabel}
                    </span>
                    <h3 className="truncate text-[17px] font-bold text-[#111827] dark:text-white">
                      {isBusinessMultiMode
                        ? kitchenOrBusinessName.trim() || businessLabel
                        : title.trim() || 'Homemade Food'}
                    </h3>
                    <p className="text-[13px] text-[#475569] dark:text-slate-400">
                      {isBusinessMultiMode ? cuisinesInput : `${portionSize} · ${isVeg ? 'Veg' : 'Non-veg'}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStepIdx(0)}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-[10px] border border-[#E5E7EB] px-2.5 text-[12.5px] font-semibold text-[#1E3A8A] cursor-pointer dark:border-slate-700 dark:text-blue-300"
                >
                  <Pencil size={12} />
                  Edit
                </button>
              </div>
              <p className="flex items-center gap-1.5 text-[13px] text-[#475569] dark:text-slate-400">
                <MapPin size={13} />
                {selectedLocation.area}, {selectedLocation.city}
              </p>
            </section>

            {/* 2. Menu Items (when Food Business) */}
            {isBusinessMultiMode && (
              <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[15.5px] font-bold text-[#111827] dark:text-white">
                    Menu items ({menuItems.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setStepIdx(0)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[#E5E7EB] px-2.5 text-[12.5px] font-semibold text-[#1E3A8A] cursor-pointer dark:border-slate-700 dark:text-blue-300"
                  >
                    <Pencil size={12} />
                    Edit
                  </button>
                </div>
                <ul className="space-y-2">
                  {menuItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-[10px] border border-[#F1F5F9] px-3 py-2 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={item.photoUrl}
                          alt={item.title}
                          className="h-10 w-10 shrink-0 rounded-[8px] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-[#111827] dark:text-white">
                            {item.title}
                          </p>
                          <p className="text-[12px] text-[#475569]">
                            {item.menuCategory} · {item.availableServings} left
                          </p>
                        </div>
                      </div>
                      <div className="text-right text-[12.5px] font-bold text-[#1E3A8A] tabular-nums dark:text-blue-300">
                        {item.allowPickup && <p>Pickup ₹{item.pickupPriceRupees}</p>}
                        {item.allowDelivery && <p>Delivery ₹{item.deliveryPriceRupees}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 3. Price and Availability */}
            <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-2 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
              <div className="flex items-center justify-between">
                <h4 className="text-[15.5px] font-bold text-[#111827] dark:text-white">
                  Price &amp; Availability
                </h4>
                <button
                  type="button"
                  onClick={() => setStepIdx(0)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[#E5E7EB] px-2.5 text-[12.5px] font-semibold text-[#1E3A8A] cursor-pointer dark:border-slate-700 dark:text-blue-300"
                >
                  <Pencil size={12} />
                  Edit
                </button>
              </div>
              {isBusinessMultiMode ? (
                <p className="flex items-center gap-1.5 text-[13.5px] text-[#475569] dark:text-slate-300">
                  <Clock size={14} />
                  Open {availableFrom} – {availableUntil} · {selectedDays.join(', ')}
                </p>
              ) : (
                <div className="text-[13.5px] text-[#475569] space-y-1 dark:text-slate-300">
                  <p className="font-semibold text-[#111827] dark:text-white">
                    {allowPickup && `Pickup ₹${priceRupees || '0'}/plate`}
                    {allowPickup && allowDelivery && ' · '}
                    {allowDelivery && `Delivery ₹${deliveryPriceRupees || '0'}/plate`}
                  </p>
                  <p>
                    {availableServings} plates available · {availableFrom} – {availableUntil}
                  </p>
                </div>
              )}
            </section>

            {/* 4. Pickup & Delivery */}
            <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-2 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
              <div className="flex items-center justify-between">
                <h4 className="text-[15.5px] font-bold text-[#111827] dark:text-white">
                  Pickup &amp; Delivery
                </h4>
                <button
                  type="button"
                  onClick={() => setStepIdx(0)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[#E5E7EB] px-2.5 text-[12.5px] font-semibold text-[#1E3A8A] cursor-pointer dark:border-slate-700 dark:text-blue-300"
                >
                  <Pencil size={12} />
                  Edit
                </button>
              </div>
              <p className="text-[13.5px] text-[#475569] dark:text-slate-300">
                {[allowPickup && 'Pickup enabled', allowDelivery && `Delivery up to ${deliveryRadiusKm} km`]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </section>

            {/* 5. Photos */}
            <section className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-2.5 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
              <div className="flex items-center justify-between">
                <h4 className="text-[15.5px] font-bold text-[#111827] dark:text-white">
                  Photos ({photos.length || 1})
                </h4>
                <button
                  type="button"
                  onClick={() => setStepIdx(1)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[#E5E7EB] px-2.5 text-[12.5px] font-semibold text-[#1E3A8A] cursor-pointer dark:border-slate-700 dark:text-blue-300"
                >
                  <Pencil size={12} />
                  Edit
                </button>
              </div>
              <div className="flex gap-2 overflow-x-auto">
                {(photos.length > 0
                  ? photos.map((p) => p.dataUrl)
                  : [menuItems[0]?.photoUrl || '/assets/food/special-thali.webp']
                ).map((src, idx) => (
                  <img
                    key={`${src}-${idx}`}
                    src={src}
                    alt={`Preview ${idx + 1}`}
                    className="h-16 w-16 shrink-0 rounded-[10px] object-cover"
                  />
                ))}
              </div>
            </section>

            <div className="flex items-center gap-2.5 rounded-[12px] border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-3 text-[13px] text-[#475569] dark:border-slate-800 dark:bg-[var(--rahi-surface)] dark:text-[var(--rahi-fg-muted)]">
              <CheckCircle2 size={16} className="shrink-0 text-[#15803D]" />
              <span>
                {isVerifiedForFood
                  ? 'Free to publish · Commission applies only on confirmed customer bookings.'
                  : 'Verification pending — saving stores your menu cleanly as a draft until verified.'}
              </span>
            </div>
          </div>
        )}
    </>
  );

  return (
    <>
      {variant === 'desktop' ? (
        <div className="space-y-6 pb-20">
          {/* Desktop Business Portal Step Header + Progress Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-[12.5px] font-semibold uppercase tracking-wide text-[#1E3A8A] dark:text-blue-400">
                Step {stepNumber} of 4 · {businessLabel}
              </p>
              <h1 className="mt-0.5 text-[22px] font-bold text-[#111827] dark:text-white">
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
                style={{ backgroundImage: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)' }}
              >
                {primaryCtaLabel}
              </Button>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFF6FF]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${(stepNumber / 4) * 100}%`,
                  backgroundImage: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)',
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

      <FoodMenuItemSheet
        open={menuSheetOpen}
        onOpenChange={setMenuSheetOpen}
        initialItem={editingMenuItem}
        onSave={handleSaveMenuItem}
      />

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
