import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BedDouble,
  Calendar,
  Camera,
  Check,
  Coffee,
  Droplets,
  ImagePlus,
  Plus,
  ShowerHead,
  Snowflake,
  Tv,
  Users,
  Wifi,
  Wind,
  X,
} from 'lucide-react';
import type { StayListing } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { getEffectiveCommissionPercentage } from '@/utils/pricing';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/Overlay';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { CommissionPricingPreviewCard } from './CommissionPricingPreviewCard';
import { FieldInfoPopover } from './FieldInfoPopover';
import { StepperField } from './StepperField';
import { cn } from '@/utils/cn';

export interface StayRoomTypeDraft {
  localId: string;
  existingListingId?: string;
  roomTypeName: string;
  description: string;
  totalRooms: string;
  assignRoomNumbersNow: boolean;
  roomNumbersText: string;
  bedType: NonNullable<StayListing['bedType']>;
  bedsCount?: string;
  maxAdults: string;
  maxChildren: string;
  acAvailable: boolean;
  bathroomType: 'attached' | 'shared';
  roomSizeSqFt: string;
  roomAmenities: string[];
  images: string[];
  priceRupees: string;
  mealPlan: NonNullable<StayListing['mealPlan']>;
  breakfastPriceRupees?: string;
  extraGuestChargeRupees: string;
  blockedDates: string[];
}

const STAY_ROOM_SAMPLE_PHOTOS = [
  '/assets/stays/hotel-deluxe-king.webp',
  '/assets/stays/hotel-family-suite.webp',
  '/assets/stays/single-room.webp',
  '/assets/stays/furnished-room.webp',
  '/assets/stays/guest-house-room.webp',
  '/assets/stays/family-homestay.webp',
];

const ROOM_FACILITIES = [
  { id: 'AC', label: 'AC', icon: Snowflake },
  { id: 'Wi-Fi', label: 'Wi-Fi', icon: Wifi },
  { id: 'Smart TV', label: 'TV', icon: Tv },
  { id: 'Geyser', label: 'Geyser', icon: Droplets },
  { id: 'Balcony', label: 'Balcony', icon: Wind },
];

const BED_TYPES: Array<{ value: NonNullable<StayListing['bedType']>; label: string }> = [
  { value: 'single', label: 'Single bed' },
  { value: 'double', label: 'Double bed' },
  { value: 'queen', label: 'Queen bed' },
  { value: 'king', label: 'King bed' },
  { value: 'twin', label: 'Twin beds' },
  { value: 'bunk', label: 'Bunk bed' },
];

const ROOM_FORM_ID = 'stay-room-type-form';

export function StayRoomTypeSheet({
  open,
  onOpenChange,
  initialDraft,
  hideRoomCount = false,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialDraft?: StayRoomTypeDraft | null;
  hideRoomCount?: boolean;
  onSave: (draft: StayRoomTypeDraft) => void;
}) {
  const [roomTypeName, setRoomTypeName] = useState('');
  const [description, setDescription] = useState('');
  const [totalRooms, setTotalRooms] = useState('1');
  const [bedType, setBedType] = useState<NonNullable<StayListing['bedType']>>('queen');
  const [bedsCount, setBedsCount] = useState('1');
  const [maxGuests, setMaxGuests] = useState('2');
  const [bathroomType, setBathroomType] = useState<'attached' | 'shared'>('attached');
  const [roomAmenities, setRoomAmenities] = useState<string[]>(['AC', 'Wi-Fi']);
  const [images, setImages] = useState<string[]>([]);
  const [samplePickerOpen, setSamplePickerOpen] = useState(false);
  const [priceRupees, setPriceRupees] = useState('');
  const [mealPlan, setMealPlan] = useState<NonNullable<StayListing['mealPlan']>>('room_only');
  const [breakfastPriceRupees, setBreakfastPriceRupees] = useState('250');
  const [hasBlockedDates, setHasBlockedDates] = useState(false);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { isPhoneFrame } = useMobileFrame();

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
  });
  const stayCommissionPct = getEffectiveCommissionPercentage(
    'stay',
    settingsQuery.data?.commissionConfig,
  );

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setSamplePickerOpen(false);
    if (initialDraft) {
      setRoomTypeName(initialDraft.roomTypeName);
      setDescription(initialDraft.description);
      setTotalRooms(hideRoomCount ? '1' : initialDraft.totalRooms);
      setBedType(initialDraft.bedType);
      setBedsCount(initialDraft.bedsCount || '1');
      setMaxGuests(
        String(
          Math.max(
            1,
            (Number(initialDraft.maxAdults) || 2) + (Number(initialDraft.maxChildren) || 0),
          ),
        ),
      );
      setBathroomType(initialDraft.bathroomType);
      setRoomAmenities(initialDraft.roomAmenities);
      setImages(initialDraft.images);
      setPriceRupees(initialDraft.priceRupees);
      setMealPlan(initialDraft.mealPlan);
      setBreakfastPriceRupees(initialDraft.breakfastPriceRupees || '250');
      setBlockedDates(initialDraft.blockedDates);
      setHasBlockedDates(initialDraft.blockedDates.length > 0);
    } else {
      setRoomTypeName('');
      setDescription('');
      setTotalRooms(hideRoomCount ? '1' : '3');
      setBedType('queen');
      setBedsCount('1');
      setMaxGuests('2');
      setBathroomType('attached');
      setRoomAmenities(['AC', 'Wi-Fi']);
      setImages([]);
      setPriceRupees('');
      setMealPlan('room_only');
      setBreakfastPriceRupees('250');
      setBlockedDates([]);
      setHasBlockedDates(false);
    }
  }, [open, initialDraft, hideRoomCount]);

  const toggleAmenity = (am: string) => {
    setRoomAmenities((prev) =>
      prev.includes(am) ? prev.filter((item) => item !== am) : [...prev, am],
    );
  };

  const toggleSampleImage = (src: string) => {
    setImages((prev) =>
      prev.includes(src) ? prev.filter((p) => p !== src) : [...prev, src],
    );
  };

  const handleUploadPhoto = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files)
      .slice(0, 4)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setImages((prev) => [...prev, reader.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    const cleanName = roomTypeName.trim() || 'Deluxe Room';
    const priceNum = Math.max(100, Number(priceRupees) || 1800);

    onSave({
      localId:
        initialDraft?.localId || `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      existingListingId: initialDraft?.existingListingId,
      roomTypeName: cleanName,
      description:
        description.trim() ||
        `${cleanName} with ${bedType} bed and comfortable stay essentials.`,
      totalRooms: hideRoomCount ? '1' : String(Math.max(1, Number(totalRooms) || 1)),
      assignRoomNumbersNow: initialDraft?.assignRoomNumbersNow ?? false,
      roomNumbersText: initialDraft?.roomNumbersText ?? '',
      bedType,
      bedsCount,
      maxAdults: String(Math.max(1, Number(maxGuests) || 2)),
      maxChildren: '0',
      acAvailable: roomAmenities.includes('AC'),
      bathroomType,
      roomSizeSqFt: initialDraft?.roomSizeSqFt ?? '260',
      roomAmenities,
      images: images.length > 0 ? images : ['/assets/stays/hotel-deluxe-king.webp'],
      priceRupees: String(Math.round(priceNum)),
      mealPlan,
      breakfastPriceRupees: mealPlan === 'half_board' ? breakfastPriceRupees : undefined,
      extraGuestChargeRupees: initialDraft?.extraGuestChargeRupees ?? '0',
      blockedDates: hasBlockedDates ? blockedDates : [],
    });
    onOpenChange(false);
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      fullHeightOnMobile
      desktopModalWidth
      title={initialDraft?.roomTypeName ? 'Edit Room Type' : 'Add Room Type'}
      footer={
        <Button
          type="submit"
          form={ROOM_FORM_ID}
          fullWidth
          size="lg"
          style={{
            backgroundColor: SERVICE_THEMES.stay.primaryHex,
            backgroundImage: SERVICE_THEMES.stay.gradientCss,
          }}
          className="min-h-[48px] text-[16px]"
        >
          Save Room Type
        </Button>
      }
    >
      <form
        id={ROOM_FORM_ID}
        noValidate
        onSubmit={handleSubmit}
        className="space-y-4 pb-2"
      >
        <div
          className={cn(
            'grid grid-cols-1 gap-4',
            !isPhoneFrame && 'sm:grid-cols-2 sm:gap-5',
          )}
        >
          {/* Left Group (Mobile stacks naturally): Room Name, Photos, Capacity & Beds */}
          <div className="space-y-4">
            <TextField
              id="room-type-name"
              label="Room name"
              placeholder="e.g., Deluxe King Room, Standard Twin"
              value={roomTypeName}
              error={fieldErrors.roomName}
              onChange={(e) => {
                setRoomTypeName(e.target.value);
                if (fieldErrors.roomName) setFieldErrors((p) => ({ ...p, roomName: '' }));
              }}
              className="bg-white text-[15.5px]"
            />

            {/* Compact Photo Grid (no horizontal scrollbar, uploaded/selected only by default) */}
            <div className="space-y-2 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-slate-100">
                  <Camera size={17} strokeWidth={1.9} className="text-[#BE185D]" />
                  Room photos{images.length > 0 ? ` (${images.length})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setSamplePickerOpen((v) => !v)}
                  className="text-[12.5px] font-semibold text-[#BE185D] hover:underline cursor-pointer"
                >
                  {samplePickerOpen ? 'Done samples' : 'Sample photos'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {images.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    className="relative aspect-[4/3] overflow-hidden rounded-[10px] border border-[#E5E7EB] bg-[#FAFAFB]"
                  >
                    <img
                      src={src}
                      alt={`Room ${idx + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove room photo ${idx + 1}`}
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}

                <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-[#FECDD3] bg-[#FFF1F2]/40 px-2 text-center text-[#BE185D] hover:bg-[#FFF1F2]">
                  <ImagePlus size={18} strokeWidth={1.9} />
                  <span className="text-[12px] font-semibold leading-tight">Add Photos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleUploadPhoto(e.target.files)}
                    className="sr-only"
                  />
                </label>
              </div>

              {samplePickerOpen && (
                <div className="space-y-1.5 border-t border-[#F1F5F9] pt-2.5 dark:border-slate-800">
                  <p className="text-[12px] font-medium text-[#64748B]">
                    Illustrative demo sample photos — tap to select:
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {STAY_ROOM_SAMPLE_PHOTOS.map((src) => {
                      const selected = images.includes(src);
                      return (
                        <button
                          key={src}
                          type="button"
                          onClick={() => toggleSampleImage(src)}
                          className={cn(
                            'relative aspect-[4/3] overflow-hidden rounded-[10px] border-2 cursor-pointer',
                            selected ? 'border-[#BE185D]' : 'border-transparent opacity-80',
                          )}
                        >
                          <img
                            src={src}
                            alt="Sample room"
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                          {selected && (
                            <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#BE185D] text-white">
                              <Check size={11} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Aligned Quantity Steppers (uniform fixed width, zero repeated unit suffixes) */}
            <div className="space-y-3 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
              {!hideRoomCount && (
                <StepperField
                  accent="stay"
                  label="Rooms of this type"
                  labelSuffix={
                    <FieldInfoPopover
                      accent="stay"
                      label="Rooms of this type"
                      content="If you have 5 similar Deluxe Rooms, enter 5."
                    />
                  }
                  value={totalRooms}
                  onChange={setTotalRooms}
                  min={1}
                  max={100}
                  step={1}
                />
              )}

              <StepperField
                accent="stay"
                label="Guests per room"
                labelSuffix={<Users size={15} strokeWidth={1.9} className="text-[#BE185D]" />}
                value={maxGuests}
                onChange={setMaxGuests}
                min={1}
                max={12}
                step={1}
              />

              <StepperField
                accent="stay"
                label="Beds per room"
                labelSuffix={<BedDouble size={15} strokeWidth={1.9} className="text-[#BE185D]" />}
                value={bedsCount}
                onChange={setBedsCount}
                min={1}
                max={8}
                step={1}
              />

              <SelectField
                label="Bed type"
                value={bedType}
                onValueChange={(val) => setBedType(val as NonNullable<StayListing['bedType']>)}
                options={BED_TYPES}
              />
            </div>
          </div>

          {/* Right Group (Mobile stacks naturally): Bathroom, Facilities, Pricing, Dates */}
          <div className="space-y-4">
            {/* Bathroom */}
            <div
              className={cn(
                'space-y-1.5 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800',
                !isPhoneFrame && 'sm:border-t-0 sm:pt-0',
              )}
            >
              <p className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-slate-100">
                <ShowerHead size={17} strokeWidth={1.9} className="text-[#BE185D]" />
                Bathroom
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { val: 'attached' as const, label: 'Private bathroom' },
                  { val: 'shared' as const, label: 'Shared bathroom' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setBathroomType(opt.val)}
                    className={cn(
                      'min-h-[44px] rounded-[10px] border text-[13.5px] font-semibold cursor-pointer transition-colors',
                      bathroomType === opt.val
                        ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D] dark:bg-rose-950/40 dark:text-rose-200'
                        : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Room facilities */}
            <div className="space-y-2 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-slate-100">
                <BedDouble size={17} strokeWidth={1.9} className="text-[#BE185D]" />
                Room facilities
              </span>
              <div className="grid grid-cols-2 gap-2">
                {ROOM_FACILITIES.map((item) => {
                  const Icon = item.icon;
                  const active = roomAmenities.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="checkbox"
                      aria-checked={active}
                      onClick={() => toggleAmenity(item.id)}
                      className={cn(
                        'flex min-h-[44px] items-center justify-between gap-1.5 rounded-[10px] border px-2.5 text-[13px] font-semibold cursor-pointer transition-colors',
                        active
                          ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D] dark:bg-rose-950/40 dark:text-rose-200'
                          : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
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
                            ? 'border-[#BE185D] bg-[#BE185D] text-white'
                            : 'border-[#CBD5E1] bg-white dark:border-slate-600',
                        )}
                      >
                        {active && <Check size={11} strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pricing + Single Commission */}
            <div className="space-y-2 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-[#111827] dark:text-slate-100">
                  Pricing
                </span>
                <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#64748B] tabular-nums">
                  Raahi commission: {stayCommissionPct}%
                  <FieldInfoPopover
                    accent="stay"
                    align="right"
                    label="Raahi commission"
                    content={`Raahi deducts ${stayCommissionPct}% on each confirmed stay booking. You keep ${100 - stayCommissionPct}%.`}
                  />
                </span>
              </div>

              <TextField
                id="room-price-night"
                label="Price per room / night (₹)"
                type="number"
                inputMode="numeric"
                min={100}
                value={priceRupees}
                error={fieldErrors.priceRupees}
                onChange={(e) => {
                  setPriceRupees(e.target.value);
                  if (fieldErrors.priceRupees) setFieldErrors((p) => ({ ...p, priceRupees: '' }));
                }}
                placeholder="e.g., 1800"
                className="bg-white text-[15.5px]"
              />

              <CommissionPricingPreviewCard
                category="stay"
                basePriceRupees={priceRupees}
                unitLabel="night"
                showCommissionPct={false}
              />
            </div>

            {/* Breakfast Option (Conditional Paid Price) */}
            <div className="space-y-2 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-slate-100">
                <Coffee size={17} strokeWidth={1.9} className="text-[#BE185D]" />
                Breakfast
              </span>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Breakfast">
                {[
                  { id: 'room_only' as const, label: 'Not included' },
                  { id: 'breakfast_included' as const, label: 'Included' },
                  { id: 'half_board' as const, label: 'Paid add-on' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={mealPlan === opt.id}
                    onClick={() => setMealPlan(opt.id)}
                    className={cn(
                      'min-h-[44px] rounded-[10px] border px-2 text-[13px] font-semibold cursor-pointer',
                      mealPlan === opt.id
                        ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D] dark:bg-rose-950/40 dark:text-rose-200'
                        : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {mealPlan === 'half_board' && (
                <TextField
                  label="Breakfast price per guest (₹)"
                  type="number"
                  inputMode="numeric"
                  min={20}
                  value={breakfastPriceRupees}
                  error={fieldErrors.breakfastPrice}
                  onChange={(e) => {
                    setBreakfastPriceRupees(e.target.value);
                    if (fieldErrors.breakfastPrice) {
                      setFieldErrors((p) => ({ ...p, breakfastPrice: '' }));
                    }
                  }}
                  placeholder="e.g., 250"
                  className="bg-white text-[15.5px]"
                />
              )}
            </div>

            {/* Available Dates */}
            <div className="space-y-2 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-slate-100">
                <Calendar size={17} strokeWidth={1.9} className="text-[#BE185D]" />
                Available dates
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setHasBlockedDates(false)}
                  className={cn(
                    'min-h-[44px] rounded-[10px] border text-[13.5px] font-semibold cursor-pointer',
                    !hasBlockedDates
                      ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                      : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                  )}
                >
                  Every day
                </button>
                <button
                  type="button"
                  onClick={() => setHasBlockedDates(true)}
                  className={cn(
                    'min-h-[44px] rounded-[10px] border text-[13.5px] font-semibold cursor-pointer',
                    hasBlockedDates
                      ? 'border-[#BE185D] bg-[#FFF1F2] text-[#BE185D]'
                      : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900',
                  )}
                >
                  Block dates
                </button>
              </div>

              {hasBlockedDates && (
                <div className="space-y-2 pt-1">
                  <div className="flex gap-2">
                    <input
                      type="date"
                      aria-label="Block date"
                      value={newBlockedDate}
                      onChange={(e) => setNewBlockedDate(e.target.value)}
                      className="h-11 flex-1 rounded-[10px] border border-[#E5E7EB] bg-white px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newBlockedDate && !blockedDates.includes(newBlockedDate)) {
                          setBlockedDates((prev) => [...prev, newBlockedDate].sort());
                          setNewBlockedDate('');
                        }
                      }}
                      className="inline-flex h-11 items-center gap-1 rounded-[10px] border border-[#E5E7EB] px-3 text-[13.5px] font-semibold dark:border-slate-700 cursor-pointer"
                    >
                      <Plus size={14} /> Block
                    </button>
                  </div>
                  {blockedDates.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {blockedDates.map((d) => (
                        <span
                          key={d}
                          className="inline-flex items-center gap-1 rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[12px] font-medium text-[#BE185D]"
                        >
                          {d}
                          <button
                            type="button"
                            aria-label={`Unblock ${d}`}
                            onClick={() =>
                              setBlockedDates((prev) => prev.filter((item) => item !== d))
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

            <TextAreaField
              id="room-type-desc"
              label="Room notes (optional)"
              rows={2}
              placeholder="View, seating, quiet wing..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-white text-[15px]"
            />
          </div>
        </div>
      </form>
    </BottomSheet>
  );
}
