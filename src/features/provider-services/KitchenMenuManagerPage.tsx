import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MapPin,
  Minus,
  Pencil,
  Plus,
  Store,
  UtensilsCrossed,
} from 'lucide-react';
import type { FoodEstablishment, FoodListing } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { formatCurrencyMinor } from '@/utils/format';
import { getFoodFulfillmentPriceMinor } from '@/utils/pricing';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { BottomSheet } from '@/components/ui/Overlay';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

const DEFAULT_MENU_CATEGORIES = ['Breakfast', 'Main Course', 'Thali', 'Snacks & Bowls', 'Beverages'];

export function KitchenMenuManagerPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const language = usePreferencesStore((s) => s.language);
  const addToast = useUIStore((s) => s.addToast);
  const { isPhoneFrame } = useMobileFrame();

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

  const listingsQuery = useQuery({
    queryKey: ['provider-listings', provider?.id],
    queryFn: () => (provider ? rahiService.listProviderListings(provider.id) : []),
    enabled: Boolean(provider),
  });

  const establishments = useMemo(() => estsQuery.data ?? [], [estsQuery.data]);
  const selectedEstId = searchParams.get('establishmentId') || establishments[0]?.id || '';
  const activeEst = establishments.find((e) => e.id === selectedEstId) ?? establishments[0] ?? null;

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  // Create / Edit establishment sheet state
  const [estSheetOpen, setEstSheetOpen] = useState(false);
  const [editingEstId, setEditingEstId] = useState<string | null>(null);
  const [estName, setEstName] = useState('');
  const [estSource, setEstSource] = useState<FoodEstablishment['foodSource']>('restaurant_hotel');
  const [estCuisines, setEstCuisines] = useState('North Indian, South Indian');
  const [estDesc, setEstDesc] = useState('');
  const [estLocationId, setEstLocationId] = useState(currentLocation.id);
  const [estPrivateAddress, setEstPrivateAddress] = useState('');
  const [estFrom, setEstFrom] = useState('8:00 AM');
  const [estUntil, setEstUntil] = useState('10:00 PM');
  const [estRadiusKm, setEstRadiusKm] = useState('5');
  const [estFssai, setEstFssai] = useState('');
  const [savingEst, setSavingEst] = useState(false);

  useEffect(() => {
    setSelectedCategory('All');
  }, [activeEst?.id]);

  const estMenuItems = useMemo(() => {
    const all = (listingsQuery.data ?? []).filter(
      (l): l is FoodListing => l.category === 'food' && l.establishmentId === activeEst?.id,
    );
    if (selectedCategory === 'All') return all;
    return all.filter((i) => (i.menuCategory || 'Other') === selectedCategory);
  }, [listingsQuery.data, activeEst?.id, selectedCategory]);

  const allCategories = useMemo(() => {
    const cats = new Set<string>(activeEst?.menuCategories ?? []);
    for (const l of listingsQuery.data ?? []) {
      if (l.category === 'food' && l.establishmentId === activeEst?.id && l.menuCategory) {
        cats.add(l.menuCategory);
      }
    }
    return ['All', ...Array.from(cats)];
  }, [activeEst?.id, activeEst?.menuCategories, listingsQuery.data]);

  const openCreateEst = () => {
    setEditingEstId(null);
    setEstName('');
    setEstSource('restaurant_hotel');
    setEstCuisines('North Indian, South Indian');
    setEstDesc('');
    setEstLocationId(currentLocation.id);
    setEstPrivateAddress(currentUser?.address || '');
    setEstFrom('8:00 AM');
    setEstUntil('10:00 PM');
    setEstRadiusKm('5');
    setEstFssai('');
    setEstSheetOpen(true);
  };

  const openEditEst = (est: FoodEstablishment) => {
    setEditingEstId(est.id);
    setEstName(est.name);
    setEstSource(est.foodSource);
    setEstCuisines(est.cuisines.join(', '));
    setEstDesc(est.description);
    setEstLocationId(est.publicLocation.id);
    setEstPrivateAddress(est.privateAddress || '');
    setEstFrom(est.operatingHours.from);
    setEstUntil(est.operatingHours.until);
    setEstRadiusKm(String(est.deliveryRadiusKm ?? 5));
    setEstFssai(est.fssaiNumber || '');
    setEstSheetOpen(true);
  };

  const handleSaveEst = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || estName.trim().length < 2) return;
    setSavingEst(true);
    try {
      const resolvedProvider =
        provider ?? (await rahiService.ensureProviderProfile(currentUser.id, 'food'));
      const loc =
        PRESET_INDIAN_LOCATIONS.find((l) => l.id === estLocationId) ?? PRESET_INDIAN_LOCATIONS[0]!;
      const existing = editingEstId
        ? establishments.find((item) => item.id === editingEstId)
        : undefined;
      const saved = await rahiService.createOrUpdateFoodEstablishment({
        id: editingEstId ?? undefined,
        providerId: resolvedProvider.id,
        name: estName.trim(),
        foodSource: estSource,
        description:
          estDesc.trim() || `${estName.trim()} kitchen offering freshly prepared meals.`,
        coverImage: existing?.coverImage || '/assets/food/cat-restaurant.webp',
        cuisines: estCuisines
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        menuCategories: existing?.menuCategories ?? DEFAULT_MENU_CATEGORIES,
        publicLocation: loc,
        privateAddress: estPrivateAddress.trim() || `${loc.area}, ${loc.city}`,
        fulfillmentOptions: existing?.fulfillmentOptions ?? ['pickup', 'local_delivery'],
        pickupInstructions: existing?.pickupInstructions || `Collect at ${estName.trim()} counter.`,
        deliveryRadiusKm: Math.max(1, Number(estRadiusKm) || 5),
        operatingHours: { from: estFrom.trim() || '8:00 AM', until: estUntil.trim() || '10:00 PM' },
        fssaiNumber: estFssai.trim() || undefined,
        isAcceptingOrders: existing?.isAcceptingOrders ?? true,
        status: existing?.status ?? 'active',
      });
      await queryClient.invalidateQueries({ queryKey: ['provider-food-establishments'] });
      await queryClient.invalidateQueries({ queryKey: ['food-establishments'] });
      setSearchParams({ establishmentId: saved.id });
      setEstSheetOpen(false);
      addToast({
        title: editingEstId ? 'Kitchen updated' : 'Kitchen created',
        variant: 'success',
      });
    } finally {
      setSavingEst(false);
    }
  };

  const handleAddCategory = async () => {
    const clean = newCatName.trim();
    if (!activeEst || clean.length < 2) return;
    if (!activeEst.menuCategories.includes(clean)) {
      await rahiService.createOrUpdateFoodEstablishment({
        ...activeEst,
        menuCategories: [...activeEst.menuCategories, clean],
      });
      await queryClient.invalidateQueries({
        queryKey: ['provider-food-establishments', provider?.id],
      });
    }
    setNewCatName('');
    setNewCatOpen(false);
    setSelectedCategory(clean);
    addToast({ title: `Added category "${clean}"`, variant: 'success' });
  };

  const handleToggleItemAvailability = async (item: FoodListing) => {
    const nextStatus = item.status === 'active' && item.availableServings > 0 ? 'paused' : 'active';
    const nextServings = nextStatus === 'active' && item.availableServings === 0 ? 5 : item.availableServings;
    await rahiService.updateListingOperationalDetails(item.id, {
      status: nextStatus,
      availableServings: nextServings,
    });
    await queryClient.invalidateQueries({ queryKey: ['provider-listings', provider?.id] });
    await queryClient.invalidateQueries({ queryKey: ['food-establishment-detail', activeEst?.id] });
    addToast({
      title: nextStatus === 'active' ? `${item.title} marked available` : `${item.title} paused`,
      variant: 'success',
    });
  };

  const handleAdjustServings = async (item: FoodListing, delta: number) => {
    const next = Math.max(0, item.availableServings + delta);
    await rahiService.updateListingOperationalDetails(item.id, {
      availableServings: next,
      status: next > 0 ? 'active' : 'unavailable',
    });
    await queryClient.invalidateQueries({ queryKey: ['provider-listings', provider?.id] });
    await queryClient.invalidateQueries({ queryKey: ['food-establishment-detail', activeEst?.id] });
  };

  return (
    <div className={cn('min-h-full bg-[#F5F6F8] dark:bg-[var(--rahi-canvas)]', isPhoneFrame ? 'pb-28' : 'pb-16')}>
      <AppHeader
        variant="internal"
        title="Kitchens & Menus"
        backTo="/provider/services"
        rightSlot={
          <button
            type="button"
            onClick={openCreateEst}
            style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
            className="inline-flex h-9 items-center gap-1 rounded-[10px] bg-[#1E3A8A] px-3 text-[13.5px] font-semibold text-white cursor-pointer"
          >
            <Plus size={15} />
            New Kitchen
          </button>
        }
      />

      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-4">
        {providerQuery.isLoading || estsQuery.isLoading ? (
          <SkeletonLoader className="h-44 rounded-[16px]" />
        ) : establishments.length === 0 ? (
          <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-8 text-center space-y-3 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1E3A8A]">
              <Store size={26} />
            </span>
            <h2 className="text-[18px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
              Create your first restaurant or kitchen
            </h2>
            <p className="text-[14px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
              Organize multiple menu items under your restaurant, tiffin service, or cloud kitchen while still offering homemade meals anytime.
            </p>
            <Button onClick={openCreateEst}>
              <Plus size={16} className="mr-1.5" />
              Create Kitchen Profile
            </Button>
          </div>
        ) : (
          <>
            {/* Establishment Switcher Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {establishments.map((est) => {
                const selected = est.id === activeEst?.id;
                return (
                  <button
                    key={est.id}
                    type="button"
                    onClick={() => setSearchParams({ establishmentId: est.id })}
                    className={cn(
                      'inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold transition-colors cursor-pointer',
                      selected
                        ? 'bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] text-white'
                        : 'border border-[#E5E7EB] bg-white text-[#374151] dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)] dark:text-slate-200',
                    )}
                  >
                    <Store size={14} />
                    <span>{est.name}</span>
                  </button>
                );
              })}
            </div>

            {activeEst && (
              <>
                {/* Active Establishment Summary Card (Clean flat surface) */}
                <section className="rounded-[16px] border border-[#E5E7EB]/85 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[18px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                        {activeEst.name}
                      </h2>
                      <p className="text-[13px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                        {activeEst.cuisines.join(' · ')}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1 text-[12.5px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                        <MapPin size={13} />
                        {activeEst.publicLocation.label} · {activeEst.operatingHours.from} – {activeEst.operatingHours.until}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditEst(activeEst)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E5E7EB] px-3 text-[13px] font-semibold text-[#111827] hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:text-slate-200"
                    >
                      <Pencil size={13} />
                      Edit
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
                    <Link
                      to={`/app/food/kitchen/${activeEst.id}`}
                      className="text-[13px] font-semibold text-[#1E3A8A] hover:underline dark:text-blue-400"
                    >
                      Preview storefront →
                    </Link>
                    <Button
                      size="sm"
                      onClick={() =>
                        navigate(`/provider/services/new/food?establishmentId=${activeEst.id}`)
                      }
                    >
                      <Plus size={14} className="mr-1" />
                      Add Menu Item
                    </Button>
                  </div>
                </section>

                {/* Category Filter + New Category Pill */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {allCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={cn(
                        'h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold cursor-pointer',
                        selectedCategory === cat
                          ? 'bg-[#1E3A8A] text-white'
                          : 'border border-[#E5E7EB] bg-white text-[#475569] dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)] dark:text-slate-300',
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setNewCatOpen(true)}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-dashed border-[#1E3A8A]/40 px-3 text-[13px] font-semibold text-[#1E3A8A] cursor-pointer dark:text-blue-300"
                  >
                    <Plus size={13} />
                    Category
                  </button>
                </div>

                {/* Menu Items List */}
                {estMenuItems.length === 0 ? (
                  <div className="rounded-[16px] border border-[#E5E7EB] bg-white p-6 text-center space-y-2 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]">
                    <UtensilsCrossed size={24} className="mx-auto text-[#64748B]" />
                    <p className="text-[15px] font-semibold text-[#111827] dark:text-[var(--rahi-fg)]">
                      No dishes in this category
                    </p>
                    <Button
                      size="sm"
                      onClick={() =>
                        navigate(`/provider/services/new/food?establishmentId=${activeEst.id}`)
                      }
                    >
                      Add First Dish
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {estMenuItems.map((item) => {
                      const pickupP = getFoodFulfillmentPriceMinor(item, 'pickup');
                      const deliveryP = getFoodFulfillmentPriceMinor(item, 'delivery');
                      const isLive = item.status === 'active' && item.availableServings > 0;
                      return (
                        <li
                          key={item.id}
                          className="rounded-[14px] border border-[#E5E7EB]/85 bg-white p-3.5 space-y-3 dark:border-slate-800 dark:bg-[var(--rahi-surface-elevated)]"
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={item.images[0] || '/assets/food/special-thali.webp'}
                              alt={item.title}
                              className="h-16 w-16 shrink-0 rounded-[10px] object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-[15.5px] font-bold text-[#111827] dark:text-[var(--rahi-fg)]">
                                  {item.title}
                                </p>
                                <span
                                  className={cn(
                                    'shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold',
                                    isLive
                                      ? 'bg-[#DCFCE7] text-[#15803D]'
                                      : 'bg-[#F1F5F9] text-[#475569]',
                                  )}
                                >
                                  {isLive ? 'Available' : 'Paused / Sold out'}
                                </span>
                              </div>
                              {item.menuCategory && (
                                <p className="text-[12.5px] text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                                  {item.menuCategory} · {item.portionSize}
                                </p>
                              )}
                              <p className="mt-1 text-[13.5px] font-semibold text-[#111827] tabular-nums dark:text-slate-200">
                                {item.fulfillmentOptions.includes('pickup') &&
                                  `Pickup ${formatCurrencyMinor(pickupP, 'INR', language)}`}
                                {item.fulfillmentOptions.includes('pickup') &&
                                  item.fulfillmentOptions.includes('local_delivery') &&
                                  ' · '}
                                {item.fulfillmentOptions.includes('local_delivery') &&
                                  `Delivery ${formatCurrencyMinor(deliveryP, 'INR', language)}`}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-2.5 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                              <span className="text-[12.5px] font-medium text-[#475569] dark:text-[var(--rahi-fg-muted)]">
                                Stock:
                              </span>
                              <div className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E5E7EB] px-1.5 py-0.5 dark:border-slate-700">
                                <button
                                  type="button"
                                  aria-label={`Decrease servings for ${item.title}`}
                                  onClick={() => void handleAdjustServings(item, -1)}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[#374151] hover:bg-[#F1F5F9] cursor-pointer dark:text-slate-200"
                                >
                                  <Minus size={13} />
                                </button>
                                <span className="min-w-[22px] text-center text-[13px] font-bold tabular-nums">
                                  {item.availableServings}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase servings for ${item.title}`}
                                  onClick={() => void handleAdjustServings(item, 1)}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded text-[#374151] hover:bg-[#F1F5F9] cursor-pointer dark:text-slate-200"
                                >
                                  <Plus size={13} />
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void handleToggleItemAvailability(item)}
                                className="rounded-[8px] border border-[#E5E7EB] px-2.5 py-1.5 text-[12.5px] font-semibold text-[#111827] hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:text-slate-200"
                              >
                                {isLive ? 'Mark Sold Out' : 'Mark Available'}
                              </button>
                              <Link
                                to={`/provider/services/${item.id}/edit`}
                                className="rounded-[8px] bg-[#EFF6FF] px-2.5 py-1.5 text-[12.5px] font-semibold text-[#1E3A8A] dark:bg-blue-950/50 dark:text-blue-200"
                              >
                                Edit
                              </Link>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Add Menu Category Sheet */}
      <BottomSheet
        open={newCatOpen}
        onOpenChange={setNewCatOpen}
        title="Add menu category"
        description="Group dishes cleanly on your restaurant storefront"
      >
        <div className="space-y-4">
          <TextField
            label="Category name"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="e.g., Combos, Desserts, Beverages"
          />
          <Button fullWidth onClick={() => void handleAddCategory()} disabled={newCatName.trim().length < 2}>
            Add Category
          </Button>
        </div>
      </BottomSheet>

      {/* Create / Edit Establishment Sheet */}
      <BottomSheet
        open={estSheetOpen}
        onOpenChange={setEstSheetOpen}
        title={editingEstId ? 'Edit Kitchen Profile' : 'New Restaurant or Kitchen'}
        description="Shared outlet details reused across all menu items"
      >
        <form onSubmit={(e) => void handleSaveEst(e)} className="space-y-3.5">
          <TextField
            label="Kitchen / Restaurant name"
            value={estName}
            onChange={(e) => setEstName(e.target.value)}
            placeholder="e.g., Annapurna Dining"
            required
          />
          <SelectField
            label="Type"
            value={estSource}
            onValueChange={(v) => setEstSource(v as FoodEstablishment['foodSource'])}
            options={[
              { value: 'restaurant_hotel', label: 'Restaurant' },
              { value: 'hotel_kitchen', label: 'Hotel Kitchen' },
              { value: 'tiffin_service', label: 'Tiffin Service' },
              { value: 'cloud_kitchen', label: 'Cloud Kitchen' },
            ]}
          />
          <TextField
            label="Cuisines"
            value={estCuisines}
            onChange={(e) => setEstCuisines(e.target.value)}
            placeholder="North Indian, South Indian"
          />
          <SelectField
            label="Area & city"
            value={estLocationId}
            onValueChange={setEstLocationId}
            options={PRESET_INDIAN_LOCATIONS.map((loc) => ({
              value: loc.id,
              label: `${loc.area}, ${loc.city}`,
            }))}
          />
          <TextAreaField
            label="Exact kitchen address (protected until booking)"
            rows={2}
            value={estPrivateAddress}
            onChange={(e) => setEstPrivateAddress(e.target.value)}
          />
          <div className="grid grid-cols-3 gap-2">
            <TextField
              label="Opens"
              value={estFrom}
              onChange={(e) => setEstFrom(e.target.value)}
            />
            <TextField
              label="Closes"
              value={estUntil}
              onChange={(e) => setEstUntil(e.target.value)}
            />
            <TextField
              label="Radius (km)"
              type="number"
              min={1}
              value={estRadiusKm}
              onChange={(e) => setEstRadiusKm(e.target.value)}
            />
          </div>
          <TextField
            label="FSSAI number (optional)"
            value={estFssai}
            onChange={(e) => setEstFssai(e.target.value)}
          />
          <Button fullWidth type="submit" loading={savingEst}>
            {editingEstId ? 'Save Kitchen Profile' : 'Create Kitchen'}
          </Button>
        </form>
      </BottomSheet>
    </div>
  );
}
