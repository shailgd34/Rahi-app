import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bank,
  CaretDown,
  Clock,
  CreditCard,
  Plus,
  Question,
  SpinnerGap,
  Tag,
  Wallet,
  WarningCircle,
} from '@phosphor-icons/react';
import { AppHeader } from '@/components/navigation/AppHeader';
import type { PaymentMethod, Transaction } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { PaymentSuccessAnimation } from '@/components/shared/PaymentSuccessAnimation';
import { Button } from '@/components/ui/Button';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { BottomSheet } from '@/components/ui/Overlay';
import { formatCurrencyMinor } from '@/utils/format';
import { cn } from '@/utils/cn';

type CheckoutOptionId = 'gpay' | 'phonepe' | 'paytm' | 'upi' | 'card' | 'bank' | 'wallet';
type CheckoutViewState = 'select' | 'processing' | 'success' | 'failed' | 'pending';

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
  wallet: 'Rahi Wallet',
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
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const themePref = usePreferencesStore((s) => s.theme);
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const isDarkTheme =
    themePref === 'dark' ||
    (themePref === 'system' &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  const {
    walletBalanceMinor,
    qaSimulatedOutcome,
    addUnlockedListing,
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
  const [resultTx, setResultTx] = useState<Transaction | null>(() =>
    exportViewState === 'success' || exportViewState === 'failed' || exportViewState === 'pending'
      ? {
          id: 'tx-export-1',
          userId: 'usr-customer-1',
          listingId: 'lst-stay-1',
          listingTitle: 'Bright 1BHK Flat near Holkar College',
          category: 'stay',
          purpose: 'contact_unlock',
          amountMinor: 900,
          currency: 'INR',
          method: 'upi_mock',
          status: exportViewState === 'success' ? 'succeeded' : exportViewState,
          receiptNumber: 'RHI-2026-0091',
          createdAt: '2026-12-17T10:00:00.000Z',
          updatedAt: '2026-12-17T10:00:00.000Z',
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
    () => `tx-checkout-${id ?? 'unknown'}-${Date.now()}`,
  );
  const [redirectSeconds, setRedirectSeconds] = useState<number>(10);
  const [redirectPaused, setRedirectPaused] = useState(false);

  useEffect(() => {
    if (isFigmaExportActive()) return;
    if (viewState !== 'success' || redirectPaused || !id) return;
    if (redirectSeconds <= 0) {
      navigate(`/app/listings/${id}`, { replace: true });
      return;
    }
    const timer = window.setTimeout(() => {
      setRedirectSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [viewState, redirectPaused, redirectSeconds, id, navigate]);

  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
  });

  const detailQuery = useQuery({
    queryKey: ['listing-detail', id, currentLocation.id, currentUser?.id],
    queryFn: () =>
      id ? rahiService.getListingDetail(id, currentLocation, currentUser?.id) : null,
    enabled: Boolean(id),
  });

  const baseFeeMinor = settingsQuery.data?.contactUnlockFeeMinor ?? 900;
  const discountMinor = appliedCoupon ? Math.min(200, Math.max(0, baseFeeMinor - 100)) : 0;
  const payableMinor = Math.max(100, baseFeeMinor - discountMinor);

  const formattedBaseFee = formatCurrencyMinor(baseFeeMinor, 'INR', language);
  const formattedDiscount = formatCurrencyMinor(discountMinor, 'INR', language);
  const formattedPayable = formatCurrencyMinor(payableMinor, 'INR', language);
  const formattedWalletBalance = formatCurrencyMinor(walletBalanceMinor, 'INR', language);
  const insufficientWallet =
    selectedOption === 'wallet' && walletBalanceMinor < payableMinor;

  if (detailQuery.isLoading || settingsQuery.isLoading) {
    return (
      <div className="min-h-full bg-[#F5F6F8] p-4 space-y-4">
        <SkeletonLoader className="h-14 w-full rounded-[12px]" />
        <SkeletonLoader className="h-32 w-full rounded-[16px]" />
        <SkeletonLoader className="h-72 w-full rounded-[16px]" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="min-h-full bg-[#F5F6F8] p-4">
        <ErrorState
          title="Unable to start payment"
          description="This listing is unavailable or could not be loaded."
          onRetry={() => navigate(-1)}
        />
      </div>
    );
  }

  const { listing, provider, isUnlocked } = detailQuery.data;
  const serviceTheme = SERVICE_THEMES[listing.category];
  const servicePriceFormatted = formatCurrencyMinor(listing.priceMinor, listing.currency, language);
  const servicePriceSuffix =
    listing.category === 'stay'
      ? ` / ${listing.billingPeriod}`
      : listing.category === 'ride'
        ? ' / seat'
        : '';

  const canPay =
    Boolean(selectedOption) &&
    !insufficientWallet &&
    !submitting &&
    listing.status === 'active';

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (code === 'RAHI2' || code === 'FIRST2' || code === 'RAHI') {
      setAppliedCoupon(code);
      addToast({ title: `Coupon ${code} applied`, variant: 'success' });
      return;
    }
    addToast({ title: 'Try demo code RAHI2 for ₹2 off', variant: 'default' });
  };

  const handlePay = async (
    forcedOutcome?: 'success' | 'failed' | 'pending',
    overrideOption?: CheckoutOptionId,
  ) => {
    const activeOption = overrideOption ?? selectedOption;
    if (!currentUser || !activeOption || submitting) return;
    if (overrideOption) {
      setSelectedOption(overrideOption);
    }
    const method = OPTION_TO_METHOD[activeOption];
    const outcome = forcedOutcome ?? qaSimulatedOutcome;

    if (method === 'wallet_mock' && outcome === 'success' && walletBalanceMinor < payableMinor) {
      setErrorMsg('Insufficient Rahi Wallet balance. Add funds or choose another payment method.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setViewState('processing');

    try {
      await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 180 : 650));

      if (method === 'wallet_mock' && outcome === 'success') {
        const deducted = deductWalletBalance(payableMinor);
        if (!deducted) {
          setErrorMsg('Insufficient Rahi Wallet balance. Add funds or choose another payment method.');
          setViewState('select');
          setSubmitting(false);
          return;
        }
      }

      const res = await rahiService.processContactUnlockPayment({
        userId: currentUser.id,
        listingId: listing.id,
        method,
        idempotencyKey,
        simulateOutcome: outcome,
      });

      setResultTx(res.transaction);
      addTransactionRef(res.transaction.id);

      if (res.transaction.status === 'succeeded') {
        addUnlockedListing(listing.id);
        await queryClient.invalidateQueries({ queryKey: ['listing-detail', listing.id] });
        await queryClient.invalidateQueries({ queryKey: ['discover'] });
        setRedirectSeconds(10);
        setRedirectPaused(false);
        setViewState('success');
      } else if (res.transaction.status === 'pending') {
        setViewState('pending');
      } else {
        setErrorMsg(res.transaction.failureReason || 'Payment was declined. No amount was deducted.');
        setViewState('failed');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process payment right now.');
      setViewState('failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Processing State
  if (viewState === 'processing') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F5F6F8] px-6 text-center">
        <div className="w-full max-w-sm rounded-[20px] bg-white p-8 shadow-[var(--rahi-shadow-card)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F5F6F8]">
            <SpinnerGap
              className="h-9 w-9 animate-spin"
              style={{ color: serviceTheme.primaryHex }}
              weight="bold"
            />
          </div>
          <h1 className="mt-5 text-[20px] leading-[26px] font-bold text-[#111827]">
            Processing payment
          </h1>
          <p className="mt-2 text-[14px] leading-[20px] text-[#475569]">
            Please wait while we confirm {formattedPayable} via{' '}
            {selectedOption ? OPTION_LABELS[selectedOption] : 'your payment method'}.
          </p>
        </div>
      </div>
    );
  }

  // Subtle White-Dominant (or Dark Slate) Service-Themed Mesh Gradient Success Screen + 10s Countdown
  if (viewState === 'success' && resultTx) {
    const meshBackground = isDarkTheme
      ? [
          'radial-gradient(circle at 50% 20%, rgba(22, 163, 74, 0.14) 0%, transparent 48%)',
          'radial-gradient(circle at 14% 18%, rgba(30, 58, 138, 0.28) 0%, transparent 56%)',
          'linear-gradient(155deg, #0F172A 0%, #111C33 55%, #0F172A 100%)',
        ].join(', ')
      : listing.category === 'food'
        ? [
            'radial-gradient(circle at 50% 20%, rgba(209, 250, 229, 0.55) 0%, transparent 48%)',
            'radial-gradient(circle at 12% 18%, rgba(191, 219, 254, 0.58) 0%, transparent 56%)',
            'radial-gradient(circle at 88% 72%, rgba(219, 234, 254, 0.52) 0%, transparent 58%)',
            'linear-gradient(155deg, #FFFFFF 0%, #F8FAFC 55%, #FFFFFF 100%)',
          ].join(', ')
        : listing.category === 'ride'
          ? [
              'radial-gradient(circle at 50% 20%, rgba(209, 250, 229, 0.50) 0%, transparent 48%)',
              'radial-gradient(circle at 14% 20%, rgba(233, 213, 255, 0.54) 0%, transparent 56%)',
              'radial-gradient(circle at 86% 74%, rgba(243, 232, 255, 0.50) 0%, transparent 58%)',
              'linear-gradient(155deg, #FFFFFF 0%, #FAF8FF 55%, #FFFFFF 100%)',
            ].join(', ')
          : [
              'radial-gradient(circle at 50% 20%, rgba(209, 250, 229, 0.50) 0%, transparent 48%)',
              'radial-gradient(circle at 14% 20%, rgba(251, 207, 232, 0.52) 0%, transparent 56%)',
              'radial-gradient(circle at 86% 74%, rgba(252, 231, 243, 0.48) 0%, transparent 58%)',
              'linear-gradient(155deg, #FFFFFF 0%, #FFF9FB 55%, #FFFFFF 100%)',
            ].join(', ');

    const handleViewContactDetails = () => {
      setRedirectPaused(true);
      navigate(`/app/listings/${listing.id}`, { replace: true });
    };

    return (
      <div
        style={{
          backgroundColor: isDarkTheme ? '#0F172A' : '#FFFFFF',
          backgroundImage: meshBackground,
        }}
        className={cn(
          'relative mx-auto flex min-h-dvh max-w-2xl flex-col justify-between px-4 text-[#111827] dark:text-[#F8FAFC]',
          !reducedMotion && 'rahi-success-mesh',
          isPhoneFrame ? 'pt-6 pb-[36px]' : 'py-8 safe-top safe-bottom',
        )}
      >
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center text-center">
          {/* Custom Rahi Payment Success Lottie Animation (140x140px) */}
          <PaymentSuccessAnimation />

          {/* Amount + Confirmation Fade-Up (completes within ~650ms) */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: reducedMotion ? 0 : 0.24,
              duration: reducedMotion ? 0 : 0.38,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-3 space-y-1.5"
          >
            <p className="text-[32px] leading-[38px] font-bold tracking-[-0.02em] text-[#111827] dark:text-[#F8FAFC] tabular-nums">
              {formattedPayable}
            </p>
            <h1 className="text-[22px] leading-[28px] font-bold text-[#111827] dark:text-[#F8FAFC]">
              Payment Successful
            </h1>
            <p className="text-[15px] leading-[22px] text-[#475569] dark:text-[#94A3B8]">
              Provider contact is now unlocked.
            </p>
          </motion.div>

          {/* Clean Minimal Summary */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: reducedMotion ? 0 : 0.34,
              duration: reducedMotion ? 0 : 0.34,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-6 w-full rounded-[16px] bg-white/90 p-4 text-left shadow-[var(--rahi-shadow-card)] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-4 text-[14px] leading-[20px]">
              <span className="shrink-0 text-[#475569]">Service</span>
              <span className="truncate font-semibold text-[#111827]">{listing.title}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-[14px] leading-[20px]">
              <span className="shrink-0 text-[#475569]">Paid via</span>
              <span className="whitespace-nowrap font-semibold text-[#111827]">
                {selectedOption
                  ? OPTION_LABELS[selectedOption]
                  : resultTx.method.replace('_mock', '').toUpperCase()}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 text-[14px] leading-[20px]">
              <span className="shrink-0 text-[#475569]">Receipt no.</span>
              <span className="whitespace-nowrap font-semibold text-[#111827] tabular-nums">
                {resultTx.receiptNumber}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-[#E5E7EB] pt-2.5 text-[14px] leading-[20px]">
              <span className="shrink-0 text-[#475569]">Provider</span>
              <span className="truncate font-semibold text-[#111827]">{provider.displayName}</span>
            </div>
          </motion.div>

          {/* Live 10-second Auto-Redirect Countdown + Pause Option */}
          <div className="mt-6 space-y-1.5 text-center">
            <p
              aria-live="polite"
              className="text-[14px] leading-[20px] font-medium text-[#475569] tabular-nums"
            >
              {redirectPaused
                ? 'Automatic redirect stopped.'
                : `You will be redirected in ${redirectSeconds} ${redirectSeconds === 1 ? 'second' : 'seconds'}.`}
            </p>
            {!redirectPaused && (
              <button
                type="button"
                onClick={() => setRedirectPaused(true)}
                className="inline-flex min-h-[44px] items-center justify-center px-3 text-[14px] font-semibold text-[#111827] underline-offset-4 hover:underline cursor-pointer"
              >
                Stop auto-redirect
              </button>
            )}
          </div>
        </div>

        {/* Single Primary Button using Active Service Theme */}
        <div className="mx-auto w-full max-w-sm pt-4">
          <Button
            fullWidth
            size="lg"
            style={{ backgroundColor: serviceTheme.primaryHex }}
            onClick={handleViewContactDetails}
            className="min-h-[52px]"
          >
            View Contact Details
          </Button>
        </div>
      </div>
    );
  }

  // Failed State
  if (viewState === 'failed') {
    return (
      <div
        className={cn(
          'mx-auto flex min-h-dvh max-w-2xl flex-col bg-[#F5F6F8] px-4',
          isPhoneFrame ? 'pt-6 pb-[36px]' : 'py-6 safe-top safe-bottom',
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="w-full max-w-sm rounded-[20px] bg-white p-6 shadow-[var(--rahi-shadow-card)]">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
              <WarningCircle className="h-8 w-8" weight="fill" />
            </span>
            <h1 className="mt-4 text-[20px] leading-[26px] font-bold text-[#111827]">
              Payment Failed
            </h1>
            <p className="mt-2 text-[14px] leading-[20px] text-[#475569]">
              {errorMsg || 'Your payment could not be completed. No amount was deducted.'}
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
                  setIdempotencyKey(`tx-checkout-${listing.id}-${Date.now()}`);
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

  // Pending State
  if (viewState === 'pending' && resultTx) {
    return (
      <div
        className={cn(
          'mx-auto flex min-h-dvh max-w-2xl flex-col bg-[#F5F6F8] px-4',
          isPhoneFrame ? 'pt-6 pb-[36px]' : 'py-6 safe-top safe-bottom',
        )}
      >
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="w-full max-w-sm rounded-[20px] bg-white p-6 shadow-[var(--rahi-shadow-card)]">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFFBEB] text-[#D97706]">
              <Clock className="h-8 w-8" weight="fill" />
            </span>
            <h1 className="mt-4 text-[20px] leading-[26px] font-bold text-[#111827]">
              Payment Pending
            </h1>
            <p className="mt-2 text-[14px] leading-[20px] text-[#475569]">
              Confirming status for ref {resultTx.receiptNumber}. You will not be charged twice.
            </p>
            <div className="mt-6 space-y-2.5">
              <Button
                fullWidth
                size="lg"
                style={{ backgroundColor: serviceTheme.primaryHex }}
                onClick={() => void handlePay('success')}
              >
                Check Status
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
    {
      id: 'gpay',
      label: 'Google Pay',
      logo: '/assets/payments/google-pay.svg',
      logoClass: 'h-6 w-14',
    },
    {
      id: 'phonepe',
      label: 'PhonePe',
      logo: '/assets/payments/phonepe.svg',
      logoClass: 'h-6 w-14',
    },
    {
      id: 'paytm',
      label: 'Paytm',
      logo: '/assets/payments/paytm.svg',
      logoClass: 'h-4.5 w-14',
    },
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
      label: 'Rahi Wallet',
      subtitle:
        walletBalanceMinor < payableMinor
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
    <div className="min-h-dvh bg-[var(--rahi-canvas)] pb-32">
      {/* 1. Standardized Header with Back, "Payment" Title & Help */}
      <AppHeader
        variant="internal"
        title="Payment"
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
        {isUnlocked && (
          <div className="rounded-[16px] bg-[#F0FDF4] p-4 space-y-2">
            <p className="text-[15px] font-semibold text-[#15803D]">
              Contact is already unlocked for this listing.
            </p>
            <Button
              size="sm"
              style={{ backgroundColor: serviceTheme.primaryHex }}
              onClick={() => navigate(`/app/listings/${listing.id}`, { replace: true })}
            >
              View Listing & Contact
            </Button>
          </div>
        )}

        {/* 1. Service Summary Card (First) */}
        <section
          aria-label="Payment summary"
          className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-2.5"
        >
          <div className="flex items-center gap-3">
            <img
              src={listing.images[0]}
              alt={listing.title}
              className="h-14 w-14 shrink-0 rounded-[12px] object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[16px] leading-[22px] font-semibold text-[#111827] truncate">
                {listing.title}
              </p>
              <p className="mt-0.5 text-[14px] leading-[20px] text-[#475569]">
                Service price: {servicePriceFormatted}
                {servicePriceSuffix}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[28px] leading-[34px] font-bold text-[#111827]">
                {formattedPayable}
              </p>
            </div>
          </div>

          <p className="border-t border-[#E5E7EB] pt-2.5 text-[14px] leading-[20px] text-[#475569]">
            One-time fee to unlock provider contact.
          </p>
        </section>

        {/* 2. Payment Method Selection Card (Second, right below service summary) */}
        <section aria-label="Payment methods" className="space-y-2.5">
          <h2 className="text-[16px] leading-[22px] font-bold text-[#111827]">
            Payment method
          </h2>

          <div
            role="radiogroup"
            aria-label="Choose a payment method"
            className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]"
          >
            {/* UPI Group Header with Dropdown + Inline GPay/PhonePe/Paytm App Icons */}
            <div>
              <button
                type="button"
                aria-expanded={upiExpanded}
                onClick={() => setUpiExpanded((prev) => !prev)}
                className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC] cursor-pointer"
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
                      <span className="text-[15px] leading-[22px] font-semibold text-[#111827]">
                        UPI
                      </span>
                      <span data-keep-light="true" className="inline-flex items-center gap-2 rounded-full bg-[#F5F6F8] px-2.5 py-1">
                        <img
                          src="/assets/payments/google-pay.svg"
                          alt=""
                          className="h-3.5 w-auto object-contain"
                        />
                        <img
                          src="/assets/payments/phonepe.svg"
                          alt=""
                          className="h-3.5 w-auto object-contain"
                        />
                        <img
                          src="/assets/payments/paytm.svg"
                          alt=""
                          className="h-3 w-auto object-contain"
                        />
                      </span>
                    </div>
                    <p className="mt-0.5 text-[14px] leading-[20px] text-[#475569]">
                      {isUpiChildSelected && selectedOption
                        ? `Selected: ${OPTION_LABELS[selectedOption]}`
                        : 'Google Pay, PhonePe, Paytm & more'}
                    </p>
                  </div>
                </div>

                <CaretDown
                  className={cn(
                    'h-5 w-5 shrink-0 text-[#475569] transition-transform duration-200',
                    upiExpanded && 'rotate-180',
                  )}
                  weight="bold"
                />
              </button>

              {/* Expandable UPI App Options: 3 Square Tap-to-Pay Boxes in a Row (No Radios) */}
              <AnimatePresence initial={false}>
                {upiExpanded && (
                  <motion.div
                    initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden border-t border-[#E5E7EB] bg-[#F8FAFC]"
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
                            disabled={submitting || isUnlocked || listing.status !== 'active'}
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
                              'flex h-[54px] items-center justify-center rounded-[12px] border bg-white px-3 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition-[box-shadow,transform] duration-200 hover:shadow-[0_6px_14px_rgba(15,23,42,0.10)] active:scale-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed',
                              selected ? '' : 'border-[#E5E7EB]',
                            )}
                          >
                            <img
                              src={app.logo}
                              alt={app.label}
                              className={cn('object-contain', app.logoClass)}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Credit/Debit Card, Net Banking & Rahi Wallet */}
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
                    className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="flex w-11 shrink-0 items-center justify-start">
                        {opt.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[15px] leading-[22px] font-medium text-[#111827]">
                          {opt.label}
                        </p>
                        {opt.subtitle && (
                          <p
                            className={cn(
                              'text-[14px] leading-[19px]',
                              isWalletRow && walletBalanceMinor < payableMinor
                                ? 'font-medium text-[#B91C1C]'
                                : 'text-[#475569]',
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

                  {isWalletRow && walletBalanceMinor < payableMinor && (
                    <div className="flex items-center justify-between gap-3 border-t border-[#FEE2E2] bg-[#FEF2F2] px-4 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[14px] leading-[20px] font-medium text-[#B91C1C]">
                          Low balance · Need{' '}
                          {formatCurrencyMinor(payableMinor - walletBalanceMinor, 'INR', language)} more
                        </p>
                        <p className="text-[14px] leading-[20px] text-[#15803D] font-medium">
                          Get 10% extra bonus when you add money
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/app/wallet/add?returnTo=${encodeURIComponent(`/app/checkout/${listing.id}`)}`,
                          )
                        }
                        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-[8px] bg-white px-3 text-[14px] font-semibold text-[#111827] shadow-2xs hover:bg-[#F8FAFC] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" weight="bold" />
                        Add Money
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. Lightweight Inline Coupon Option (No redundant white card) */}
        <section aria-label="Apply coupon" className="border-y border-[#E5E7EB] py-3 space-y-2.5">
          {appliedCoupon ? (
            <div className="flex items-center justify-between text-[14px]">
              <span className="inline-flex items-center gap-2 font-semibold text-[#15803D]">
                <Tag className="h-4.5 w-4.5" weight="fill" />
                {appliedCoupon} applied (-{formattedDiscount})
              </span>
              <button
                type="button"
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponInput('');
                }}
                className="font-semibold text-[#B91C1C] cursor-pointer"
              >
                Remove
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCouponOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-[15px] font-medium text-[#111827] cursor-pointer"
                >
                  <Tag className="h-5 w-5 text-[#475569]" weight="regular" />
                  <span>Have a coupon code?</span>
                  <CaretDown
                    className={cn(
                      'h-4 w-4 text-[#475569] transition-transform',
                      couponOpen && 'rotate-180',
                    )}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCouponInput('RAHI2');
                    setAppliedCoupon('RAHI2');
                    addToast({ title: 'Coupon RAHI2 applied', variant: 'success' });
                  }}
                  className="text-[14px] font-semibold hover:opacity-80 cursor-pointer"
                  style={{ color: serviceTheme.primaryHex }}
                >
                  Apply RAHI2
                </button>
              </div>

              {couponOpen && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Enter coupon code"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="h-11 flex-1 rounded-[10px] border-[1.5px] border-[#D1D5DB] bg-white px-3 text-[15px] text-[#111827] placeholder:text-[#6B7280] focus:border-[#1E3A8A] focus:outline-none"
                  />
                  <Button variant="secondary" size="sm" onClick={handleApplyCoupon} className="h-11 px-4">
                    Apply
                  </Button>
                </div>
              )}
            </>
          )}
        </section>

        {/* 4. Clean Payment Breakdown (Direct typography on #F5F6F8, no excess card wrapper) */}
        <section aria-label="Charges breakdown" className="space-y-2.5 px-0.5 text-[14px]">
          <div className="flex items-center justify-between text-[#475569]">
            <span>Contact unlock fee</span>
            <span className="font-medium text-[#111827]">{formattedBaseFee}</span>
          </div>
          <div className="flex items-center justify-between text-[#475569]">
            <span>Platform fee & taxes (GST)</span>
            <span className="font-medium text-[#15803D]">Included</span>
          </div>
          {appliedCoupon && (
            <div className="flex items-center justify-between text-[#15803D]">
              <span>Coupon ({appliedCoupon})</span>
              <span className="font-semibold">-{formattedDiscount}</span>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2.5">
            <span className="text-[15px] font-semibold text-[#111827]">Total payable</span>
            <span className="text-[18px] font-bold text-[#111827]">{formattedPayable}</span>
          </div>
          <p className="pt-1 text-[14px] leading-[20px] text-[#475569]">
            Demo payment only. No real card details or UPI PINs are collected.
          </p>
        </section>
      </main>

      {/* 6. Sticky Bottom Payment Button (52px high) */}
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 bg-white px-4 pt-3 shadow-[0_-2px_12px_rgba(15,23,42,0.06)]',
          isPhoneFrame ? 'pb-[36px]' : 'pb-3 safe-bottom',
        )}
      >
        <div className="mx-auto max-w-2xl">
          <Button
            fullWidth
            disabled={!canPay || isUnlocked}
            loading={submitting}
            style={
              !canPay || isUnlocked ? undefined : { backgroundColor: serviceTheme.primaryHex }
            }
            className="min-h-[52px] h-[52px] rounded-[12px] text-[16px] font-semibold"
            onClick={() => void handlePay()}
          >
            {isUnlocked ? 'Already Unlocked' : `Pay ${formattedPayable}`}
          </Button>
        </div>
      </div>

      {/* Payment Help Bottom Sheet */}
      <BottomSheet
        open={helpOpen}
        onOpenChange={setHelpOpen}
        title="Payment Help"
        description="Quick answers about contact unlock and refunds"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-[15px] font-semibold text-[#111827]">
              What does {formattedBaseFee} unlock?
            </p>
            <p className="text-[14px] leading-[20px] text-[#475569]">
              It reveals the provider&apos;s phone number, exact neighbourhood address, Call/Share option, and direct Chat.
            </p>
          </div>

          <div className="space-y-1 border-t border-[#E5E7EB] pt-3">
            <p className="text-[15px] font-semibold text-[#111827]">
              Will I be charged twice?
            </p>
            <p className="text-[14px] leading-[20px] text-[#475569]">
              No. Unlocking contact is a one-time fee per listing. Even if a check stays pending, duplicate clicks will not double-charge.
            </p>
          </div>

          <div className="space-y-1 border-t border-[#E5E7EB] pt-3">
            <p className="text-[15px] font-semibold text-[#111827]">
              Need a refund or support?
            </p>
            <p className="text-[14px] leading-[20px] text-[#475569]">
              If a listing is no longer available or unresponsive, you can request a demo refund in Payments &amp; Receipts.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setHelpOpen(false);
                navigate('/app/payments');
              }}
            >
              Receipts &amp; Refunds
            </Button>
            <Button
              style={{ backgroundColor: serviceTheme.primaryHex }}
              onClick={() => {
                setHelpOpen(false);
                navigate('/app/settings');
              }}
            >
              Contact Support
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
