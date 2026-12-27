import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bank,
  CaretDown,
  Clock,
  CreditCard,
  Minus,
  Plus,
  Question,
  SpinnerGap,
  Tag,
  Wallet,
  WarningCircle,
} from '@phosphor-icons/react';
import { AppHeader } from '@/components/navigation/AppHeader';
import type { Booking, PaymentMethod, Transaction } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { useFoodCartStore } from '@/stores/useFoodCartStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { calculateCustomerPriceBreakdown, getFoodFulfillmentPriceMinor } from '@/utils/pricing';
import { calculateHaversineKm, PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { BookingConfirmedScreen } from '@/features/bookings/BookingConfirmedScreen';
import { Button } from '@/components/ui/Button';
import { DatePicker } from '@/components/ui/DatePicker';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { BottomSheet } from '@/components/ui/Overlay';
import { formatCurrencyMinor } from '@/utils/format';
import { cn } from '@/utils/cn';

type CheckoutOptionId = 'gpay' | 'phonepe' | 'paytm' | 'upi' | 'card' | 'bank' | 'wallet';
type CheckoutViewState = 'select' | 'processing' | 'success' | 'failed' | 'pending' | 'cancelled';

const OPTION_TO_METHOD: Record<CheckoutOptionId, PaymentMethod> = {
  gpay: 'upi_mock',
  phonepe: 'upi_mock',
  paytm: 'upi_mock',
  upi: 'upi_mock',
  card: 'card_mock',
  bank: 'card_mock',
  wallet: 'wallet_mock',
};

const OPTION_LABELS: Record<CheckoutOptionId, string> = {
  gpay: 'Google Pay',
  phonepe: 'PhonePe',
  paytm: 'Paytm',
  upi: 'UPI ID / Other Apps',
  card: 'Credit / Debit Card',
  bank: 'Net Banking',
  wallet: 'Raahi Wallet',
};

interface CheckoutPageProps {
  exportViewState?: CheckoutViewState;
  exportSelectedOption?: CheckoutOptionId;
  exportCouponOpen?: boolean;
  exportHelpOpen?: boolean;
}

export function CheckoutPage({
  exportViewState,
  exportSelectedOption,
  exportCouponOpen = false,
  exportHelpOpen = false,
}: CheckoutPageProps = {}) {
  const { id } = useParams<{ id: string }>();
  const isCartCheckout = id === 'cart';
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const completedSessionStorageKey = `rahi:completed-checkout:${location.key || id || 'default'}`;

  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const {
    establishmentId: cartEstId,
    establishmentName: cartEstName,
    fulfillmentMode: cartFulfillmentMode,
    items: cartItems,
    setFulfillmentMode: setCartFulfillmentMode,
    setItemQuantity: setCartItemQuantity,
    clearCart,
  } = useFoodCartStore();
  const {
    walletBalanceMinor,
    qaSimulatedOutcome,
    addBookedListing,
    addBookingRef,
    addTransactionRef,
    deductWalletBalance,
  } = usePaymentStore();
  const addToast = useUIStore((s) => s.addToast);
  const { isPhoneFrame } = useMobileFrame();

  const [selectedOption, setSelectedOption] = useState<CheckoutOptionId | null>(
    exportSelectedOption ?? 'gpay',
  );
  const [upiExpanded, setUpiExpanded] = useState(true);
  const [couponOpen, setCouponOpen] = useState(exportCouponOpen);
  const [helpOpen, setHelpOpen] = useState(exportHelpOpen);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [viewState, setViewState] = useState<CheckoutViewState>(exportViewState ?? 'select');
  const [submitting, setSubmitting] = useState(false);

  // Booking configuration fields
  const staySearchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [quantity, setQuantity] = useState(1);
  const [roomsCount, setRoomsCount] = useState(() =>
    Math.max(1, Number(staySearchParams.get('rooms') || 1)),
  );
  const [adultsCount] = useState(() =>
    Math.max(1, Number(staySearchParams.get('adults') || 1)),
  );
  const [childrenCount] = useState(() =>
    Math.max(0, Number(staySearchParams.get('children') || 0)),
  );
  const [guestsCount, setGuestsCount] = useState(() => {
    const a = Number(staySearchParams.get('adults') || 0);
    const c = Number(staySearchParams.get('children') || 0);
    return a > 0 ? a + c : 1;
  });
  const [fulfillmentMode, setFulfillmentMode] = useState<'pickup' | 'delivery'>('pickup');
  const [pickupSlot, setPickupSlot] = useState('12:30 PM – 01:00 PM');
  const [deliveryAreaId, setDeliveryAreaId] = useState<string>(() => currentLocation.id);
  const [deliveryAddress, setDeliveryAddress] = useState<string>(
    () => currentUser?.address || `${currentLocation.area}, ${currentLocation.city}`,
  );
  const [scheduledDate, setScheduledDate] = useState(
    () => staySearchParams.get('checkIn') || new Date().toISOString().slice(0, 10),
  );
  const [checkOutDate, setCheckOutDate] = useState(
    () =>
      staySearchParams.get('checkOut') ||
      new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  );
  const nightsCount = useMemo(() => {
    const start = new Date(scheduledDate).getTime();
    const end = new Date(checkOutDate).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
      return Math.max(1, Number(staySearchParams.get('nights') || 1));
    }
    return Math.max(1, Math.round((end - start) / 86400000));
  }, [scheduledDate, checkOutDate, staySearchParams]);
  const [customerNotes, setCustomerNotes] = useState('');

  const [resultTx, setResultTx] = useState<Transaction | null>(null);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(() =>
    exportViewState === 'success'
      ? {
          id: 'bkg-export-1',
          bookingCode: 'RHI-BK-2099',
          customerId: 'usr-customer-1',
          providerId: 'prv-3',
          listingId: 'lst-stay-1',
          category: 'stay',
          listingTitle: 'Bright 1BHK Flat near Holkar College',
          listingImage: '/assets/stays/furnished-room.webp',
          serviceSummary: '1 month · 1 guest',
          quantity: 1,
          guestsCount: 1,
          scheduledAt: new Date().toISOString(),
          unitBasePriceMinor: 700000,
          baseSubtotalMinor: 700000,
          commissionPct: 8,
          platformFeeMinor: 56000,
          taxMinor: 0,
          discountMinor: 0,
          totalPayableMinor: 756000,
          providerEarningMinor: 700000,
          currency: 'INR',
          paymentStatus: 'paid',
          bookingStatus: 'confirmed',
          verificationStatus: 'pending',
          settlementStatus: 'pending',
          transactionId: 'tx-export-1',
          paymentMethod: 'upi_mock',
          idempotencyKey: 'export-idem-1',
          verificationOtp: '4829',
          verificationQrToken: 'VRF-4829-EXP1',
          verificationExpiresAt: new Date(Date.now() + 86400000).toISOString(),
          verificationLogs: [],
          timeline: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      : null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(
    exportViewState === 'failed'
      ? 'Payment declined by issuing bank. No amount was deducted.'
      : exportViewState === 'pending'
        ? 'Waiting for UPI app confirmation.'
        : null,
  );
  const [idempotencyKey, setIdempotencyKey] = useState(
    () => `tx-bkg-${id ?? 'unknown'}-${Date.now()}`,
  );

  useEffect(() => {
    if (exportViewState) return;
    try {
      const raw = sessionStorage.getItem(completedSessionStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { bookingId?: string };
        if (parsed.bookingId) {
          navigate(`/app/bookings/${parsed.bookingId}`, { replace: true });
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, [exportViewState, completedSessionStorageKey, navigate]);

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
  });

  const detailQuery = useQuery({
    queryKey: ['listing-detail', id, currentLocation.id, currentUser?.id],
    queryFn: () =>
      id && !isCartCheckout
        ? rahiService.getListingDetail(id, currentLocation, currentUser?.id)
        : null,
    enabled: Boolean(id) && !isCartCheckout,
  });

  const estDetailQuery = useQuery({
    queryKey: ['food-establishment-detail', cartEstId, currentLocation.id, currentUser?.id],
    queryFn: () =>
      cartEstId
        ? rahiService.getFoodEstablishmentDetail(cartEstId, currentLocation, currentUser?.id)
        : null,
    enabled: isCartCheckout && Boolean(cartEstId),
  });

  useEffect(() => {
    if (isCartCheckout) {
      const est = estDetailQuery.data?.establishment;
      if (cartFulfillmentMode === 'delivery' || cartFulfillmentMode === 'pickup') {
        setFulfillmentMode(cartFulfillmentMode);
      }
      if (est) {
        setPickupSlot(`${est.operatingHours.from} – ${est.operatingHours.until}`);
        setDeliveryAreaId(est.publicLocation.id);
      }
      return;
    }
    const l = detailQuery.data?.listing;
    if (!l) return;
    if (l.category === 'food') {
      const requested = new URLSearchParams(location.search).get('fulfillment');
      const supportsPickup = l.fulfillmentOptions.includes('pickup');
      const supportsDelivery = l.fulfillmentOptions.includes('local_delivery');
      const initialMode: 'pickup' | 'delivery' =
        requested === 'delivery' && supportsDelivery
          ? 'delivery'
          : requested === 'pickup' && supportsPickup
            ? 'pickup'
            : supportsPickup
              ? 'pickup'
              : 'delivery';
      setFulfillmentMode(initialMode);
      setPickupSlot(
        initialMode === 'delivery' && l.deliveryFrom && l.deliveryUntil
          ? `${l.deliveryFrom} – ${l.deliveryUntil}`
          : `${l.availableFrom} – ${l.availableUntil}`,
      );
      setDeliveryAreaId(l.publicLocation.id);
    } else if (l.category === 'ride') {
      setScheduledDate(l.departureAt.slice(0, 10));
      setPickupSlot(l.origin.area);
    }
  }, [
    isCartCheckout,
    cartFulfillmentMode,
    estDetailQuery.data?.establishment,
    detailQuery.data?.listing,
    location.search,
  ]);

  if (
    settingsQuery.isLoading ||
    (!isCartCheckout && detailQuery.isLoading) ||
    (isCartCheckout && Boolean(cartEstId) && estDetailQuery.isLoading)
  ) {
    return (
      <div className="min-h-full bg-[var(--rahi-canvas)] p-4 space-y-4">
        <SkeletonLoader className="h-14 w-full rounded-[12px]" />
        <SkeletonLoader className="h-32 w-full rounded-[16px]" />
        <SkeletonLoader className="h-72 w-full rounded-[16px]" />
      </div>
    );
  }

  if (isCartCheckout && (cartItems.length === 0 || !estDetailQuery.data)) {
    if (viewState !== 'success') {
      return (
        <div className="min-h-full bg-[var(--rahi-canvas)] p-4">
          <ErrorState
            title="Your food cart is empty"
            description="Add dishes from a kitchen menu before checking out."
            onRetry={() => navigate('/app/food')}
          />
        </div>
      );
    }
  }

  const cartFirstListing = isCartCheckout
    ? estDetailQuery.data?.menuItems.find((m) => m.listing.id === cartItems[0]?.listingId)?.listing ??
      estDetailQuery.data?.menuItems[0]?.listing
    : undefined;

  const listing = isCartCheckout ? cartFirstListing : detailQuery.data?.listing;

  if ((!isCartCheckout && (detailQuery.isError || !detailQuery.data)) || !listing) {
    return (
      <div className="min-h-full bg-[var(--rahi-canvas)] p-4">
        <ErrorState
          title="Unable to start booking"
          description="This service listing is unavailable or could not be loaded."
          onRetry={() => navigate(-1)}
        />
      </div>
    );
  }

  const estInfo = isCartCheckout ? estDetailQuery.data?.establishment : undefined;
  const serviceTheme = SERVICE_THEMES[listing.category];
  const cartTotalItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const maxQty =
    listing.category === 'food'
      ? Math.max(1, listing.availableServings)
      : listing.category === 'ride'
        ? Math.max(1, listing.availableSeats)
        : 12;
  const safeQty = isCartCheckout
    ? Math.max(1, cartTotalItemCount)
    : listing.category === 'stay' && listing.billingPeriod === 'night'
      ? Math.max(1, roomsCount * nightsCount)
      : Math.min(Math.max(1, quantity), maxQty);

  const supportsPickupOption = isCartCheckout
    ? cartItems.every((i) => i.fulfillmentOptions.includes('pickup'))
    : listing.category === 'food' && listing.fulfillmentOptions.includes('pickup');
  const supportsDeliveryOption = isCartCheckout
    ? cartItems.every((i) => i.fulfillmentOptions.includes('local_delivery'))
    : listing.category === 'food' && listing.fulfillmentOptions.includes('local_delivery');

  const cartSubtotalMinor = isCartCheckout
    ? cartItems.reduce(
        (sum, item) =>
          sum +
          item.quantity *
            (fulfillmentMode === 'delivery' ? item.deliveryPriceMinor : item.pickupPriceMinor),
        0,
      )
    : 0;

  const unitBasePriceMinor = isCartCheckout
    ? cartSubtotalMinor
    : listing.category === 'food'
      ? getFoodFulfillmentPriceMinor(listing, fulfillmentMode)
      : listing.priceMinor;

  const selectedDeliveryArea =
    PRESET_INDIAN_LOCATIONS.find((loc) => loc.id === deliveryAreaId) ??
    (estInfo?.publicLocation ?? listing.publicLocation);
  const deliveryOriginCoords = (estInfo?.publicLocation ?? listing.publicLocation).coordinates;
  const deliveryDistanceKm =
    listing.category === 'food' && fulfillmentMode === 'delivery'
      ? calculateHaversineKm(selectedDeliveryArea.coordinates, deliveryOriginCoords)
      : undefined;
  const maxDeliveryRadiusKm =
    isCartCheckout && cartItems.length > 0
      ? Math.min(
          ...cartItems.map((c) => c.deliveryRadiusKm ?? estInfo?.deliveryRadiusKm ?? 4),
        )
      : listing.category === 'food'
        ? listing.deliveryRadiusKm ?? 4
        : 4;
  const isDeliveryOutOfRange =
    listing.category === 'food' &&
    fulfillmentMode === 'delivery' &&
    typeof deliveryDistanceKm === 'number' &&
    deliveryDistanceKm > maxDeliveryRadiusKm;
  const isMissingDeliveryAddress =
    listing.category === 'food' &&
    fulfillmentMode === 'delivery' &&
    deliveryAddress.trim().length < 5;

  const discountMinor = appliedCoupon ? 2000 : 0; // ₹20 promo cap
  const pricing = calculateCustomerPriceBreakdown({
    unitBasePriceMinor,
    category: listing.category,
    commissionConfig: settingsQuery.data?.commissionConfig,
    quantity: isCartCheckout ? 1 : safeQty,
    taxPct: settingsQuery.data?.platformTaxPercentage ?? 0,
    discountMinor,
  });

  const formattedBaseSubtotal = formatCurrencyMinor(pricing.baseSubtotalMinor, 'INR', language);
  const formattedTax = formatCurrencyMinor(pricing.taxMinor, 'INR', language);
  const formattedDiscount = formatCurrencyMinor(pricing.discountMinor, 'INR', language);
  const formattedPayable = formatCurrencyMinor(pricing.totalPayableMinor, 'INR', language);
  const formattedWalletBalance = formatCurrencyMinor(walletBalanceMinor, 'INR', language);
  const insufficientWallet =
    selectedOption === 'wallet' && walletBalanceMinor < pricing.totalPayableMinor;

  const canPay =
    Boolean(selectedOption) &&
    !insufficientWallet &&
    !submitting &&
    listing.status === 'active' &&
    !isMissingDeliveryAddress &&
    !isDeliveryOutOfRange;

  const qtyUnitLabel =
    listing.category === 'food'
      ? 'Quantity'
      : listing.category === 'ride'
        ? 'Seats'
        : listing.billingPeriod === 'month'
          ? 'Months'
          : 'Nights';

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (code === 'RAHI20' || code === 'RAHI' || code === 'FIRST') {
      setAppliedCoupon(code);
      setCouponOpen(false);
      addToast({ title: `Promo ${code} applied`, variant: 'success' });
      return;
    }
    addToast({ title: 'Try demo code RAHI20', variant: 'default' });
  };

  const handlePay = async (
    forcedOutcome?: 'success' | 'failed' | 'pending' | 'cancelled',
    overrideOption?: CheckoutOptionId,
  ) => {
    const activeOption = overrideOption ?? selectedOption;
    if (!currentUser || !activeOption || submitting) return;
    if (overrideOption) setSelectedOption(overrideOption);

    const method = OPTION_TO_METHOD[activeOption];
    const outcome = forcedOutcome ?? qaSimulatedOutcome;

    if (
      method === 'wallet_mock' &&
      outcome === 'success' &&
      walletBalanceMinor < pricing.totalPayableMinor
    ) {
      setErrorMsg('Insufficient Raahi Wallet balance. Add funds or choose another payment method.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setViewState('processing');

    try {
      await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 160 : 580));

      if (method === 'wallet_mock' && outcome === 'success') {
        const deducted = deductWalletBalance(pricing.totalPayableMinor);
        if (!deducted) {
          setErrorMsg('Insufficient Raahi Wallet balance. Add funds or choose another payment method.');
          setViewState('select');
          setSubmitting(false);
          return;
        }
      }

      const scheduledIso =
        listing.category === 'ride'
          ? listing.departureAt
          : `${scheduledDate}T12:00:00.000Z`;

      const res = await rahiService.createBookingAndPay({
        userId: currentUser.id,
        listingId: listing.id,
        establishmentId: isCartCheckout ? cartEstId ?? undefined : undefined,
        items: isCartCheckout
          ? cartItems.map((ci) => ({ listingId: ci.listingId, quantity: ci.quantity }))
          : undefined,
        quantity: safeQty,
        guestsCount: listing.category === 'stay' ? guestsCount : undefined,
        roomsCount: listing.category === 'stay' ? roomsCount : undefined,
        adultsCount: listing.category === 'stay' ? adultsCount : undefined,
        childrenCount: listing.category === 'stay' ? childrenCount : undefined,
        nightsCount: listing.category === 'stay' && listing.billingPeriod === 'night' ? nightsCount : undefined,
        checkOutAt:
          listing.category === 'stay' && listing.billingPeriod === 'night'
            ? `${checkOutDate}T11:00:00.000Z`
            : undefined,
        fulfillmentMode:
          listing.category === 'food'
            ? fulfillmentMode
            : listing.category === 'ride'
              ? 'ride'
              : 'stay',
        pickupOrDeliverySlot: pickupSlot,
        deliveryAddress:
          listing.category === 'food' && fulfillmentMode === 'delivery'
            ? `${deliveryAddress.trim()} (${selectedDeliveryArea.label})`
            : undefined,
        deliveryDistanceKm,
        scheduledAt: scheduledIso,
        customerNotes,
        discountMinor: pricing.discountMinor,
        method,
        idempotencyKey,
        simulateOutcome: outcome,
      });

      setResultTx(res.transaction);
      addTransactionRef(res.transaction.id);

      if (res.transaction.status === 'succeeded' && res.booking) {
        try {
          sessionStorage.setItem(
            completedSessionStorageKey,
            JSON.stringify({
              bookingId: res.booking.id,
              category: res.booking.category,
            }),
          );
        } catch {
          // Ignore storage access errors
        }
        if (isCartCheckout) {
          clearCart();
        }
        setCreatedBooking(res.booking);
        addBookedListing(listing.id);
        addBookingRef(res.booking.id);
        await queryClient.invalidateQueries({ queryKey: ['listing-detail', listing.id] });
        if (cartEstId) {
          await queryClient.invalidateQueries({ queryKey: ['food-establishment-detail', cartEstId] });
        }
        await queryClient.invalidateQueries({ queryKey: ['discover'] });
        await queryClient.invalidateQueries({ queryKey: ['customer-bookings', currentUser.id] });
        setViewState('success');
      } else if (res.transaction.status === 'pending') {
        setViewState('pending');
      } else if (res.transaction.status === 'cancelled') {
        setErrorMsg(res.transaction.failureReason || 'Payment cancelled before completion.');
        setViewState('cancelled');
      } else {
        setErrorMsg(res.transaction.failureReason || 'Payment declined. No amount was deducted.');
        setViewState('failed');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete booking right now.');
      setViewState('failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Processing state
  if (viewState === 'processing') {
    return (
      <div
        className={cn(
          'flex w-full flex-1 flex-col items-center justify-center bg-[var(--rahi-canvas)] px-6 text-center',
          isPhoneFrame ? 'min-h-full' : 'min-h-dvh',
        )}
      >
        <div className="w-full max-w-sm rounded-[20px] bg-[var(--rahi-surface-elevated)] p-8 shadow-[var(--rahi-shadow-card)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--rahi-canvas)]">
            <SpinnerGap
              className="h-9 w-9 animate-spin"
              style={{ color: serviceTheme.primaryHex }}
              weight="bold"
            />
          </div>
          <h1 className="mt-5 text-[18px] leading-[24px] font-bold text-[var(--rahi-fg)]">
            Confirming your booking…
          </h1>
          <p className="mt-2 text-[14px] leading-[20px] text-[var(--rahi-fg-muted)]">
            Securing your slot and generating your verification code.
          </p>
        </div>
      </div>
    );
  }

  // Reusable animated Booking Confirmation screen (Zomato/Swiggy inspired)
  if (viewState === 'success' && createdBooking) {
    return (
      <BookingConfirmedScreen
        booking={createdBooking}
        onPrimaryAction={() => navigate(`/app/bookings/${createdBooking.id}`, { replace: true })}
        onBackHome={() => {
          useDiscoveryStore.getState().setActiveCategory(createdBooking.category);
          navigate(`/app/${createdBooking.category}`, { replace: true });
        }}
      />
    );
  }

  // Failed / Cancelled / Pending states
  if (viewState === 'failed' || viewState === 'cancelled') {
    const isCancelled = viewState === 'cancelled';
    return (
      <div
        className={cn(
          'mx-auto flex w-full max-w-2xl flex-1 flex-col bg-[var(--rahi-canvas)] px-4',
          isPhoneFrame ? 'min-h-full pt-6 pb-[34px]' : 'min-h-dvh py-6 safe-top safe-bottom',
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="w-full max-w-sm rounded-[20px] bg-[var(--rahi-surface-elevated)] p-6 shadow-[var(--rahi-shadow-card)]">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
              <WarningCircle className="h-8 w-8" weight="fill" />
            </span>
            <h1 className="mt-4 text-[20px] leading-[26px] font-bold text-[var(--rahi-fg)]">
              {isCancelled ? 'Payment Cancelled' : 'Payment Failed'}
            </h1>
            <p className="mt-2 text-[14px] leading-[20px] text-[var(--rahi-fg-muted)]">
              {errorMsg || 'Your payment did not complete. No booking was created.'}
            </p>
            <div className="mt-6 space-y-2.5">
              <Button
                fullWidth
                size="lg"
                style={{ backgroundColor: serviceTheme.primaryHex }}
                onClick={() => {
                  setIdempotencyKey(`tx-retry-${listing.id}-${Date.now()}`);
                  void handlePay('success');
                }}
              >
                Retry {formattedPayable}
              </Button>
              <Button
                variant="secondary"
                fullWidth
                size="lg"
                onClick={() => {
                  setIdempotencyKey(`tx-bkg-${listing.id}-${Date.now()}`);
                  setErrorMsg(null);
                  setViewState('select');
                }}
              >
                Change Payment Method
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (viewState === 'pending' && resultTx) {
    return (
      <div
        className={cn(
          'mx-auto flex w-full max-w-2xl flex-1 flex-col bg-[var(--rahi-canvas)] px-4',
          isPhoneFrame ? 'min-h-full pt-6 pb-[34px]' : 'min-h-dvh py-6 safe-top safe-bottom',
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="w-full max-w-sm rounded-[20px] bg-[var(--rahi-surface-elevated)] p-6 shadow-[var(--rahi-shadow-card)]">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFFBEB] text-[#D97706]">
              <Clock className="h-8 w-8" weight="fill" />
            </span>
            <h1 className="mt-4 text-[20px] leading-[26px] font-bold text-[var(--rahi-fg)]">
              Payment Pending
            </h1>
            <p className="mt-2 text-[14px] leading-[20px] text-[var(--rahi-fg-muted)]">
              Confirming status for ref {resultTx.receiptNumber}. Duplicate charges are prevented automatically.
            </p>
            <div className="mt-6 space-y-2.5">
              <Button
                fullWidth
                size="lg"
                style={{ backgroundColor: serviceTheme.primaryHex }}
                onClick={() => void handlePay('success')}
              >
                Complete Booking Confirmation
              </Button>
              <Button
                variant="secondary"
                fullWidth
                size="lg"
                onClick={() => navigate(`/app/listings/${listing.id}`, { replace: true })}
              >
                Back to Listing
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const upiSquareApps: Array<{
    id: CheckoutOptionId;
    label: string;
    logo: string;
    logoClass: string;
  }> = [
    { id: 'gpay', label: 'Google Pay', logo: '/assets/payments/google-pay.svg', logoClass: 'h-6 w-14' },
    { id: 'phonepe', label: 'PhonePe', logo: '/assets/payments/phonepe.svg', logoClass: 'h-6 w-14' },
    { id: 'paytm', label: 'Paytm', logo: '/assets/payments/paytm.svg', logoClass: 'h-4.5 w-14' },
  ];

  const directOptions: Array<{
    id: CheckoutOptionId;
    label: string;
    subtitle?: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'card',
      label: 'Credit / Debit Card',
      subtitle: 'Demo Visa •••• 4242',
      icon: <CreditCard className="h-6 w-6 text-[#374151]" weight="regular" />,
    },
    {
      id: 'bank',
      label: 'Net Banking',
      subtitle: 'All Indian banks supported',
      icon: <Bank className="h-6 w-6 text-[#374151]" weight="regular" />,
    },
    {
      id: 'wallet',
      label: 'Raahi Wallet',
      subtitle:
        walletBalanceMinor < pricing.totalPayableMinor
          ? `Balance: ${formattedWalletBalance} · Low balance`
          : `Balance: ${formattedWalletBalance}`,
      icon: <Wallet className="h-6 w-6 text-[#374151]" weight="regular" />,
    },
  ];

  const isUpiChildSelected =
    selectedOption === 'gpay' ||
    selectedOption === 'phonepe' ||
    selectedOption === 'paytm' ||
    selectedOption === 'upi';

  return (
    <div
      className={cn(
        'w-full bg-[var(--rahi-canvas)] pb-32',
        isPhoneFrame ? 'min-h-full' : 'min-h-dvh',
      )}
    >
      <AppHeader
        variant="internal"
        title="Confirm Booking"
        rightSlot={
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--rahi-surface)] px-3 text-[14px] font-semibold text-[var(--rahi-fg)] transition-opacity hover:opacity-85 cursor-pointer"
          >
            <Question className="h-4 w-4 text-[var(--rahi-fg-muted)]" weight="bold" />
            <span>Help</span>
          </button>
        }
      />

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-3.5">
        {/* 1. Service & Quantity / Date Configuration Card */}
        <section
          aria-label="Booking details"
          className="rounded-[16px] bg-[var(--rahi-surface-elevated)] p-4 shadow-[var(--rahi-shadow-card)] space-y-4"
        >
          <div className="flex items-center gap-3">
            <img
              src={estInfo?.coverImage || listing.images[0]}
              alt={isCartCheckout ? cartEstName || listing.title : listing.title}
              className="h-14 w-14 shrink-0 rounded-[12px] object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[16px] leading-[22px] font-semibold text-[var(--rahi-fg)] truncate">
                {isCartCheckout ? cartEstName || 'Kitchen Order' : listing.title}
              </p>
              <p className="mt-0.5 text-[13.5px] text-[var(--rahi-fg-muted)]">
                {isCartCheckout
                  ? `${cartItems.length} ${cartItems.length === 1 ? 'dish' : 'dishes'} (${safeQty} items)`
                  : `${formatCurrencyMinor(pricing.customerUnitPriceMinor, 'INR', language)} ${
                      listing.category === 'ride'
                        ? 'per seat'
                        : listing.category === 'stay'
                          ? `per ${listing.billingPeriod}`
                          : 'per serving'
                    }`}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[24px] leading-[30px] font-bold text-[var(--rahi-fg)] tabular-nums">
                {formattedPayable}
              </p>
            </div>
          </div>

          {isCartCheckout ? (
            <div className="divide-y divide-[var(--rahi-divider)] border-t border-[var(--rahi-divider)] pt-2">
              {cartItems.map((ci) => {
                const unitMinor =
                  fulfillmentMode === 'delivery' ? ci.deliveryPriceMinor : ci.pickupPriceMinor;
                return (
                  <div key={ci.listingId} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[var(--rahi-fg)]">
                        {ci.title}
                      </p>
                      <p className="text-[12.5px] text-[var(--rahi-fg-muted)] tabular-nums">
                        {formatCurrencyMinor(unitMinor, 'INR', language)} × {ci.quantity} ={' '}
                        {formatCurrencyMinor(unitMinor * ci.quantity, 'INR', language)}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--rahi-divider)] bg-[var(--rahi-canvas)] p-1">
                      <button
                        type="button"
                        aria-label={`Decrease ${ci.title}`}
                        onClick={() => setCartItemQuantity(ci.listingId, ci.quantity - 1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] cursor-pointer"
                      >
                        <Minus size={12} weight="bold" />
                      </button>
                      <span className="min-w-[20px] text-center text-[13.5px] font-bold tabular-nums">
                        {ci.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${ci.title}`}
                        disabled={ci.quantity >= ci.maxAvailableServings}
                        onClick={() => setCartItemQuantity(ci.listingId, ci.quantity + 1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus size={12} weight="bold" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Quantity / Seats / Duration Stepper */
            <div className="flex items-center justify-between border-t border-[var(--rahi-divider)] pt-3">
              <div>
                <p className="text-[14.5px] font-semibold text-[var(--rahi-fg)]">{qtyUnitLabel}</p>
                <p className="text-[12.5px] text-[var(--rahi-fg-muted)]">
                  {listing.category === 'food'
                    ? `${listing.availableServings} servings left`
                    : listing.category === 'ride'
                      ? `${listing.availableSeats} seats available`
                      : listing.minStayLabel}
                </p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--rahi-divider)] bg-[var(--rahi-canvas)] p-1">
                <button
                  type="button"
                  aria-label={`Decrease ${qtyUnitLabel}`}
                  disabled={safeQty <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] disabled:opacity-40 cursor-pointer"
                >
                  <Minus size={14} weight="bold" />
                </button>
                <span className="min-w-[24px] text-center text-[15px] font-bold text-[var(--rahi-fg)] tabular-nums">
                  {safeQty}
                </span>
                <button
                  type="button"
                  aria-label={`Increase ${qtyUnitLabel}`}
                  disabled={safeQty >= maxQty}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--rahi-surface-elevated)] text-[var(--rahi-fg)] disabled:opacity-40 cursor-pointer"
                >
                  <Plus size={14} weight="bold" />
                </button>
              </div>
            </div>
          )}

          {listing.category === 'food' && (
            <div className="space-y-3 border-t border-[var(--rahi-divider)] pt-3">
              <div
                className={cn(
                  'grid gap-2.5',
                  supportsPickupOption && supportsDeliveryOption ? 'grid-cols-2' : 'grid-cols-1',
                )}
              >
                {(['pickup', 'delivery'] as const)
                  .filter((mode) =>
                    mode === 'pickup' ? supportsPickupOption : supportsDeliveryOption,
                  )
                  .map((mode) => {
                    const modePrice = formatCurrencyMinor(
                      isCartCheckout
                        ? cartItems.reduce(
                            (sum, ci) =>
                              sum +
                              ci.quantity *
                                (mode === 'delivery'
                                  ? ci.deliveryPriceMinor
                                  : ci.pickupPriceMinor),
                            0,
                          )
                        : getFoodFulfillmentPriceMinor(listing, mode),
                      'INR',
                      language,
                    );
                    const isSelected = fulfillmentMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setFulfillmentMode(mode);
                          if (isCartCheckout) setCartFulfillmentMode(mode);
                          setPickupSlot(
                            estInfo
                              ? `${estInfo.operatingHours.from} – ${estInfo.operatingHours.until}`
                              : mode === 'delivery' && listing.deliveryFrom && listing.deliveryUntil
                                ? `${listing.deliveryFrom} – ${listing.deliveryUntil}`
                                : `${listing.availableFrom} – ${listing.availableUntil}`,
                          );
                        }}
                        className={cn(
                          'flex min-h-[46px] items-center justify-between gap-2 rounded-[10px] border px-3 text-[13.5px] font-semibold cursor-pointer',
                          isSelected
                            ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                            : 'border-[var(--rahi-divider)] text-[var(--rahi-fg-muted)]',
                        )}
                      >
                        <span className="capitalize">{mode}</span>
                        <span className="tabular-nums font-bold">{modePrice}</span>
                      </button>
                    );
                  })}
              </div>

              {fulfillmentMode === 'pickup' ? (
                <div className="rounded-[10px] bg-[var(--rahi-canvas)] px-3 py-2.5 text-[12.5px] text-[var(--rahi-fg-muted)]">
                  Self-pickup from {listing.publicLocation.label} ({pickupSlot}). Exact pickup instructions and kitchen address unlock right after confirmation.
                </div>
              ) : (
                <div className="space-y-2.5 rounded-[12px] bg-[var(--rahi-canvas)] p-3">
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="font-semibold text-[var(--rahi-fg)]">Delivery details</span>
                    <span className="text-[var(--rahi-fg-muted)]">
                      Within {maxDeliveryRadiusKm} km of {listing.publicLocation.area} (charge included)
                    </span>
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-delivery-area"
                      className="mb-1 block text-[12.5px] font-medium text-[var(--rahi-fg-muted)]"
                    >
                      Delivery locality
                    </label>
                    <select
                      id="checkout-delivery-area"
                      value={deliveryAreaId}
                      onChange={(e) => setDeliveryAreaId(e.target.value)}
                      className="h-[42px] w-full rounded-[10px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-3 text-[13.5px] font-medium text-[var(--rahi-fg)]"
                    >
                      {PRESET_INDIAN_LOCATIONS.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.area}, {loc.city}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="checkout-delivery-address"
                      className="mb-1 block text-[12.5px] font-medium text-[var(--rahi-fg-muted)]"
                    >
                      Street / House / Landmark
                    </label>
                    <input
                      id="checkout-delivery-address"
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Flat/House no., street name, landmark"
                      className="h-[42px] w-full rounded-[10px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-3 text-[13.5px] text-[var(--rahi-fg)] placeholder:text-[var(--rahi-fg-muted)]"
                    />
                  </div>
                  {isDeliveryOutOfRange && (
                    <p role="alert" className="text-[12.5px] font-medium text-[#DC2626]">
                      Selected locality is {deliveryDistanceKm?.toFixed(1)} km away, outside this kitchen&apos;s {maxDeliveryRadiusKm} km delivery radius. Switch to Pickup or choose a nearby locality.
                    </p>
                  )}
                  {!isDeliveryOutOfRange && isMissingDeliveryAddress && (
                    <p role="alert" className="text-[12.5px] font-medium text-[#DC2626]">
                      Enter your street or landmark to enable delivery payment.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {listing.category === 'stay' && (
            <div className="grid grid-cols-2 gap-3 border-t border-[var(--rahi-divider)] pt-3">
              <DatePicker
                label="Check-in date"
                value={scheduledDate}
                onChange={setScheduledDate}
                category="stay"
              />
              {listing.billingPeriod === 'night' && (
                <DatePicker
                  label="Check-out date"
                  value={checkOutDate}
                  onChange={setCheckOutDate}
                  category="stay"
                />
              )}
              {listing.billingPeriod === 'night' && (
                <div>
                  <label className="mb-1.5 block text-[13.5px] font-medium text-[var(--rahi-fg)]">
                    Rooms ({nightsCount} {nightsCount === 1 ? 'night' : 'nights'})
                  </label>
                  <select
                    value={roomsCount}
                    onChange={(e) => setRoomsCount(Number(e.target.value))}
                    className="h-[46px] w-full rounded-[12px] border border-[var(--rahi-border)] bg-[var(--rahi-surface-elevated)] px-3 text-[14px] font-medium text-[var(--rahi-fg)]"
                  >
                    {[1, 2, 3, 4].map((r) => (
                      <option key={r} value={r}>
                        {r} {r === 1 ? 'room' : 'rooms'}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-[13.5px] font-medium text-[var(--rahi-fg)]">
                  Guests
                </label>
                <select
                  value={guestsCount}
                  onChange={(e) => setGuestsCount(Number(e.target.value))}
                  className="h-[46px] w-full rounded-[10px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-3 text-[14.5px] font-medium text-[var(--rahi-fg)]"
                >
                  {[1, 2, 3, 4].map((g) => (
                    <option key={g} value={g}>
                      {g} {g === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <input
              type="text"
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="Optional note for provider (e.g., arrival time, spice level)"
              className="h-[42px] w-full rounded-[10px] border border-[var(--rahi-divider)] bg-[var(--rahi-canvas)] px-3 text-[13.5px] text-[var(--rahi-fg)] placeholder:text-[var(--rahi-fg-muted)]"
            />
          </div>
        </section>

        {/* 2. Payment Method Selection Card */}
        <section aria-label="Payment methods" className="space-y-2.5">
          <h2 className="text-[16px] leading-[22px] font-bold text-[var(--rahi-fg)]">
            Payment method
          </h2>

          <div
            role="radiogroup"
            aria-label="Choose a payment method"
            className="divide-y divide-[var(--rahi-divider)] overflow-hidden rounded-[16px] bg-[var(--rahi-surface-elevated)] shadow-[var(--rahi-shadow-card)]"
          >
            <div>
              <button
                type="button"
                aria-expanded={upiExpanded}
                onClick={() => setUpiExpanded((prev) => !prev)}
                className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--rahi-canvas)] cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex w-11 shrink-0 items-center justify-start">
                    <img
                      src="/assets/payments/upi.svg"
                      alt="UPI"
                      className="h-4.5 w-11 object-contain object-left"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] leading-[22px] font-semibold text-[var(--rahi-fg)]">
                        UPI
                      </span>
                      <span data-keep-light="true" className="inline-flex items-center gap-2 rounded-full bg-[#F5F6F8] px-2.5 py-1">
                        <img src="/assets/payments/google-pay.svg" alt="" className="h-3.5 w-auto object-contain" />
                        <img src="/assets/payments/phonepe.svg" alt="" className="h-3.5 w-auto object-contain" />
                        <img src="/assets/payments/paytm.svg" alt="" className="h-3.5 w-auto object-contain" />
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13.5px] text-[var(--rahi-fg-muted)]">
                      {isUpiChildSelected && selectedOption
                        ? `Selected: ${OPTION_LABELS[selectedOption]}`
                        : 'Google Pay, PhonePe, Paytm & more'}
                    </p>
                  </div>
                </div>
                <CaretDown
                  className={cn(
                    'h-5 w-5 shrink-0 text-[var(--rahi-fg-muted)] transition-transform duration-200',
                    upiExpanded && 'rotate-180',
                  )}
                  weight="bold"
                />
              </button>

              <AnimatePresence initial={false}>
                {upiExpanded && (
                  <motion.div
                    initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden border-t border-[var(--rahi-divider)] bg-[var(--rahi-canvas)]"
                  >
                    <div className="grid grid-cols-3 gap-2.5 p-3">
                      {upiSquareApps.map((app) => {
                        const selected = selectedOption === app.id;
                        return (
                          <button
                            key={app.id}
                            type="button"
                            data-keep-light="true"
                            aria-label={`Pay with ${app.label}`}
                            disabled={submitting || listing.status !== 'active'}
                            style={
                              selected
                                ? {
                                    borderColor: serviceTheme.primaryHex,
                                    boxShadow: `0 0 0 1px ${serviceTheme.primaryHex}`,
                                  }
                                : undefined
                            }
                            onClick={() => {
                              setSelectedOption(app.id);
                              setErrorMsg(null);
                              void handlePay(undefined, app.id);
                            }}
                            className={cn(
                              'flex h-[54px] items-center justify-center rounded-[12px] border bg-white px-3 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition-[box-shadow,transform] duration-200 hover:shadow-[0_6px_14px_rgba(15,23,42,0.10)] active:scale-95 cursor-pointer disabled:opacity-60',
                              selected ? '' : 'border-[#E5E7EB]',
                            )}
                          >
                            <img src={app.logo} alt={app.label} className={cn('object-contain', app.logoClass)} />
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {directOptions.map((opt) => {
              const selected = selectedOption === opt.id;
              const isWalletRow = opt.id === 'wallet';

              return (
                <div key={opt.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setSelectedOption(opt.id);
                      setErrorMsg(null);
                    }}
                    className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--rahi-canvas)] cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="flex w-11 shrink-0 items-center justify-start">{opt.icon}</span>
                      <div className="min-w-0">
                        <p className="text-[15px] leading-[22px] font-medium text-[var(--rahi-fg)]">
                          {opt.label}
                        </p>
                        {opt.subtitle && (
                          <p
                            className={cn(
                              'text-[13.5px]',
                              isWalletRow && walletBalanceMinor < pricing.totalPayableMinor
                                ? 'font-medium text-[#B91C1C]'
                                : 'text-[var(--rahi-fg-muted)]',
                            )}
                          >
                            {opt.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      style={selected ? { borderColor: serviceTheme.primaryHex } : undefined}
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                        selected ? '' : 'border-[#9CA3AF]',
                      )}
                    >
                      {selected && (
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: serviceTheme.primaryHex }}
                        />
                      )}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. Promo Code Accordion */}
        <section className="overflow-hidden rounded-[16px] bg-[var(--rahi-surface-elevated)] shadow-[var(--rahi-shadow-card)]">
          <button
            type="button"
            onClick={() => setCouponOpen((v) => !v)}
            className="flex min-h-[52px] w-full items-center justify-between px-4 py-3 text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-[14.5px] font-semibold text-[var(--rahi-fg)]">
              <Tag size={18} className="text-[var(--rahi-action-primary)]" />
              {appliedCoupon ? `Promo applied: ${appliedCoupon}` : 'Apply promo code'}
            </span>
            <CaretDown
              className={cn('h-4 w-4 text-[var(--rahi-fg-muted)] transition-transform', couponOpen && 'rotate-180')}
              weight="bold"
            />
          </button>
          {couponOpen && (
            <div className="flex items-center gap-2 border-t border-[var(--rahi-divider)] p-3.5">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter RAHI20"
                className="h-10 flex-1 rounded-[10px] border border-[var(--rahi-divider)] px-3 text-[14px]"
              />
              <Button size="sm" onClick={handleApplyCoupon}>
                Apply
              </Button>
            </div>
          )}
        </section>

        {/* 4. Customer Price Summary (internal commission stays hidden from customer) */}
        <section className="rounded-[16px] bg-[var(--rahi-surface-elevated)] p-4 shadow-[var(--rahi-shadow-card)] space-y-2.5 text-[14px]">
          <div className="flex items-center justify-between text-[var(--rahi-fg-muted)]">
            <span>
              {isCartCheckout
                ? `Items subtotal (${safeQty} ${safeQty === 1 ? 'item' : 'items'})`
                : `Service price (${safeQty} × ${formatCurrencyMinor(pricing.customerUnitPriceMinor, 'INR', language)})`}
            </span>
            <span className="font-medium text-[var(--rahi-fg)] tabular-nums">
              {formattedBaseSubtotal}
            </span>
          </div>
          {pricing.taxMinor > 0 && (
            <div className="flex items-center justify-between text-[var(--rahi-fg-muted)]">
              <span>Taxes &amp; charges</span>
              <span className="font-medium text-[var(--rahi-fg)] tabular-nums">
                {formattedTax}
              </span>
            </div>
          )}
          {appliedCoupon && (
            <div className="flex items-center justify-between text-[#15803D]">
              <span>Promo ({appliedCoupon})</span>
              <span className="font-semibold tabular-nums">-{formattedDiscount}</span>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-[var(--rahi-divider)] pt-2.5">
            <span className="text-[15px] font-semibold text-[var(--rahi-fg)]">Total payable</span>
            <span className="text-[18px] font-bold text-[var(--rahi-fg)] tabular-nums">
              {formattedPayable}
            </span>
          </div>
          <p className="pt-1 text-[13px] leading-[18px] text-[var(--rahi-fg-muted)]">
            Demo payment environment. Provider address, phone &amp; OTP/QR unlock immediately after booking confirmation.
          </p>
        </section>
      </main>

      {/* Sticky Bottom Pay & Confirm Button */}
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 border-t border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] px-4 pt-3 shadow-[0_-2px_12px_rgba(15,23,42,0.06)]',
          isPhoneFrame ? 'pb-[36px]' : 'pb-3 safe-bottom',
        )}
      >
        <div className="mx-auto max-w-2xl">
          <Button
            fullWidth
            disabled={!canPay}
            loading={submitting}
            style={
              !canPay
                ? undefined
                : {
                    backgroundColor: serviceTheme.primaryHex,
                    backgroundImage: serviceTheme.gradientCss,
                  }
            }
            className="min-h-[52px] h-[52px] rounded-[12px] text-[16px] font-semibold"
            onClick={() => void handlePay()}
          >
            {`Pay ${formattedPayable}`}
          </Button>
        </div>
      </div>

      {/* Help Sheet */}
      <BottomSheet
        open={helpOpen}
        onOpenChange={setHelpOpen}
        title="Booking & Payment Help"
        description="Commission pricing and OTP/QR verification"
      >
        <div className="space-y-4 text-[14px]">
          <div className="space-y-1">
            <p className="font-semibold text-[var(--rahi-fg)]">What happens after payment?</p>
            <p className="leading-[20px] text-[var(--rahi-fg-muted)]">
              Your booking is confirmed immediately. You get a 4-digit OTP, scannable QR code, exact location, map directions, and direct chat.
            </p>
          </div>
          <div className="space-y-1 border-t border-[var(--rahi-divider)] pt-3">
            <p className="font-semibold text-[var(--rahi-fg)]">How does refund work on cancellation?</p>
            <p className="leading-[20px] text-[var(--rahi-fg-muted)]">
              Bookings cancelled before handover, ride start, or check-in verification receive a full refund cleanly.
            </p>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
