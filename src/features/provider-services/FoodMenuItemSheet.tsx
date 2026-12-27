import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bike, Camera, Check, ChevronDown, Clock, ImagePlus, Info, ShoppingBag } from 'lucide-react';
import type { FoodListing } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { BottomSheet } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { CommissionPricingPreviewCard } from './CommissionPricingPreviewCard';
import { FieldInfoPopover } from './FieldInfoPopover';
import { StepperField } from './StepperField';
import { cn } from '@/utils/cn';

const MENU_CATEGORY_OPTIONS = [
  'Starters',
  'Breakfast',
  'Main Course',
  'Thali',
  'Biryani & Rice',
  'Breads & Roti',
  'Snacks & Bowls',
  'Beverages',
  'Desserts',
];

const ALLERGEN_OPTIONS = ['Peanuts', 'Dairy', 'Gluten', 'Eggs', 'Soy'];

const DEMO_FOOD_PHOTOS: Array<{ label: string; url: string }> = [
  { label: 'Thali', url: '/assets/food/special-thali.webp' },
  { label: 'Dosa', url: '/assets/food/masala-dosa.webp' },
  { label: 'Snack', url: '/assets/food/samosa-chai.webp' },
  { label: 'Platter', url: '/assets/food/paneer-naan.webp' },
];

export interface WizardMenuItemDraft {
  id: string;
  title: string;
  menuCategory: string;
  description: string;
  photoUrl: string;
  isVeg: boolean;
  portionSize: string;
  availableServings: string;
  allowPickup: boolean;
  pickupPriceRupees: string;
  allowDelivery: boolean;
  deliveryPriceRupees: string;
  isAvailableToday: boolean;
  prepTimeMinutes: string;
  spiceLevel: 'mild' | 'medium' | 'spicy' | 'none';
  isJainAvailable: boolean;
  isBestseller: boolean;
  addOnsNote: string;
  allergens: string[];
  allergenStatus: 'declared' | 'none' | 'unknown';
}

export function createEmptyMenuItemDraft(defaults?: {
  allowPickup?: boolean;
  allowDelivery?: boolean;
  menuCategory?: string;
}): WizardMenuItemDraft {
  return {
    id: `menu-tmp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: '',
    menuCategory: defaults?.menuCategory || 'Main Course',
    description: '',
    photoUrl: '/assets/food/special-thali.webp',
    isVeg: true,
    portionSize: '1 full plate',
    availableServings: '15',
    allowPickup: defaults?.allowPickup ?? true,
    pickupPriceRupees: '',
    allowDelivery: defaults?.allowDelivery ?? true,
    deliveryPriceRupees: '',
    isAvailableToday: true,
    prepTimeMinutes: '15',
    spiceLevel: 'medium',
    isJainAvailable: false,
    isBestseller: false,
    addOnsNote: '',
    allergens: [],
    allergenStatus: 'unknown',
  };
}

export function listingToMenuItemDraft(listing: FoodListing): WizardMenuItemDraft {
  return {
    id: listing.id,
    title: listing.title,
    menuCategory: listing.menuCategory || 'Main Course',
    description: listing.description,
    photoUrl: listing.images[0] || '/assets/food/special-thali.webp',
    isVeg: !listing.dietary.includes('non_veg'),
    portionSize: listing.portionSize,
    availableServings: String(listing.availableServings),
    allowPickup: listing.fulfillmentOptions.includes('pickup'),
    pickupPriceRupees: String(
      Math.round((listing.pickupPriceMinor ?? listing.priceMinor) / 100),
    ),
    allowDelivery: listing.fulfillmentOptions.includes('local_delivery'),
    deliveryPriceRupees: String(
      Math.round((listing.deliveryPriceMinor ?? listing.priceMinor) / 100),
    ),
    isAvailableToday: listing.isAvailableToday !== false && listing.status === 'active',
    prepTimeMinutes: String(listing.prepTimeMinutes || 15),
    spiceLevel: listing.spiceLevel ?? 'medium',
    isJainAvailable: Boolean(listing.isJainAvailable || listing.dietary.includes('jain')),
    isBestseller: Boolean(listing.isBestseller),
    addOnsNote: listing.addOnsNote || '',
    allergens: listing.allergens,
    allergenStatus:
      listing.allergenStatus ?? (listing.allergens.length > 0 ? 'declared' : 'unknown'),
  };
}

interface MenuItemFieldErrors {
  title?: string;
  fulfillment?: string;
  pickupPrice?: string;
  deliveryPrice?: string;
}

export function FoodMenuItemSheet({
  open,
  onOpenChange,
  initialItem,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialItem: WizardMenuItemDraft | null;
  onSave: (item: WizardMenuItemDraft) => void;
}) {
  const [draft, setDraft] = useState<WizardMenuItemDraft>(
    () => initialItem ?? createEmptyMenuItemDraft(),
  );
  const [moreOpen, setMoreOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<MenuItemFieldErrors>({});

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
  });
  const foodCommissionPct = settingsQuery.data?.commissionConfig.food.percentage ?? 10;

  useEffect(() => {
    if (open) {
      setDraft(initialItem ?? createEmptyMenuItemDraft());
      setMoreOpen(false);
      setFieldErrors({});
    }
  }, [open, initialItem]);

  const toggleAllergen = (item: string) => {
    setDraft((prev) => {
      const exists = prev.allergenStatus === 'declared' && prev.allergens.includes(item);
      const nextAllergens = exists
        ? prev.allergens.filter((x) => x !== item)
        : [...(prev.allergenStatus === 'declared' ? prev.allergens : []), item];
      return {
        ...prev,
        allergenStatus: nextAllergens.length > 0 ? 'declared' : 'unknown',
        allergens: nextAllergens,
      };
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, photoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    const cleanTitle = draft.title.trim() || 'Homestyle Meal';
    const allowP = draft.allowPickup || (!draft.allowPickup && !draft.allowDelivery);
    onSave({
      ...draft,
      title: cleanTitle,
      allowPickup: allowP,
      pickupPriceRupees: allowP ? String(Math.max(10, Number(draft.pickupPriceRupees) || 80)) : '',
      deliveryPriceRupees: draft.allowDelivery
        ? String(Math.max(10, Number(draft.deliveryPriceRupees) || 100))
        : '',
      description:
        draft.description.trim() ||
        `Freshly prepared ${cleanTitle.toLowerCase()}, served hot.`,
      portionSize: draft.portionSize.trim() || '1 full plate',
      availableServings: String(Math.max(0, Number(draft.availableServings) || 1)),
    });
    onOpenChange(false);
  };

  const isEditing = Boolean(initialItem?.title);

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      fullHeightOnMobile
      title={isEditing ? `Edit ${initialItem?.title}` : 'Add Food Item'}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4 pb-2">
        <TextField
          label="Food name"
          value={draft.title}
          error={fieldErrors.title}
          onChange={(e) => {
            setDraft((p) => ({ ...p, title: e.target.value }));
            if (fieldErrors.title) setFieldErrors((fe) => ({ ...fe, title: undefined }));
          }}
          placeholder="e.g., Paneer Butter Masala"
          className="bg-white text-[16px]"
        />

        {/* Compact Food Photo Strip */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
              <Camera size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
              Food photo
            </span>
            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-[13px] font-semibold text-[#1E3A8A] hover:underline dark:text-blue-400">
              <ImagePlus size={14} />
              Upload
              <input type="file" accept="image/*" onChange={handleFileUpload} className="sr-only" />
            </label>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {DEMO_FOOD_PHOTOS.map((preset) => {
              const selected = draft.photoUrl === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, photoUrl: preset.url }))}
                  className={cn(
                    'overflow-hidden rounded-[12px] border p-0.5 text-center transition-colors cursor-pointer',
                    selected
                      ? 'border-[#1E3A8A] bg-[#EFF6FF] ring-1 ring-[#1E3A8A]'
                      : 'border-[#E5E7EB] bg-white dark:border-slate-700',
                  )}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="h-11 w-full rounded-[9px] object-cover"
                  />
                  <span className="block truncate py-0.5 text-[11px] font-medium text-[#374151] dark:text-slate-300">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <SelectField
          label="Menu category"
          value={draft.menuCategory}
          onValueChange={(val) => setDraft((p) => ({ ...p, menuCategory: val }))}
          options={MENU_CATEGORY_OPTIONS.map((c) => ({ value: c, label: c }))}
        />

        <div className="space-y-1.5">
          <p className="text-[14px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
            Veg or Non-veg
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, isVeg: true }))}
              className={cn(
                'flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] border text-[15px] font-semibold cursor-pointer',
                draft.isVeg
                  ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-[var(--rahi-surface-elevated)]',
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
              onClick={() => setDraft((p) => ({ ...p, isVeg: false }))}
              className={cn(
                'flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] border text-[15px] font-semibold cursor-pointer',
                !draft.isVeg
                  ? 'border-[#92400E] bg-[#FEF3C7]/60 text-[#78350F]'
                  : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-[var(--rahi-surface-elevated)]',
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

        <TextAreaField
          label="Description"
          rows={2}
          value={draft.description}
          onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
          placeholder="Ingredients and taste"
          className="bg-white text-[16px]"
        />

        <TextField
          label="Portion size"
          value={draft.portionSize}
          onChange={(e) => setDraft((p) => ({ ...p, portionSize: e.target.value }))}
          placeholder="1 full plate"
          className="bg-white text-[16px]"
        />

        <StepperField
          label="Available quantity"
          value={draft.availableServings}
          onChange={(val) => setDraft((p) => ({ ...p, availableServings: val }))}
          min={0}
          max={500}
          step={1}
          unitLabel="qty"
        />

        {/* Inline Fulfillment Checkboxes & Conditional Pricing */}
        <div className="space-y-3 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
          <div className="relative flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#111827] dark:text-[var(--rahi-fg)]">
              Fulfillment &amp; Pricing
              <FieldInfoPopover
                label="Fulfillment & Pricing"
                content="Choose whether customers pick up this dish or receive local delivery, and set separate prices."
              />
            </span>
            <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#64748B] tabular-nums">
              Raahi commission: {foodCommissionPct}%
              <FieldInfoPopover
                label="Raahi commission"
                align="right"
                content={`Raahi deducts ${foodCommissionPct}% on each completed order. You receive the rest cleanly in your wallet.`}
              />
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              role="checkbox"
              aria-checked={draft.allowPickup}
              onClick={() => {
                setDraft((p) => ({ ...p, allowPickup: !p.allowPickup }));
                if (fieldErrors.fulfillment) setFieldErrors((fe) => ({ ...fe, fulfillment: undefined }));
              }}
              className={cn(
                'flex min-h-[44px] items-center justify-between gap-2 rounded-[12px] border px-3 text-[13.5px] font-semibold cursor-pointer',
                draft.allowPickup
                  ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                  : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700',
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                <ShoppingBag
                  size={18}
                  strokeWidth={1.9}
                  className={draft.allowPickup ? 'text-[#1E3A8A]' : 'text-[#64748B]'}
                />
                Pickup available
              </span>
              <span
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                  draft.allowPickup
                    ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                    : 'border-[#94A3B8]',
                )}
              >
                {draft.allowPickup && <Check size={11} />}
              </span>
            </button>

            <button
              type="button"
              role="checkbox"
              aria-checked={draft.allowDelivery}
              onClick={() => {
                setDraft((p) => ({ ...p, allowDelivery: !p.allowDelivery }));
                if (fieldErrors.fulfillment) setFieldErrors((fe) => ({ ...fe, fulfillment: undefined }));
              }}
              className={cn(
                'flex min-h-[44px] items-center justify-between gap-2 rounded-[12px] border px-3 text-[13.5px] font-semibold cursor-pointer',
                draft.allowDelivery
                  ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                  : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700',
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                <Bike
                  size={18}
                  strokeWidth={1.9}
                  className={draft.allowDelivery ? 'text-[#1E3A8A]' : 'text-[#64748B]'}
                />
                Delivery available
              </span>
              <span
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
                  draft.allowDelivery
                    ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                    : 'border-[#94A3B8]',
                )}
              >
                {draft.allowDelivery && <Check size={11} />}
              </span>
            </button>
          </div>

          {fieldErrors.fulfillment && (
            <p role="alert" className="text-[13px] font-medium text-[#DC2626]">
              {fieldErrors.fulfillment}
            </p>
          )}

          {draft.allowPickup && (
            <div>
              <TextField
                label="Pickup price (₹)"
                type="number"
                inputMode="numeric"
                min={10}
                error={fieldErrors.pickupPrice}
                value={draft.pickupPriceRupees}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, pickupPriceRupees: e.target.value }));
                  if (fieldErrors.pickupPrice) setFieldErrors((fe) => ({ ...fe, pickupPrice: undefined }));
                }}
                placeholder="e.g., 70"
                className="bg-white text-[16px]"
              />
              <CommissionPricingPreviewCard
                category="food"
                basePriceRupees={draft.pickupPriceRupees}
                showCommissionPct={false}
              />
            </div>
          )}

          {draft.allowDelivery && (
            <div>
              <TextField
                label="Delivery price (₹)"
                type="number"
                inputMode="numeric"
                min={10}
                error={fieldErrors.deliveryPrice}
                value={draft.deliveryPriceRupees}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, deliveryPriceRupees: e.target.value }));
                  if (fieldErrors.deliveryPrice) setFieldErrors((fe) => ({ ...fe, deliveryPrice: undefined }));
                }}
                placeholder="e.g., 90"
                className="bg-white text-[16px]"
              />
              <CommissionPricingPreviewCard
                category="food"
                basePriceRupees={draft.deliveryPriceRupees}
                showCommissionPct={false}
              />
            </div>
          )}
        </div>

        {/* Allergens — Flat Clean Section */}
        <div className="space-y-2 border-t border-[#E5E7EB] pt-3.5 dark:border-slate-800">
          <div className="flex items-center gap-1">
            <p className="text-[14px] font-semibold text-[#111827] dark:text-[var(--rahi-fg)]">
              Allergens
            </p>
            <FieldInfoPopover
              label="Allergens"
              content="Declare common allergens like nuts, dairy, or gluten so customers with food allergies stay safe."
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {ALLERGEN_OPTIONS.map((item) => {
              const active = draft.allergenStatus === 'declared' && draft.allergens.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleAllergen(item)}
                  className={cn(
                    'inline-flex min-h-[40px] items-center gap-1 rounded-full px-3.5 text-[13.5px] font-semibold cursor-pointer',
                    active
                      ? 'bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] text-white'
                      : 'border border-[#E5E7EB] bg-white text-[#374151] dark:border-slate-700 dark:bg-[var(--rahi-surface)] dark:text-slate-300',
                  )}
                >
                  {active && <Check size={12} />}
                  {item}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, allergenStatus: 'none', allergens: [] }))}
              className={cn(
                'min-h-[40px] rounded-full px-3.5 text-[13.5px] font-semibold cursor-pointer',
                draft.allergenStatus === 'none'
                  ? 'bg-[#15803D] text-white'
                  : 'border border-[#E5E7EB] bg-white text-[#374151] dark:border-slate-700 dark:bg-[var(--rahi-surface)] dark:text-slate-300',
              )}
            >
              No allergens
            </button>
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, allergenStatus: 'unknown', allergens: [] }))}
              className={cn(
                'min-h-[40px] rounded-full px-3.5 text-[13.5px] font-semibold cursor-pointer',
                draft.allergenStatus === 'unknown'
                  ? 'border border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                  : 'border border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700 dark:bg-[var(--rahi-surface)] dark:text-slate-300',
              )}
            >
              Not declared
            </button>
          </div>
        </div>

        {/* Expandable More Details */}
        <div className="border-t border-[#E5E7EB] pt-1 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className="flex min-h-[44px] w-full items-center justify-between py-2 text-left text-[15px] font-semibold text-[#111827] dark:text-[var(--rahi-fg)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Info size={18} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
              More Details
            </span>
            <ChevronDown
              size={18}
              className={cn('text-[#475569] transition-transform', moreOpen && 'rotate-180')}
            />
          </button>

          {moreOpen && (
            <div className="space-y-3.5 pt-2 pb-1">
              <div className="flex items-center gap-1.5 text-[13.5px] font-medium text-[#111827] dark:text-[var(--rahi-fg)]">
                <Clock size={17} strokeWidth={1.9} className="text-[#1E3A8A] dark:text-blue-400" />
                <span>Preparation time</span>
              </div>
              <StepperField
                label="Prep time"
                value={draft.prepTimeMinutes}
                onChange={(val) => setDraft((p) => ({ ...p, prepTimeMinutes: val }))}
                min={5}
                max={120}
                step={5}
                unitLabel="mins"
              />

              <SelectField
                label="Spice level"
                value={draft.spiceLevel}
                onValueChange={(val) =>
                  setDraft((p) => ({
                    ...p,
                    spiceLevel: val as WizardMenuItemDraft['spiceLevel'],
                  }))
                }
                options={[
                  { value: 'mild', label: 'Mild' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'spicy', label: 'Spicy' },
                  { value: 'none', label: 'Sweet / None' },
                ]}
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, isBestseller: !p.isBestseller }))}
                  className={cn(
                    'min-h-[42px] rounded-full border px-3.5 text-[13.5px] font-semibold cursor-pointer',
                    draft.isBestseller
                      ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700',
                  )}
                >
                  {draft.isBestseller ? '✓ Bestseller' : '+ Bestseller'}
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, isJainAvailable: !p.isJainAvailable }))}
                  className={cn(
                    'min-h-[42px] rounded-full border px-3.5 text-[13.5px] font-semibold cursor-pointer',
                    draft.isJainAvailable
                      ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                      : 'border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-700',
                  )}
                >
                  {draft.isJainAvailable ? '✓ Jain option' : '+ Jain option'}
                </button>
              </div>

              <TextField
                label="Add-ons & variants"
                value={draft.addOnsNote}
                onChange={(e) => setDraft((p) => ({ ...p, addOnsNote: e.target.value }))}
                placeholder="e.g., Half plate, Extra butter"
                className="bg-white text-[16px]"
              />
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="sticky -bottom-2 -mx-5 border-t border-[#E5E7EB] bg-[var(--rahi-surface-elevated)] px-5 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] dark:border-slate-800">
          <Button
            type="submit"
            fullWidth
            size="lg"
            style={{ backgroundImage: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)' }}
            className="min-h-[48px] text-[16px]"
          >
            {isEditing ? 'Save Changes' : 'Add Item'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
