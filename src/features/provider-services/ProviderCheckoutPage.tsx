import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { CaretDown, Clock, CreditCard, Plus, SpinnerGap, Wallet, WarningCircle } from '@phosphor-icons/react';
import type { ListingStatus, PaymentMethod, Transaction } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { PRESET_INDIAN_LOCATIONS } from '@/utils/geo';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { formatCurrencyMinor } from '@/utils/format';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/Overlay';
import { ErrorState, SkeletonLoader } from '@/components/ui/Feedback';
import { PaymentSuccessView } from '@/components/shared/PaymentSuccessView';
import { PROVIDER_PLANS } from './providerPlans';
import { cn } from '@/utils/cn';

type CheckoutOptionId = 'gpay' | 'phonepe' | 'paytm' | 'card' | 'wallet';
type CheckoutViewState = 'select' | 'processing' | 'success' | 'failed' | 'pending';

const OPTION_TO_METHOD: Record<CheckoutOptionId, PaymentMethod> = {
  gpay: 'upi_mock',
  phonepe: 'upi_mock',
  paytm: 'upi_mock',
  card: 'card_mock',
  wallet: 'wallet_mock',
};

const OPTION_LABELS: Record<CheckoutOptionId, string> = {
  gpay: 'Google Pay',
  phonepe: 'PhonePe',
  paytm: 'Paytm',
  card: 'Credit / Debit Card',
  wallet: 'Rahi Wallet',
};

const PRIMARY_BLUE = '#1E3A8A';

interface ProviderCheckoutPageProps {
  exportViewState?: CheckoutViewState;
  exportPublishedStatus?: ListingStatus;
  exportTermsOpen?: boolean;
}

export function ProviderCheckoutPage({
  exportViewState,
  exportPublishedStatus,
  exportTermsOpen = false,
}: ProviderCheckoutPageProps = {}) {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const actionType =
    (searchParams.get('action') as 'publish' | 'renew' | 'paid_edit' | null) ?? 'publish';

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { walletBalanceMinor, qaSimulatedOutcome, addTransactionRef, deductWalletBalance } =
    usePaymentStore();
  const { isPhoneFrame } = useMobileFrame();

  const [selectedOption, setSelectedOption] = useState<CheckoutOptionId>('gpay');
  const [upiExpanded, setUpiExpanded] = useState(true);
  const [termsOpen, setTermsOpen] = useState(exportTermsOpen);
  const [viewState, setViewState] = useState<CheckoutViewState>(exportViewState ?? 'select');
  const [submitting, setSubmitting] = useState(false);
  const [resultTx, setResultTx] = useState<Transaction | null>(() =>
    exportViewState === 'success' || exportViewState === 'failed' || exportViewState === 'pending'
      ? {
          id: 'tx-prv-export',
          userId: 'usr-provider-1',
          listingId: id ?? 'lst-food-1',
          listingTitle: 'Homemade Satvik Lunch Thali',
          category: 'food',
          purpose: 'listing_publish',
          amountMinor: 5000,
          currency: 'INR',
          method: 'upi_mock',
          status: exportViewState === 'success' ? 'succeeded' : exportViewState,
          receiptNumber: 'RHI-PRV-2026',
          createdAt: '2026-12-17T10:00:00.000Z',
          updatedAt: '2026-12-17T10:00:00.000Z',
        }
      : null,
  );
  const [publishedStatus, setPublishedStatus] = useState<ListingStatus>(
    exportPublishedStatus ?? 'active',
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(
    exportViewState === 'failed'
      ? 'Payment declined. No amount was deducted.'
      : exportViewState === 'pending'
        ? 'Waiting for UPI bank confirmation.'
        : null,
  );
  const [idempotencyKey, setIdempotencyKey] = useState(
    () => `tx-prv-${id ?? 'item'}-${Date.now()}`,
  );
  const [redirectSeconds, setRedirectSeconds] = useState(10);
  const [redirectPaused, setRedirectPaused] = useState(false);

  useEffect(() => {
    if (isFigmaExportActive()) return;
    if (viewState !== 'success' || redirectPaused || !id) return;
    if (redirectSeconds <= 0) {
      navigate(`/provider/services/${id}`, { replace: true });
      return;
    }
    const timer = window.setTimeout(() => {
      setRedirectSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [viewState, redirectPaused, redirectSeconds, id, navigate]);

  const query = useQuery({
    queryKey: ['provider-checkout-listing', id, currentUser?.id],
    queryFn: () =>
      id
        ? rahiService.getListingDetail(id, PRESET_INDIAN_LOCATIONS[0]!, currentUser?.id)
        : null,
    enabled: Boolean(id),
  });

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });

  if (query.isLoading) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Payment" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
          <SkeletonLoader className="h-36 rounded-[16px]" />
          <SkeletonLoader className="h-56 rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="min-h-full bg-[#F5F6F8]">
        <AppHeader variant="internal" title="Payment" backTo="/provider/services" />
        <div className="mx-auto max-w-2xl px-4 pt-6">
          <ErrorState
            description="Could not load listing payment details."
            onRetry={() => void query.refetch()}
          />
        </div>
      </div>
    );
  }

  const { listing } = query.data;
  const provider = providerQuery.data;
  const isProviderVerified = Boolean(
    provider &&
      (provider.verificationStatus === 'approved' ||
        provider.categoryVerification[listing.category] === 'approved'),
  );
  const serviceTheme = SERVICE_THEMES[listing.category];
  const plan = PROVIDER_PLANS[listing.category];
  const payableMinor = actionType === 'paid_edit' ? plan.paidEditFeeMinor : plan.priceMinor;
  const formattedPayable = formatCurrencyMinor(payableMinor, 'INR', language);
  const formattedEditFee = formatCurrencyMinor(plan.paidEditFeeMinor, 'INR', language);
  const formattedWallet = formatCurrencyMinor(walletBalanceMinor, 'INR', language);
  const walletSufficient = walletBalanceMinor >= payableMinor;
  const shortfallRupees = Math.max(10, Math.ceil((payableMinor - walletBalanceMinor) / 100));

  const addMoneyReturnUrl = `/provider/wallet/add?returnTo=${encodeURIComponent(
    `/provider/checkout/${listing.id}?action=${actionType}`,
  )}&amount=${shortfallRupees}`;

  const handlePay = async (
    overrideOutcome?: 'success' | 'failed' | 'pending' | 'publish_failed',
    explicitOption?: CheckoutOptionId,
  ) => {
    if (!currentUser || submitting) return;

    const activeOpt = explicitOption ?? selectedOption;
    if (activeOpt === 'wallet' && !walletSufficient) {
      setErrorMsg('Insufficient Rahi Wallet balance. Add money or pick another method.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    setViewState('processing');

    try {
      const outcome = overrideOutcome ?? qaSimulatedOutcome;
      const res = await rahiService.processListingPublishPayment({
        userId: currentUser.id,
        listingId: listing.id,
        method: OPTION_TO_METHOD[activeOpt],
        idempotencyKey,
        amountMinor: payableMinor,
        planAction: actionType,
        simulateOutcome: outcome,
        activateImmediately: true,
      });

      setResultTx(res.transaction);
      setPublishedStatus(res.listing.status);
      addTransactionRef(res.transaction.id);

      if (res.transaction.status === 'succeeded') {
        if (activeOpt === 'wallet') {
          deductWalletBalance(payableMinor);
        }
        await queryClient.invalidateQueries();
        setRedirectSeconds(10);
        setRedirectPaused(false);
        setViewState('success');
      } else if (res.transaction.status === 'pending') {
        setViewState('pending');
      } else {
        setErrorMsg(res.transaction.failureReason || 'Payment failed. Please retry.');
        setViewState('failed');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment error occurred.');
      setViewState('failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (viewState === 'processing') {
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center bg-[#F5F6F8] px-4">
        <div className="w-full max-w-sm rounded-[20px] bg-white p-7 text-center shadow-[var(--rahi-shadow-card)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFF6FF]">
            <SpinnerGap className="h-7 w-7 animate-spin text-[#1E3A8A]" weight="bold" />
          </div>
          <h1 className="mt-4 text-[20px] font-bold text-[#111827]">Processing payment</h1>
          <p className="mt-1.5 text-[14px] text-[#475569]">
            Confirming {formattedPayable} via {OPTION_LABELS[selectedOption]}...
          </p>
        </div>
      </div>
    );
  }

  if (viewState === 'success' && resultTx) {
    const isLive = publishedStatus === 'active';
    const meshBackground = [
      'radial-gradient(circle at 50% 22%, rgba(209, 250, 229, 0.50) 0%, transparent 48%)',
      'radial-gradient(circle at 16% 18%, rgba(219, 234, 254, 0.45) 0%, transparent 56%)',
      'radial-gradient(circle at 86% 78%, rgba(241, 245, 249, 0.70) 0%, transparent 60%)',
      'linear-gradient(155deg, #FFFFFF 0%, #F8FAFC 55%, #FFFFFF 100%)',
    ].join(', ');

    return (
      <PaymentSuccessView
        amountFormatted={formattedPayable}
        heading={isLive ? 'Service is live!' : 'Service submitted'}
        description={
          isLive
            ? 'Your service is now visible to customers on Rahi.'
            : 'Submitted for verification review. It will go live once approved.'
        }
        statusTone={isLive ? 'success' : 'pending'}
        meshBackground={meshBackground}
        reducedMotion={reducedMotion}
        isPhoneFrame={isPhoneFrame}
        serviceSummary={{
          title: listing.title,
          validityLabel: `${plan.validityDays} days`,
          category: listing.category,
          iconColorHex: serviceTheme.primaryHex,
        }}
        redirectSeconds={redirectSeconds}
        totalRedirectSeconds={10}
        redirectPaused={redirectPaused}
        onToggleRedirectPause={() => setRedirectPaused((p) => !p)}
        countdownVariant="progress_pill"
        primaryLabel="View Service"
        primaryColorHex={PRIMARY_BLUE}
        onPrimaryClick={() => {
          setRedirectPaused(true);
          navigate(`/provider/services/${listing.id}`, { replace: true });
        }}
        secondaryLabel="Back to Home"
        onSecondaryClick={() => {
          setRedirectPaused(true);
          navigate('/provider', { replace: true });
        }}
      />
    );
  }

  if (viewState === 'failed' || viewState === 'pending') {
    const isPending = viewState === 'pending';
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center bg-[#F5F6F8] px-4">
        <div className="w-full max-w-sm rounded-[20px] bg-white p-6 text-center shadow-[var(--rahi-shadow-card)]">
          <span
            className={cn(
              'mx-auto flex h-14 w-14 items-center justify-center rounded-full',
              isPending ? 'bg-[#FEF3C7] text-[#D97706]' : 'bg-[#FEF2F2] text-[#DC2626]',
            )}
          >
            {isPending ? <Clock className="h-8 w-8" /> : <WarningCircle className="h-8 w-8" weight="fill" />}
          </span>
          <h1 className="mt-4 text-[20px] font-bold text-[#111827]">
            {isPending ? 'Confirmation Pending' : 'Payment Failed'}
          </h1>
          <p className="mt-2 text-[14px] text-[#475569]">
            {errorMsg ||
              'Bank authorisation did not complete. Your listing draft remains saved safely without duplicate charges.'}
          </p>
          <div className="mt-6 space-y-2.5">
            <Button
              fullWidth
              size="lg"
              style={{ backgroundColor: PRIMARY_BLUE, color: '#FFFFFF' }}
              onClick={() => {
                setIdempotencyKey(`tx-prv-retry-${listing.id}-${Date.now()}`);
                void handlePay('success');
              }}
            >
              Retry {formattedPayable}
            </Button>
            <Button
              fullWidth
              variant="secondary"
              onClick={() => {
                setErrorMsg(null);
                setViewState('select');
              }}
            >
              Change Payment Method
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const upiApps = [
    { id: 'gpay' as const, label: 'Google Pay', logo: '/assets/payments/google-pay.svg', cls: 'h-6 w-14' },
    { id: 'phonepe' as const, label: 'PhonePe', logo: '/assets/payments/phonepe.svg', cls: 'h-6 w-14' },
    { id: 'paytm' as const, label: 'Paytm', logo: '/assets/payments/paytm.svg', cls: 'h-5 w-14' },
  ];

  const isUpiSelected =
    selectedOption === 'gpay' || selectedOption === 'phonepe' || selectedOption === 'paytm';

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-32">
      <AppHeader
        variant="internal"
        title="Payment"
        backTo={`/provider/services/${listing.id}/preview`}
      />

      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        {!isProviderVerified && (
          <div className="rounded-[16px] border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-2.5 text-[#92400E]">
            <p className="text-[15px] font-semibold">Identity verification required to publish</p>
            <p className="text-[13.5px] leading-[20px]">
              Your service draft is safely saved. Complete identity verification before paying or going live.
            </p>
            <Link
              to="/provider/register?step=2"
              className="inline-flex min-h-[40px] items-center rounded-[10px] bg-[#1E3A8A] px-4 text-[13.5px] font-semibold text-white hover:bg-[#1E40AF]"
            >
              Complete Identity Verification
            </Link>
          </div>
        )}

        {/* Compact Payment Summary */}
        <section
          aria-label="Payment summary"
          className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3.5"
        >
          <div className="flex items-center gap-3.5">
            <img
              src={listing.images[0]}
              alt={listing.title}
              className="h-12 w-12 shrink-0 rounded-[12px] object-cover bg-[#F1F5F9]"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-semibold text-[#111827]">{listing.title}</p>
              <p className="text-[14px] text-[#475569]">
                Valid for {plan.validityDays} days
              </p>
            </div>
          </div>

          <div className="h-px bg-[#F1F5F9]" />

          <div className="space-y-2 text-[14px]">
            <div className="flex items-center justify-between text-[#475569]">
              <span>{actionType === 'paid_edit' ? 'Major edit fee' : 'Listing fee'}</span>
              <span className="font-medium text-[#111827] tabular-nums">{formattedPayable}</span>
            </div>
            <div className="flex items-center justify-between text-[15px] font-semibold text-[#111827]">
              <span>Total payable</span>
              <span className="tabular-nums">{formattedPayable}</span>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              className="text-[14px] font-medium text-[#1E3A8A] hover:underline cursor-pointer"
            >
              Listing Terms
            </button>
          </div>
        </section>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-[12px] bg-[#FEE2E2] p-3.5 text-[14px] font-medium text-[#991B1B]"
          >
            {errorMsg}
          </div>
        )}

        {/* Payment Methods (Customer-Consistent Selector) */}
        <section aria-label="Payment methods" className="space-y-2.5">
          <h2 className="px-1 text-[16px] font-bold text-[#111827]">Select payment method</h2>

          <div
            role="radiogroup"
            aria-label="Choose a payment method"
            className="divide-y divide-[#F1F5F9] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]"
          >
            {/* UPI Apps */}
            <div>
              <button
                type="button"
                aria-expanded={upiExpanded}
                onClick={() => setUpiExpanded((v) => !v)}
                className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#F8FAFC] cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <span data-keep-light="true" className="inline-flex rounded-[8px] bg-[#F8FAFC] px-2 py-1">
                    <img
                      src="/assets/payments/upi.svg"
                      alt="UPI"
                      className="h-4.5 w-11 shrink-0 object-contain object-left"
                    />
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-[#111827]">UPI</p>
                    <p className="text-[14px] text-[#475569]">
                      {isUpiSelected
                        ? `Selected: ${OPTION_LABELS[selectedOption]}`
                        : 'Google Pay, PhonePe, Paytm'}
                    </p>
                  </div>
                </div>
                <CaretDown
                  className={cn(
                    'h-5 w-5 text-[#475569] transition-transform',
                    upiExpanded && 'rotate-180',
                  )}
                />
              </button>

              <AnimatePresence initial={false}>
                {upiExpanded && (
                  <motion.div
                    initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
                    className="overflow-hidden border-t border-[#F1F5F9] bg-[#F8FAFC]"
                  >
                    <div className="grid grid-cols-3 gap-2.5 p-3">
                      {upiApps.map((app) => {
                        const selected = selectedOption === app.id;
                        return (
                          <button
                            key={app.id}
                            type="button"
                            data-keep-light="true"
                            role="radio"
                            aria-checked={selected}
                            aria-label={app.label}
                            onClick={() => {
                              setSelectedOption(app.id);
                              setErrorMsg(null);
                            }}
                            style={
                              selected
                                ? {
                                    borderColor: PRIMARY_BLUE,
                                    boxShadow: `0 0 0 1px ${PRIMARY_BLUE}`,
                                  }
                                : undefined
                            }
                            className={cn(
                              'flex h-[54px] items-center justify-center rounded-[12px] border bg-white px-2 transition-shadow cursor-pointer',
                              !selected && 'border-[#E5E7EB]',
                            )}
                          >
                            <img src={app.logo} alt={app.label} className={cn('object-contain', app.cls)} />
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Credit / Debit Card */}
            <button
              type="button"
              role="radio"
              aria-checked={selectedOption === 'card'}
              onClick={() => {
                setSelectedOption('card');
                setErrorMsg(null);
              }}
              className="flex min-h-[58px] w-full items-center justify-between px-4 py-3 text-left hover:bg-[#F8FAFC] cursor-pointer"
            >
              <span className="flex items-center gap-3.5 text-[15px] font-medium text-[#111827]">
                <span className="flex w-11 shrink-0 items-center justify-start">
                  <CreditCard size={22} className="text-[#374151]" />
                </span>
                Credit / Debit Card
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                  selectedOption === 'card' ? 'border-[#1E3A8A]' : 'border-[#9CA3AF]',
                )}
              >
                {selectedOption === 'card' && (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1E3A8A]" />
                )}
              </span>
            </button>

            {/* Rahi Wallet */}
            <div className="px-4 py-3.5 space-y-2.5">
              <button
                type="button"
                role="radio"
                aria-checked={selectedOption === 'wallet'}
                onClick={() => {
                  setSelectedOption('wallet');
                  setErrorMsg(null);
                }}
                className="flex w-full items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex w-11 shrink-0 items-center justify-start">
                    <Wallet size={22} className="text-[#1E3A8A]" />
                  </span>
                  <div>
                    <p className="text-[15px] font-medium text-[#111827]">Rahi Wallet</p>
                    <p
                      className={cn(
                        'text-[14px] font-medium tabular-nums',
                        walletSufficient ? 'text-[#15803D]' : 'text-[#B91C1C]',
                      )}
                    >
                      Balance: {formattedWallet}
                      {!walletSufficient && ' · Low balance'}
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                    selectedOption === 'wallet' ? 'border-[#1E3A8A]' : 'border-[#9CA3AF]',
                  )}
                >
                  {selectedOption === 'wallet' && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#1E3A8A]" />
                  )}
                </span>
              </button>

              {!walletSufficient && (
                <div className="flex items-center justify-between rounded-[12px] bg-[#EFF6FF] px-3 py-2 text-[14px]">
                  <span className="font-medium text-[#1E3A8A]">
                    Add money & get 10% extra
                  </span>
                  <Link
                    to={addMoneyReturnUrl}
                    className="inline-flex items-center gap-1 rounded-[8px] bg-[#1E3A8A] px-2.5 py-1 font-semibold text-white"
                  >
                    <Plus size={12} />
                    Add ₹{shortfallRupees}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        <p className="px-1 text-[14px] text-[#374151]">
          Simulated prototype payment. No real money is charged.
        </p>
      </div>

      {/* Fixed Bottom Payment Button */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E5E7EB] bg-white px-4 py-3 safe-bottom">
        <div className="mx-auto max-w-2xl">
          <Button
            fullWidth
            size="lg"
            loading={submitting}
            disabled={!isProviderVerified || (selectedOption === 'wallet' && !walletSufficient)}
            style={{ backgroundColor: PRIMARY_BLUE, color: '#FFFFFF' }}
            onClick={() => void handlePay()}
            className="min-h-[52px]"
          >
            Pay {formattedPayable}
          </Button>
        </div>
      </div>

      {/* Listing Terms Sheet */}
      <BottomSheet open={termsOpen} onOpenChange={setTermsOpen} title="Listing Terms">
        <div className="space-y-3 text-[14px] leading-[21px] text-[#374151]">
          <div>
            <p className="font-semibold text-[#111827]">Validity</p>
            <p className="text-[#475569]">
              Your listing stays active for {plan.validityDays} days from publication.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#111827]">Free updates</p>
            <p className="text-[#475569]">{plan.freeEditsNote}</p>
          </div>
          <div>
            <p className="font-semibold text-[#111827]">Major edits ({formattedEditFee})</p>
            <p className="text-[#475569]">{plan.paidEditsNote}</p>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
