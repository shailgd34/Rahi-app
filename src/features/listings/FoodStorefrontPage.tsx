import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Clock,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
  X,
} from 'lucide-react';
import type { FoodListing } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useFoodCartStore } from '@/stores/useFoodCartStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { AppHeader } from '@/components/navigation/AppHeader';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { ModalDialog } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { formatCurrencyMinor, formatDistanceKm } from '@/utils/format';
import { getFoodFulfillmentPriceMinor } from '@/utils/pricing';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { cn } from '@/utils/cn';

export function FoodStorefrontPage() {
  const { establishmentId } = useParams<{ establishmentId: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.currentUser);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const language = usePreferencesStore((s) => s.language);
  const addToast = useUIStore((s) => s.addToast);
  const openAuthSheet = useUIStore((s) => s.openAuthSheet);
  const { isPhoneFrame } = useMobileFrame();

  const {
    establishmentId: cartEstId,
    establishmentName: cartEstName,
    fulfillmentMode: cartFulfillmentMode,
    items: cartItems,
    setFulfillmentMode: setCartFulfillmentMode,
    addOrIncrementItem,
    setItemQuantity,
  } = useFoodCartStore();

  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedMode, setSelectedMode] = useState<'pickup' | 'delivery'>('pickup');
  const [pendingReplaceItem, setPendingReplaceItem] = useState<FoodListing | null>(null);

  const detailQuery = useQuery({
    queryKey: ['food-establishment-detail', establishmentId, currentLocation.id, currentUser?.id],
    queryFn: () =>
      establishmentId
        ? rahiService.getFoodEstablishmentDetail(
            establishmentId,
            currentLocation,
            currentUser?.id,
          )
        : null,
    enabled: Boolean(establishmentId),
  });

  const data = detailQuery.data;
  const est = data?.establishment;
  const provider = data?.provider;
  const allMenuItems = useMemo(
    () =>
      (data?.menuItems ?? [])
        .map((m) => m.listing)
        .filter((l): l is FoodListing => l.category === 'food'),
    [data?.menuItems],
  );

  const categoryPills = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const c of est?.menuCategories ?? []) set.add(c);
    for (const item of allMenuItems) {
      if (item.menuCategory) set.add(item.menuCategory);
    }
    return Array.from(set);
  }, [est?.menuCategories, allMenuItems]);

  const supportsPickup =
    Boolean(est?.fulfillmentOptions.includes('pickup')) ||
    allMenuItems.some((i) => i.fulfillmentOptions.includes('pickup'));
  const supportsDelivery =
    Boolean(est?.fulfillmentOptions.includes('local_delivery')) ||
    allMenuItems.some((i) => i.fulfillmentOptions.includes('local_delivery'));

  const effectiveMode: 'pickup' | 'delivery' =
    cartEstId === est?.id && cartItems.length > 0
      ? cartFulfillmentMode
      : selectedMode === 'delivery' && supportsDelivery
        ? 'delivery'
        : supportsPickup
          ? 'pickup'
          : 'delivery';

  const visibleItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return allMenuItems.filter((item) => {
      if (selectedCategory !== 'All' && (item.menuCategory || 'Other') !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return `${item.title} ${item.description} ${item.portionSize} ${item.menuCategory ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [allMenuItems, selectedCategory, menuSearch]);

  if (detailQuery.isLoading) {
    return (
      <div className="min-h-full bg-[var(--rahi-canvas)] p-4 space-y-4">
        <SkeletonLoader className="h-48 w-full rounded-[16px]" />
        <SkeletonLoader className="h-24 w-full rounded-[14px]" />
        <SkeletonLoader className="h-28 w-full rounded-[14px]" />
      </div>
    );
  }

  if (detailQuery.isError || !data || !est || !provider) {
    return (
      <div className="flex min-h-full items-center justify-center bg-[var(--rahi-canvas)] p-4">
        <ErrorState
          title="Kitchen not found"
          description="This food establishment could not be loaded."
          onRetry={() => navigate('/app/food')}
        />
      </div>
    );
  }

  const isThisKitchenInCart = cartEstId === est.id && cartItems.length > 0;
  const cartTotalCount = isThisKitchenInCart
    ? cartItems.reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  const cartTotalMinor = isThisKitchenInCart
    ? cartItems.reduce(
        (sum, item) =>
          sum +
          item.quantity *
            (effectiveMode === 'delivery' ? item.deliveryPriceMinor : item.pickupPriceMinor),
        0,
      )
    : 0;

  const handleAddItem = (item: FoodListing) => {
    const res = addOrIncrementItem({
      establishmentId: est.id,
      establishmentName: est.name,
      providerId: provider.id,
      listing: item,
      preferredMode: effectiveMode,
    });
    if (res.status === 'conflict') {
      setPendingReplaceItem(item);
    } else if (res.status === 'out_of_stock') {
      addToast({ title: 'Maximum available servings reached', variant: 'default' });
    }
  };

  const handleModeSwitch = (mode: 'pickup' | 'delivery') => {
    setSelectedMode(mode);
    if (isThisKitchenInCart) {
      const supportedByCart = cartItems.every((line) =>
        mode === 'delivery'
          ? line.fulfillmentOptions.includes('local_delivery')
          : line.fulfillmentOptions.includes('pickup'),
      );
      if (!supportedByCart) {
        addToast({
          title: `Some items in your cart only support ${effectiveMode}.`,
          variant: 'default',
        });
        return;
      }
      setCartFulfillmentMode(mode);
    }
  };

  const handleProceedCheckout = () => {
    if (!isThisKitchenInCart) return;
    if (!isAuthenticated || !currentUser) {
      openAuthSheet('/app/checkout/cart', `Sign in to place your order from ${est.name}.`);
      return;
    }
    navigate('/app/checkout/cart');
  };

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-32 text-[var(--rahi-fg)]">
      <AppHeader variant="internal" title={est.name} backTo="/app/food" />

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-3">
        {/* Establishment Overview Card (Clean white card without default shadow) */}
        <section className="overflow-hidden rounded-[16px] border border-[#E5E7EB]/85 bg-[var(--rahi-surface-elevated)] dark:border-slate-800">
          {est.coverImage && (
            <div className="relative h-40 w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
              <img
                src={est.coverImage}
                alt={est.name}
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <div className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Store size={16} className="shrink-0 text-[#1E3A8A] dark:text-blue-400" />
                  <span className="text-[12.5px] font-semibold uppercase tracking-wide text-[#1E3A8A] dark:text-blue-400">
                    {est.foodSource === 'restaurant_hotel'
                      ? 'Restaurant'
                      : est.foodSource === 'hotel_kitchen'
                        ? 'Hotel Kitchen'
                        : est.foodSource === 'tiffin_service'
                          ? 'Tiffin Kitchen'
                          : 'Cloud Kitchen'}
                  </span>
                </div>
                <h1 className="mt-1 text-[22px] leading-[28px] font-bold text-[var(--rahi-fg)]">
                  {est.name}
                </h1>
                <p className="mt-0.5 text-[13.5px] text-[var(--rahi-fg-muted)]">
                  {est.cuisines.join(' · ')}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[13px] font-bold text-[#92400E]">
                  <Star size={13} className="fill-[#F59E0B] text-[#F59E0B]" />
                  {provider.ratingAverage.toFixed(1)}
                </span>
                {provider.verificationStatus === 'approved' && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#15803D]">
                    <ShieldCheck size={13} />
                    Verified
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-[var(--rahi-fg-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} />
                {est.publicLocation.label}
                {data.distanceKm >= 0.1 ? ` · ${formatDistanceKm(data.distanceKm, language)}` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} />
                {est.operatingHours.from} – {est.operatingHours.until}
              </span>
            </div>

            {/* Mode selector for menu item pricing */}
            <div
              className={cn(
                'grid gap-2 pt-1',
                supportsPickup && supportsDelivery ? 'grid-cols-2' : 'grid-cols-1',
              )}
              role="radiogroup"
              aria-label="Order fulfillment preference"
            >
              {supportsPickup && (
                <button
                  type="button"
                  role="radio"
                  aria-checked={effectiveMode === 'pickup'}
                  onClick={() => handleModeSwitch('pickup')}
                  className={cn(
                    'flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] border px-3 text-[13.5px] font-semibold cursor-pointer',
                    effectiveMode === 'pickup'
                      ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-[var(--rahi-divider)] text-[var(--rahi-fg-muted)]',
                  )}
                >
                  <ShoppingBag size={16} />
                  <span>Pickup prices</span>
                </button>
              )}
              {supportsDelivery && (
                <button
                  type="button"
                  role="radio"
                  aria-checked={effectiveMode === 'delivery'}
                  onClick={() => handleModeSwitch('delivery')}
                  className={cn(
                    'flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] border px-3 text-[13.5px] font-semibold cursor-pointer',
                    effectiveMode === 'delivery'
                      ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-[var(--rahi-divider)] text-[var(--rahi-fg-muted)]',
                  )}
                >
                  <Truck size={16} />
                  <span>Delivery · {est.deliveryRadiusKm ?? 4} km</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Menu Search + Category Filter Pills */}
        <section className="space-y-3">
          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--rahi-fg-muted)]"
            />
            <input
              type="search"
              aria-label="Search menu items"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder={`Search dishes in ${est.name}...`}
              className="h-11 w-full rounded-[12px] border border-[#E5E7EB] bg-[var(--rahi-surface-elevated)] pl-10 pr-9 text-[14px] text-[var(--rahi-fg)] placeholder:text-[var(--rahi-fg-muted)] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] dark:border-slate-800"
            />
            {menuSearch && (
              <button
                type="button"
                aria-label="Clear menu search"
                onClick={() => setMenuSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-canvas)] cursor-pointer"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter menu by category"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            {categoryPills.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    'min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-semibold transition-colors cursor-pointer',
                    active
                      ? 'bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] text-white'
                      : 'border border-[#E5E7EB] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg-muted)] dark:border-slate-800',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* Menu Items List */}
        <section aria-label="Menu items" className="space-y-3">
          {visibleItems.length === 0 ? (
            <div className="rounded-[14px] border border-[#E5E7EB] bg-[var(--rahi-surface-elevated)] p-6 text-center dark:border-slate-800">
              <p className="text-[15px] font-semibold text-[var(--rahi-fg)]">No matching dishes</p>
              <p className="mt-1 text-[13.5px] text-[var(--rahi-fg-muted)]">
                Try clearing the search query or switching menu category.
              </p>
            </div>
          ) : (
            visibleItems.map((item) => {
              const inCart =
                isThisKitchenInCart ? cartItems.find((c) => c.listingId === item.id) : undefined;
              const isVeg = item.dietary.includes('veg') || item.dietary.includes('vegan');
              const supportsMode =
                effectiveMode === 'delivery'
                  ? item.fulfillmentOptions.includes('local_delivery')
                  : item.fulfillmentOptions.includes('pickup');
              const displayPrice = getFoodFulfillmentPriceMinor(
                item,
                supportsMode ? effectiveMode : item.fulfillmentOptions.includes('pickup') ? 'pickup' : 'delivery',
              );

              return (
                <article
                  key={item.id}
                  className="service-card flex items-start gap-3 rounded-[14px] border border-[#E5E7EB]/85 bg-[var(--rahi-surface-elevated)] p-3.5 dark:border-slate-800"
                >
                  <Link
                    to={`/app/listings/${item.id}`}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-[12px] bg-[var(--rahi-canvas)]"
                  >
                    <img
                      src={item.images[0] || '/assets/food/special-thali.webp'}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        aria-label={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
                        className={cn(
                          'inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border',
                          isVeg ? 'border-[#15803D]' : 'border-[#B91C1C]',
                        )}
                      >
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            isVeg ? 'bg-[#15803D]' : 'bg-[#B91C1C]',
                          )}
                        />
                      </span>
                      {item.menuCategory && (
                        <span className="text-[12px] font-medium text-[var(--rahi-fg-muted)]">
                          {item.menuCategory}
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/app/listings/${item.id}`}
                      className="block text-[16px] font-bold text-[var(--rahi-fg)] hover:underline"
                    >
                      {item.title}
                    </Link>
                    <p className="line-clamp-2 text-[13px] text-[var(--rahi-fg-muted)]">
                      {item.portionSize} · {item.availableServings} left
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div>
                        <span className="text-[16px] font-bold text-[var(--rahi-fg)] tabular-nums">
                          {formatCurrencyMinor(displayPrice, 'INR', language)}
                        </span>
                        {!supportsMode && (
                          <span className="ml-1.5 text-[11.5px] font-medium text-[#B45309]">
                            ({item.fulfillmentOptions.includes('pickup') ? 'Pickup only' : 'Delivery only'})
                          </span>
                        )}
                      </div>

                      {!supportsMode ? (
                        <Link
                          to={`/app/listings/${item.id}`}
                          className="rounded-[10px] border border-[var(--rahi-divider)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--rahi-fg)]"
                        >
                          View item
                        </Link>
                      ) : inCart ? (
                        <div className="inline-flex items-center gap-2 rounded-[10px] border border-[#1E3A8A]/25 bg-[#EFF6FF] p-1 text-[#1E3A8A] dark:border-blue-400/30 dark:bg-blue-950/50 dark:text-blue-200">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.title}`}
                            onClick={() => setItemQuantity(item.id, inCart.quantity - 1)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-white text-[#1E3A8A] cursor-pointer dark:bg-slate-800 dark:text-blue-200"
                          >
                            <Minus size={14} />
                          </button>
                          <span
                            data-testid={`cart-qty-${item.id}`}
                            className="min-w-[20px] text-center text-[14px] font-bold tabular-nums"
                          >
                            {inCart.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.title}`}
                            disabled={inCart.quantity >= item.availableServings}
                            onClick={() => setItemQuantity(item.id, inCart.quantity + 1)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-white text-[#1E3A8A] disabled:opacity-40 cursor-pointer dark:bg-slate-800 dark:text-blue-200"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Add ${item.title}`}
                          disabled={item.availableServings <= 0}
                          onClick={() => handleAddItem(item)}
                          className="inline-flex h-9 min-w-[78px] items-center justify-center gap-1 rounded-[10px] bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] px-3.5 text-[13.5px] font-semibold text-white disabled:opacity-40 cursor-pointer"
                        >
                          <Plus size={14} />
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>

      {/* Sticky Bottom Cart Bar (No heavy shadows or borders) */}
      {isThisKitchenInCart && (
        <div
          className={cn(
            'fixed inset-x-0 bottom-0 z-30 bg-[var(--rahi-surface-elevated)]/96 px-4 pt-3 backdrop-blur-md',
            isPhoneFrame ? 'pb-4' : 'pb-[max(14px,env(safe-area-inset-bottom))]',
          )}
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[18px] font-bold text-[var(--rahi-fg)] tabular-nums">
                {formatCurrencyMinor(cartTotalMinor, 'INR', language)}
              </p>
              <p className="text-[12.5px] text-[var(--rahi-fg-muted)]">
                {cartTotalCount} {cartTotalCount === 1 ? 'item' : 'items'} ·{' '}
                {effectiveMode === 'delivery' ? 'Delivery' : 'Pickup'}
              </p>
            </div>
            <Button
              size="lg"
              className="h-[50px] min-h-[50px] shrink-0 whitespace-nowrap px-6"
              style={{
                backgroundColor: SERVICE_THEMES.food.primaryHex,
                backgroundImage: SERVICE_THEMES.food.gradientCss,
              }}
              onClick={handleProceedCheckout}
            >
              Checkout Cart
            </Button>
          </div>
        </div>
      )}

      {/* Single-Establishment Cart Guard Modal */}
      <ModalDialog
        open={Boolean(pendingReplaceItem)}
        onOpenChange={(open) => !open && setPendingReplaceItem(null)}
        title="Replace items in your cart?"
        description={`Your cart currently contains items from ${cartEstName || 'another kitchen'}. Orders must come from one kitchen at a time.`}
      >
        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={() => setPendingReplaceItem(null)}>
            Keep Existing
          </Button>
          <Button
            onClick={() => {
              if (!pendingReplaceItem) return;
              addOrIncrementItem({
                establishmentId: est.id,
                establishmentName: est.name,
                providerId: provider.id,
                listing: pendingReplaceItem,
                preferredMode: effectiveMode,
                replaceIfDifferentEstablishment: true,
              });
              setPendingReplaceItem(null);
            }}
          >
            Start Fresh with {est.name}
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
