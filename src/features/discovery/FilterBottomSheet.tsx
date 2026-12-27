import { useEffect, useMemo, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import * as SliderPrimitive from '@radix-ui/react-slider';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import {
  AirVent,
  Bath,
  BedDouble,
  Briefcase,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Flame,
  MapPin,
  Minus,
  Plus,
  Refrigerator,
  Shirt,
  Sun,
  Utensils,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import type { DiscoveryListingResult } from '@/services/interfaces';
import type { ServiceCategory, StayListing, VehicleInfo } from '@/types/domain';
import { DatePicker } from '@/components/ui/DatePicker';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';
import {
  applyModuleFiltersAndSort,
  countActiveModuleFilters,
  createDefaultModuleFilters,
  MODULE_DEFAULT_MAX_PRICE,
  type FilterSortOption,
  type FoodCategoryTag,
  type FoodPreferenceFilter,
  type RideTimeWindow,
  type UnifiedModuleFilterState,
} from './filterTypes';

interface FilterBottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: ServiceCategory;
  appliedFilters: UnifiedModuleFilterState;
  allCategoryItems: DiscoveryListingResult[];
  searchQuery?: string;
  onApply: (next: UnifiedModuleFilterState) => void;
}

const SORT_OPTIONS: Array<{ value: FilterSortOption; label: string }> = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'distance', label: 'Nearest first' },
  { value: 'price_asc', label: 'Price: Low to high' },
  { value: 'top_rated', label: 'Top rated' },
];

const FOOD_CATEGORIES: Array<{ id: FoodCategoryTag; label: string }> = [
  { id: 'thali', label: 'Thali' },
  { id: 'snacks', label: 'Snacks' },
  { id: 'chinese', label: 'Chinese' },
  { id: 'south_indian', label: 'South Indian' },
  { id: 'homemade', label: 'Homemade' },
];

const VEHICLE_TYPES: Array<{ id: VehicleInfo['vehicleType']; label: string }> = [
  { id: 'sedan', label: 'Sedan' },
  { id: 'hatchback', label: 'Hatchback' },
  { id: 'suv', label: 'SUV' },
];

const STAY_PROPERTY_TYPES: Array<{ id: StayListing['propertyType']; label: string }> = [
  { id: 'private_room', label: 'Single Room' },
  { id: 'shared_room', label: 'Shared Room' },
  { id: 'studio', label: 'Studio' },
  { id: '1bhk', label: '1BHK' },
  { id: '2bhk', label: '2BHK' },
];

const STAY_FURNISHING: Array<{ id: 'any' | StayListing['furnishing']; label: string }> = [
  { id: 'any', label: 'Any' },
  { id: 'furnished', label: 'Furnished' },
  { id: 'semi_furnished', label: 'Semi-furnished' },
  { id: 'unfurnished', label: 'Unfurnished' },
];

const CORE_AMENITIES = [
  { id: 'Wi-Fi', label: 'Wi-Fi', icon: Wifi },
  { id: 'AC', label: 'AC', icon: AirVent },
  { id: 'Attached Bath', label: 'Attached Bath', icon: Bath },
  { id: 'Kitchen', label: 'Kitchen', icon: Utensils },
  { id: 'Parking', label: 'Parking', icon: Car },
  { id: 'RO Water', label: 'RO Water', icon: Droplets },
] as const;

const EXTRA_AMENITIES = [
  { id: 'Balcony', label: 'Balcony', icon: Sun },
  { id: 'Power Backup', label: 'Power Backup', icon: Zap },
  { id: 'Hot Water', label: 'Hot Water', icon: Flame },
  { id: 'Washing Machine', label: 'Washing machine', icon: Shirt },
  { id: 'Study', label: 'Study desk', icon: BedDouble },
  { id: 'Refrigerator', label: 'Refrigerator', icon: Refrigerator },
] as const;

function FoodDietaryMark({ type }: { type: 'veg' | 'non_veg' }) {
  const color = type === 'veg' ? '#15803D' : '#DC2626';
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border"
      style={{ borderColor: color }}
    >
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
      />
    </span>
  );
}

function ThemedSwitchRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  accentHex,
  accentGradient,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  accentHex: string;
  accentGradient?: string;
}) {
  return (
    <div className="flex min-h-[48px] items-center justify-between gap-4 py-1.5">
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="block text-[15px] leading-[21px] font-medium text-[var(--rahi-fg)] cursor-pointer"
        >
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-[14px] leading-[20px] text-[var(--rahi-fg-muted)]">
            {description}
          </p>
        )}
      </div>
      <SwitchPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        style={
          checked
            ? {
                backgroundColor: accentHex,
                backgroundImage: accentGradient || 'var(--raahi-primary-gradient)',
              }
            : undefined
        }
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors',
          !checked && 'bg-[#CBD5E1] dark:bg-[#475569]',
        )}
      >
        <SwitchPrimitive.Thumb
          className={cn(
            'block h-5 w-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-5' : 'translate-x-0.5',
          )}
        />
      </SwitchPrimitive.Root>
    </div>
  );
}

function ThemedSlider({
  label,
  valueLabel,
  value,
  min,
  max,
  step,
  onChange,
  accentHex,
  accentGradient,
  minLabel,
  maxLabel,
}: {
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
  accentHex: string;
  accentGradient?: string;
  minLabel: string;
  maxLabel: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)]">
          {label}
        </span>
        <span
          className="rounded-[8px] px-2.5 py-1 text-[14px] font-semibold tabular-nums"
          style={{ backgroundColor: `${accentHex}15`, color: accentHex }}
        >
          {valueLabel}
        </span>
      </div>
      <SliderPrimitive.Root
        value={[value]}
        onValueChange={(vals) => onChange(vals[0] ?? min)}
        min={min}
        max={max}
        step={step}
        aria-label={label}
        className="relative flex h-7 w-full touch-none select-none items-center"
      >
        <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-[#334155]">
          <SliderPrimitive.Range
            className="absolute h-full rounded-full"
            style={{
              backgroundColor: accentHex,
              backgroundImage: accentGradient || 'var(--raahi-primary-gradient)',
            }}
          />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          style={{ borderColor: accentHex }}
          className="block h-6 w-6 rounded-full border-2 bg-white shadow-md focus:outline-none cursor-grab active:cursor-grabbing"
        />
      </SliderPrimitive.Root>
      <div className="flex items-center justify-between text-[14px] font-medium text-[#475569] dark:text-[#94A3B8]">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}

export function FilterBottomSheet({
  open,
  onOpenChange,
  category,
  appliedFilters,
  allCategoryItems,
  searchQuery = '',
  onApply,
}: FilterBottomSheetProps) {
  const { isPhoneFrame, portalContainer } = useMobileFrame();
  const [draft, setDraft] = useState<UnifiedModuleFilterState>(appliedFilters);
  const [showAllAmenities, setShowAllAmenities] = useState(false);

  // Preserve previously applied filters every time sheet opens without mutating parent on cancel
  useEffect(() => {
    if (open) {
      setDraft(appliedFilters);
    }
  }, [open, appliedFilters]);

  const theme = SERVICE_THEMES[category];
  const accentHex = theme.primaryHex;
  const accentGradient = theme.gradientCss;
  const maxDefaultPrice = MODULE_DEFAULT_MAX_PRICE[category];

  const matchingCount = useMemo(
    () => applyModuleFiltersAndSort(allCategoryItems, category, draft, searchQuery).length,
    [allCategoryItems, category, draft, searchQuery],
  );

  const availableRideDates = useMemo(
    () =>
      Array.from(
        new Set(
          allCategoryItems
            .filter((item) => item.listing.category === 'ride')
            .map((item) =>
              item.listing.category === 'ride' ? item.listing.departureAt.slice(0, 10) : '',
            ),
        ),
      ).filter(Boolean),
    [allCategoryItems],
  );

  const activeDraftCount = useMemo(
    () => countActiveModuleFilters(category, draft),
    [category, draft],
  );

  const handleResetAll = () => {
    setDraft(createDefaultModuleFilters(category));
  };

  const handleShowResults = () => {
    onApply(draft);
    onOpenChange(false);
  };

  const toggleFoodCategory = (tag: FoodCategoryTag) => {
    setDraft((prev) => ({
      ...prev,
      foodCategories: prev.foodCategories.includes(tag)
        ? prev.foodCategories.filter((t) => t !== tag)
        : [...prev.foodCategories, tag],
    }));
  };

  const toggleVehicleType = (vType: VehicleInfo['vehicleType']) => {
    setDraft((prev) => ({
      ...prev,
      rideVehicleTypes: prev.rideVehicleTypes.includes(vType)
        ? prev.rideVehicleTypes.filter((v) => v !== vType)
        : [...prev.rideVehicleTypes, vType],
    }));
  };

  const togglePropertyType = (prop: StayListing['propertyType']) => {
    setDraft((prev) => ({
      ...prev,
      stayPropertyTypes: prev.stayPropertyTypes.includes(prop)
        ? prev.stayPropertyTypes.filter((p) => p !== prop)
        : [...prev.stayPropertyTypes, prop],
    }));
  };

  const toggleAmenity = (amenity: string) => {
    setDraft((prev) => ({
      ...prev,
      stayAmenities: prev.stayAmenities.includes(amenity)
        ? prev.stayAmenities.filter((a) => a !== amenity)
        : [...prev.stayAmenities, amenity],
    }));
  };

  const chipStyle = (selected: boolean): React.CSSProperties | undefined =>
    selected
      ? {
          backgroundColor: `${accentHex}16`,
          color: accentHex,
        }
      : undefined;

  return (
    <DialogPrimitive.Root open={open} modal={!isFigmaExportActive()} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal container={portalContainer ?? undefined}>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          onOpenAutoFocus={(e) => {
            if (isFigmaExportActive()) e.preventDefault();
          }}
          aria-label={`${category} filters`}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] max-w-2xl flex-col overflow-hidden rounded-t-[24px] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] shadow-[0_-8px_32px_rgba(15,23,42,0.14)] focus:outline-none"
        >
          <DialogPrimitive.Description className="sr-only">
            Customize {category} filters and view matching listing count before applying.
          </DialogPrimitive.Description>

          {/* Drag Handle + Header Matching Master Chats Header */}
          <div className="shrink-0 bg-[var(--rahi-surface-elevated)]">
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1 w-10 rounded-full bg-[#CBD5E1] dark:bg-[#475569]" aria-hidden="true" />
            </div>
            <div className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[var(--rahi-divider)] px-4 pb-2.5">
              <div className="flex items-center gap-2">
                <DialogPrimitive.Title className="text-[20px] leading-[26px] font-semibold tracking-[-0.01em] text-[var(--rahi-fg)]">
                  Filters
                </DialogPrimitive.Title>
                {activeDraftCount > 0 && (
                  <span
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[14px] font-semibold text-white"
                    style={{ backgroundColor: accentHex, backgroundImage: accentGradient }}
                  >
                    {activeDraftCount}
                  </span>
                )}
              </div>
              <DialogPrimitive.Close
                aria-label="Close filters"
                className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-full text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer"
              >
                <X size={20} strokeWidth={2} />
              </DialogPrimitive.Close>
            </div>
          </div>

          {/* Scrollable Filter Sections (16px padding, 24px spacing, clean touch scroll) */}
          <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-5 space-y-6">
            {/* 1. Common Sort By (Radio Buttons) */}
            <section className="space-y-3">
              <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                Sort by
              </h2>
              <RadioGroupPrimitive.Root
                value={draft.sortBy}
                onValueChange={(v) => setDraft((prev) => ({ ...prev, sortBy: v as FilterSortOption }))}
                aria-label="Sort by"
                className="space-y-1"
              >
                {SORT_OPTIONS.map((opt) => {
                  const selected = draft.sortBy === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className="flex min-h-[44px] items-center justify-between gap-3 rounded-[10px] px-2 py-2 hover:bg-[var(--rahi-surface)] cursor-pointer"
                    >
                      <span className="text-[15px] font-medium text-[var(--rahi-fg)]">
                        {opt.label}
                      </span>
                      <RadioGroupPrimitive.Item
                        value={opt.value}
                        style={{ borderColor: selected ? accentHex : undefined }}
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[#CBD5E1] dark:border-[#64748B]"
                      >
                        <RadioGroupPrimitive.Indicator
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: accentHex, backgroundImage: accentGradient }}
                        />
                      </RadioGroupPrimitive.Item>
                    </label>
                  );
                })}
              </RadioGroupPrimitive.Root>
            </section>

            {/* ==================== FOOD MODULE FILTERS ==================== */}
            {category === 'food' && (
              <>
                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Food Preference
                  </h2>
                  <RadioGroupPrimitive.Root
                    value={draft.foodPreference}
                    onValueChange={(v) =>
                      setDraft((prev) => ({ ...prev, foodPreference: v as FoodPreferenceFilter }))
                    }
                    aria-label="Food preference"
                    className="grid grid-cols-3 gap-2.5"
                  >
                    {(
                      [
                        { value: 'all', label: 'All' },
                        { value: 'veg', label: 'Veg' },
                        { value: 'non_veg', label: 'Non-Veg' },
                      ] as const
                    ).map((pref) => {
                      const selected = draft.foodPreference === pref.value;
                      return (
                        <RadioGroupPrimitive.Item
                          key={pref.value}
                          value={pref.value}
                          style={chipStyle(selected)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] px-3 text-[14px] font-medium transition-colors cursor-pointer',
                            !selected && 'bg-[#F5F6F8] text-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
                            selected && 'font-semibold',
                          )}
                        >
                          {pref.value !== 'all' && <FoodDietaryMark type={pref.value} />}
                          <span>{pref.label}</span>
                        </RadioGroupPrimitive.Item>
                      );
                    })}
                  </RadioGroupPrimitive.Root>
                </section>

                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Food Category
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {FOOD_CATEGORIES.map((cat) => {
                      const selected = draft.foodCategories.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleFoodCategory(cat.id)}
                          style={chipStyle(selected)}
                          className={cn(
                            'inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3.5 text-[14px] font-medium transition-colors cursor-pointer',
                            !selected && 'bg-[#F5F6F8] text-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
                            selected && 'font-semibold',
                          )}
                        >
                          {selected && <Check size={16} strokeWidth={2.25} />}
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="border-t border-[var(--rahi-divider)] pt-5">
                  <ThemedSlider
                    label="Distance"
                    valueLabel={`Within ${draft.maxDistanceKm} km`}
                    value={draft.maxDistanceKm}
                    min={1}
                    max={25}
                    step={1}
                    minLabel="1 km"
                    maxLabel="25 km"
                    onChange={(v) => setDraft((prev) => ({ ...prev, maxDistanceKm: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                </section>

                <section className="border-t border-[var(--rahi-divider)] pt-5">
                  <ThemedSlider
                    label="Maximum Price"
                    valueLabel={
                      draft.maxPriceRupees >= maxDefaultPrice
                        ? 'Any price'
                        : `Up to ₹${draft.maxPriceRupees}`
                    }
                    value={draft.maxPriceRupees}
                    min={50}
                    max={maxDefaultPrice}
                    step={10}
                    minLabel="₹50"
                    maxLabel={`₹${maxDefaultPrice}+`}
                    onChange={(v) => setDraft((prev) => ({ ...prev, maxPriceRupees: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                </section>

                <section className="space-y-1 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="pb-1 text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Other Filters
                  </h2>
                  <ThemedSwitchRow
                    id="filter-food-available"
                    label="Available now"
                    description="Only show kitchens with servings left today"
                    checked={draft.foodAvailableNow}
                    onCheckedChange={(v) => setDraft((prev) => ({ ...prev, foodAvailableNow: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                  <ThemedSwitchRow
                    id="filter-food-delivery"
                    label="Delivery available"
                    checked={draft.foodDeliveryOnly}
                    onCheckedChange={(v) => setDraft((prev) => ({ ...prev, foodDeliveryOnly: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                  <ThemedSwitchRow
                    id="filter-food-verified"
                    label="Verified providers only"
                    checked={draft.verifiedOnly}
                    onCheckedChange={(v) => setDraft((prev) => ({ ...prev, verifiedOnly: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                </section>
              </>
            )}

            {/* ==================== TRAVEL MODULE FILTERS ==================== */}
            {category === 'ride' && (
              <>
                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Pickup & Destination
                  </h2>

                  <div className="space-y-2.5">
                    <label className="block space-y-1.5">
                      <span className="text-[14px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                        Pickup location
                      </span>
                      <div className="relative">
                        <MapPin
                          size={18}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]"
                        />
                        <input
                          type="text"
                          value={draft.ridePickupArea}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, ridePickupArea: e.target.value }))
                          }
                          placeholder="e.g. Vijay Nagar, Palasia, Bhawarkua"
                          className="h-11 w-full rounded-[10px] bg-[#F5F6F8] pl-9 pr-3 text-[15px] text-[var(--rahi-fg)] placeholder:text-[#374151] focus:bg-[var(--rahi-surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[#7C3AED] dark:bg-[#1E293B]"
                        />
                      </div>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-[14px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                        Destination
                      </span>
                      <div className="relative">
                        <MapPin
                          size={18}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4C1D95] dark:text-[#A78BFA]"
                        />
                        <input
                          type="text"
                          value={draft.rideDestinationArea}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, rideDestinationArea: e.target.value }))
                          }
                          placeholder="e.g. Bhopal, Rajwada, Palasia"
                          className="h-11 w-full rounded-[10px] bg-[#F5F6F8] pl-9 pr-3 text-[15px] text-[var(--rahi-fg)] placeholder:text-[#374151] focus:bg-[var(--rahi-surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[#7C3AED] dark:bg-[#1E293B]"
                        />
                      </div>
                    </label>
                  </div>
                </section>

                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Departure Date & Time
                  </h2>

                  <DatePicker
                    value={draft.rideDate}
                    onChange={(nextDate) =>
                      setDraft((prev) => ({ ...prev, rideDate: nextDate }))
                    }
                    category="ride"
                    title="Select departure date"
                    ariaLabel="Departure date"
                    placeholder="Any departure date"
                    availableDates={availableRideDates}
                    allowClear
                  />

                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'any', label: 'Any time' },
                        { id: 'morning', label: 'Morning' },
                        { id: 'afternoon', label: 'Afternoon' },
                        { id: 'evening', label: 'Evening' },
                      ] as const
                    ).map((slot) => {
                      const selected = draft.rideTimeWindow === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, rideTimeWindow: slot.id as RideTimeWindow }))
                          }
                          style={chipStyle(selected)}
                          className={cn(
                            'inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3.5 text-[14px] font-medium transition-colors cursor-pointer',
                            !selected && 'bg-[#F5F6F8] text-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
                            selected && 'font-semibold',
                          )}
                        >
                          <Clock size={15} />
                          {slot.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Required Seats Stepper */}
                <section className="flex min-h-[52px] items-center justify-between gap-4 border-t border-[var(--rahi-divider)] pt-5">
                  <div>
                    <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                      Required seats
                    </h2>
                    <p className="text-[14px] text-[#475569] dark:text-[#94A3B8]">
                      Minimum available seats in vehicle
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      aria-label="Decrease required seats"
                      disabled={draft.rideMinSeats <= 1}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          rideMinSeats: Math.max(1, prev.rideMinSeats - 1),
                        }))
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#F5F6F8] text-[#111827] disabled:opacity-40 cursor-pointer dark:bg-[#1E293B] dark:text-white"
                    >
                      <Minus size={18} strokeWidth={2} />
                    </button>
                    <span
                      aria-live="polite"
                      className="w-7 text-center text-[16px] font-semibold tabular-nums text-[var(--rahi-fg)]"
                    >
                      {draft.rideMinSeats}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase required seats"
                      disabled={draft.rideMinSeats >= 4}
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          rideMinSeats: Math.min(4, prev.rideMinSeats + 1),
                        }))
                      }
                      style={{ backgroundColor: `${accentHex}16`, color: accentHex }}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus size={18} strokeWidth={2} />
                    </button>
                  </div>
                </section>

                <section className="border-t border-[var(--rahi-divider)] pt-5">
                  <ThemedSlider
                    label="Price per seat"
                    valueLabel={
                      draft.maxPriceRupees >= maxDefaultPrice
                        ? 'Any price'
                        : `Up to ₹${draft.maxPriceRupees}`
                    }
                    value={draft.maxPriceRupees}
                    min={60}
                    max={maxDefaultPrice}
                    step={20}
                    minLabel="₹60"
                    maxLabel={`₹${maxDefaultPrice}+`}
                    onChange={(v) => setDraft((prev) => ({ ...prev, maxPriceRupees: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                </section>

                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Vehicle Type
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {VEHICLE_TYPES.map((vt) => {
                      const selected = draft.rideVehicleTypes.includes(vt.id);
                      return (
                        <button
                          key={vt.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleVehicleType(vt.id)}
                          style={chipStyle(selected)}
                          className={cn(
                            'inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3.5 text-[14px] font-medium transition-colors cursor-pointer',
                            !selected && 'bg-[#F5F6F8] text-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
                            selected && 'font-semibold',
                          )}
                        >
                          <Car size={16} />
                          {vt.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-1 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="pb-1 text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Ride Comfort & Trust
                  </h2>
                  <ThemedSwitchRow
                    id="filter-ride-ac"
                    label="AC available"
                    checked={draft.rideAcOnly}
                    onCheckedChange={(v) => setDraft((prev) => ({ ...prev, rideAcOnly: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                  <ThemedSwitchRow
                    id="filter-ride-luggage"
                    label="Luggage space"
                    description="Includes rides allowing bags or suitcases"
                    checked={draft.rideLuggageOnly}
                    onCheckedChange={(v) => setDraft((prev) => ({ ...prev, rideLuggageOnly: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                  <ThemedSwitchRow
                    id="filter-ride-verified"
                    label="Verified drivers only"
                    checked={draft.verifiedOnly}
                    onCheckedChange={(v) => setDraft((prev) => ({ ...prev, verifiedOnly: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                </section>
              </>
            )}

            {/* ==================== STAY MODULE FILTERS ==================== */}
            {category === 'stay' && (
              <>
                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Location
                  </h2>
                  <div className="relative">
                    <MapPin
                      size={18}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]"
                    />
                    <input
                      type="text"
                      aria-label="Stay location"
                      value={draft.stayArea}
                      onChange={(e) => setDraft((prev) => ({ ...prev, stayArea: e.target.value }))}
                      placeholder="e.g. Vijay Nagar, Palasia, Bhawarkua"
                      className="h-11 w-full rounded-[10px] bg-[#F5F6F8] pl-9 pr-3 text-[15px] text-[var(--rahi-fg)] placeholder:text-[#374151] focus:bg-[var(--rahi-surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[#E11D48] dark:bg-[#1E293B]"
                    />
                  </div>
                </section>

                <section className="border-t border-[var(--rahi-divider)] pt-5">
                  <ThemedSlider
                    label="Rent Range"
                    valueLabel={
                      draft.maxPriceRupees >= maxDefaultPrice
                        ? 'Any rent'
                        : `Up to ₹${draft.maxPriceRupees.toLocaleString('en-IN')}`
                    }
                    value={draft.maxPriceRupees}
                    min={1500}
                    max={maxDefaultPrice}
                    step={500}
                    minLabel="₹1,500"
                    maxLabel={`₹${maxDefaultPrice.toLocaleString('en-IN')}+`}
                    onChange={(v) => setDraft((prev) => ({ ...prev, maxPriceRupees: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                </section>

                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Property Type
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {STAY_PROPERTY_TYPES.map((prop) => {
                      const selected = draft.stayPropertyTypes.includes(prop.id);
                      return (
                        <button
                          key={prop.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => togglePropertyType(prop.id)}
                          style={chipStyle(selected)}
                          className={cn(
                            'inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3.5 text-[14px] font-medium transition-colors cursor-pointer',
                            !selected && 'bg-[#F5F6F8] text-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
                            selected && 'font-semibold',
                          )}
                        >
                          {selected && <Check size={16} strokeWidth={2.25} />}
                          {prop.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Furnishing Status
                  </h2>
                  <RadioGroupPrimitive.Root
                    value={draft.stayFurnishing}
                    onValueChange={(v) =>
                      setDraft((prev) => ({
                        ...prev,
                        stayFurnishing: v as UnifiedModuleFilterState['stayFurnishing'],
                      }))
                    }
                    aria-label="Furnishing status"
                    className="grid grid-cols-2 gap-2"
                  >
                    {STAY_FURNISHING.map((f) => {
                      const selected = draft.stayFurnishing === f.id;
                      return (
                        <RadioGroupPrimitive.Item
                          key={f.id}
                          value={f.id}
                          style={chipStyle(selected)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-center rounded-[10px] px-3 text-[14px] font-medium transition-colors cursor-pointer',
                            !selected && 'bg-[#F5F6F8] text-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
                            selected && 'font-semibold',
                          )}
                        >
                          {f.label}
                        </RadioGroupPrimitive.Item>
                      );
                    })}
                  </RadioGroupPrimitive.Root>
                </section>

                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    Move-in Date
                  </h2>
                  <DatePicker
                    value={draft.stayMoveInDate}
                    onChange={(nextDate) =>
                      setDraft((prev) => ({ ...prev, stayMoveInDate: nextDate }))
                    }
                    category="stay"
                    title="Select move-in date"
                    ariaLabel="Move-in date"
                    placeholder="Any move-in date"
                    allowClear
                  />
                </section>

                {/* Two-Column Amenity Checkbox Grid with Collapsible Extra Amenities */}
                <section className="space-y-3 border-t border-[var(--rahi-divider)] pt-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                      Amenities
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowAllAmenities((v) => !v)}
                      className="inline-flex items-center gap-1 text-[14px] font-semibold cursor-pointer"
                      style={{ color: accentHex }}
                    >
                      {showAllAmenities ? 'Show less' : 'More amenities'}
                      {showAllAmenities ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(showAllAmenities
                      ? [...CORE_AMENITIES, ...EXTRA_AMENITIES]
                      : CORE_AMENITIES
                    ).map((am) => {
                      const Icon = am.icon;
                      const checked = draft.stayAmenities.includes(am.id);
                      return (
                        <button
                          key={am.id}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggleAmenity(am.id)}
                          style={chipStyle(checked)}
                          className={cn(
                            'flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] px-3 text-left text-[14px] font-medium transition-colors cursor-pointer',
                            !checked && 'bg-[#F5F6F8] text-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]',
                            checked && 'font-semibold',
                          )}
                        >
                          <span className="inline-flex min-w-0 items-center gap-2">
                            <Icon size={16} className="shrink-0" />
                            <span className="truncate">{am.label}</span>
                          </span>
                          <span
                            aria-hidden="true"
                            style={
                              checked
                                ? { backgroundColor: accentHex, borderColor: accentHex }
                                : undefined
                            }
                            className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-[#94A3B8] text-white"
                          >
                            {checked && <Check size={12} strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-1 border-t border-[var(--rahi-divider)] pt-5">
                  <h2 className="pb-1 text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
                    House Rules & Trust
                  </h2>
                  <ThemedSwitchRow
                    id="filter-stay-pets"
                    label="Pets allowed"
                    checked={draft.stayPetsAllowedOnly}
                    onCheckedChange={(v) =>
                      setDraft((prev) => ({ ...prev, stayPetsAllowedOnly: v }))
                    }
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                  <ThemedSwitchRow
                    id="filter-stay-verified"
                    label="Verified providers only"
                    checked={draft.verifiedOnly}
                    onCheckedChange={(v) => setDraft((prev) => ({ ...prev, verifiedOnly: v }))}
                    accentHex={accentHex} accentGradient={accentGradient}
                  />
                </section>
              </>
            )}

            {/* Common Distance Section for Stay & Travel as well when needed */}
            {(category === 'stay' || category === 'ride') && (
              <section className="border-t border-[var(--rahi-divider)] pt-5">
                <ThemedSlider
                  label="Search Radius"
                  valueLabel={`Within ${draft.maxDistanceKm} km`}
                  value={draft.maxDistanceKm}
                  min={1}
                  max={25}
                  step={1}
                  minLabel="1 km"
                  maxLabel="25 km"
                  onChange={(v) => setDraft((prev) => ({ ...prev, maxDistanceKm: v }))}
                  accentHex={accentHex} accentGradient={accentGradient}
                />
              </section>
            )}
          </div>

          {/* Sticky Bottom Reset All + Show Results (N) Action Bar */}
          <div
            className={cn(
              'shrink-0 border-t border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-4 pt-3',
              isPhoneFrame ? 'pb-[36px]' : 'pb-3 safe-bottom',
            )}
          >
            {matchingCount === 0 && (
              <p className="mb-2 text-center text-[14px] font-medium text-[#B45309]">
                No listings match these filters. Try adjusting or resetting filters.
              </p>
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex min-h-[52px] flex-1 items-center justify-center rounded-[12px] bg-[#F5F6F8] px-4 text-[15px] font-semibold text-[#111827] hover:bg-[#E5E7EB] transition-colors cursor-pointer dark:bg-[#1E293B] dark:text-[#F8FAFC]"
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={handleShowResults}
                style={{ backgroundColor: accentHex, backgroundImage: accentGradient }}
                className="inline-flex min-h-[52px] flex-[1.5] items-center justify-center gap-1.5 rounded-[12px] px-4 text-[15px] font-semibold text-white transition-opacity hover:opacity-95 cursor-pointer"
              >
                <Briefcase size={17} className="hidden" aria-hidden="true" />
                <span>
                  {matchingCount === 0
                    ? 'Show Results (0)'
                    : `Show Results (${matchingCount})`}
                </span>
              </button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
