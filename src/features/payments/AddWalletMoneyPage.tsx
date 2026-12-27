import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  CreditCard,
  Gift,
  SpinnerGap,
  Wallet,
} from '@phosphor-icons/react';
import { AppHeader } from '@/components/navigation/AppHeader';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { PaymentSuccessAnimation } from '@/components/shared/PaymentSuccessAnimation';
import { Button } from '@/components/ui/Button';
import { formatCurrencyMinor } from '@/utils/format';
import { cn } from '@/utils/cn';

type TopUpMethod = 'gpay' | 'phonepe' | 'paytm' | 'other_upi' | 'card';

const PRESET_AMOUNTS_RUPEES = [50, 100, 200, 500];

export function AddWalletMoneyPage({ exportSuccess = false }: { exportSuccess?: boolean } = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');
  const presetAmountParam = searchParams.get('amount');

  const language = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { walletBalanceMinor, addWalletFunds } = usePaymentStore();
  const addToast = useUIStore((s) => s.addToast);
  const { isPhoneFrame } = useMobileFrame();
  void isPhoneFrame;

  const [amountInput, setAmountInput] = useState(
    presetAmountParam && Number(presetAmountParam) >= 10 ? presetAmountParam : '100',
  );
  const [selectedUpi, setSelectedUpi] = useState<TopUpMethod>('gpay');
  const [submitting, setSubmitting] = useState(false);
  const [successDetails, setSuccessDetails] = useState<{
    paidMinor: number;
    bonusMinor: number;
    creditedMinor: number;
    methodLabel: string;
  } | null>(() =>
    exportSuccess
      ? {
          paidMinor: 10000,
          bonusMinor: 1000,
          creditedMinor: 11000,
          methodLabel: 'Google Pay',
        }
      : null,
  );

  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) window.clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const parsedRupees = Math.max(0, Math.floor(Number(amountInput) || 0));
  const clampedValid = parsedRupees >= 10 && parsedRupees <= 5000;
  const paidMinor = parsedRupees * 100;
  const bonusMinor = Math.round(paidMinor * 0.1);
  const creditedMinor = paidMinor + bonusMinor;

  const formattedCurrentBalance = formatCurrencyMinor(walletBalanceMinor, 'INR', language);
  const formattedPaid = formatCurrencyMinor(paidMinor, 'INR', language);
  const formattedBonus = formatCurrencyMinor(bonusMinor, 'INR', language);
  const formattedCredited = formatCurrencyMinor(creditedMinor, 'INR', language);

  const methodLabels: Record<TopUpMethod, string> = {
    gpay: 'Google Pay',
    phonepe: 'PhonePe',
    paytm: 'Paytm',
    other_upi: 'UPI App',
    card: 'Card',
  };

  const goBackAfterAdd = () => {
    if (redirectTimerRef.current) window.clearTimeout(redirectTimerRef.current);
    if (returnTo && returnTo.startsWith('/')) {
      navigate(returnTo, { replace: true });
    } else {
      navigate(-1);
    }
  };

  const handleAddMoney = async (overrideMethod?: TopUpMethod) => {
    if (!clampedValid || submitting) return;
    const activeMethod = overrideMethod ?? selectedUpi;
    if (overrideMethod) setSelectedUpi(overrideMethod);

    setSubmitting(true);
    await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 160 : 600));

    addWalletFunds(creditedMinor);
    addToast({
      title: `${formattedCredited} added to Raahi Wallet`,
      description: `Includes ${formattedBonus} (10% extra bonus)`,
      variant: 'success',
    });

    setSubmitting(false);
    setSuccessDetails({
      paidMinor,
      bonusMinor,
      creditedMinor,
      methodLabel: methodLabels[activeMethod],
    });

    redirectTimerRef.current = window.setTimeout(() => {
      if (returnTo && returnTo.startsWith('/')) {
        navigate(returnTo, { replace: true });
      } else {
        navigate(`${basePrefix}/payments`, { replace: true });
      }
    }, 2200);
  };

  if (successDetails) {
    return (
      <motion.div
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.28 }}
        style={{
          backgroundColor: '#1E3A8A',
          backgroundImage: 'radial-gradient(circle at 50% 18%, rgba(6, 182, 212, 0.24) 0%, transparent 58%)',
        }}
        className={cn(
          'mx-auto flex min-h-dvh max-w-2xl flex-col justify-between px-5 text-white',
          isPhoneFrame ? 'pt-6 pb-[36px]' : 'py-8 safe-top safe-bottom',
        )}
      >
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center text-center">
          <PaymentSuccessAnimation />

          <p className="mt-3 text-[30px] leading-[36px] font-bold text-white tabular-nums">
            +{formatCurrencyMinor(successDetails.creditedMinor, 'INR', language)}
          </p>
          <h1 className="mt-1 text-[22px] leading-[28px] font-bold text-white">
            Added to Raahi Wallet
          </h1>
          <p className="mt-1.5 text-[15px] leading-[22px] text-white/85">
            New balance: {formatCurrencyMinor(walletBalanceMinor, 'INR', language)}
          </p>

          <div className="mt-6 w-full rounded-[16px] border border-white/15 bg-white/12 p-4 text-left backdrop-blur-md space-y-2.5 text-[14px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-white/80 whitespace-nowrap">Amount paid</span>
              <span className="font-semibold text-white tabular-nums">
                {formatCurrencyMinor(successDetails.paidMinor, 'INR', language)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-white/80 whitespace-nowrap">10% Extra bonus</span>
              <span className="font-semibold text-[#86EFAC] tabular-nums">
                +{formatCurrencyMinor(successDetails.bonusMinor, 'INR', language)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-white/15 pt-2">
              <span className="text-white/80 whitespace-nowrap">Paid via</span>
              <span className="font-semibold text-white">{successDetails.methodLabel}</span>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 text-[14px] font-medium text-white/85">
            <SpinnerGap className="h-4 w-4 animate-spin text-white" />
            <span>Returning automatically…</span>
          </div>
        </div>

        <div className="mx-auto w-full max-w-sm pt-4">
          <button
            type="button"
            onClick={goBackAfterAdd}
            className="w-full min-h-[48px] rounded-[12px] bg-white px-4 text-[15px] font-bold text-[#1E3A8A] shadow-sm transition-opacity hover:opacity-95 cursor-pointer"
          >
            Continue
          </button>
        </div>
      </motion.div>
    );
  }

  const upiTiles: Array<{ id: TopUpMethod; label: string; logo: string; logoClass: string }> = [
    { id: 'gpay', label: 'Google Pay', logo: '/assets/payments/google-pay.svg', logoClass: 'h-6 w-14' },
    { id: 'phonepe', label: 'PhonePe', logo: '/assets/payments/phonepe.svg', logoClass: 'h-6 w-14' },
    { id: 'paytm', label: 'Paytm', logo: '/assets/payments/paytm.svg', logoClass: 'h-4.5 w-14' },
  ];

  return (
    <div className="min-h-dvh bg-[var(--rahi-canvas)] pb-32">
      {/* Standardized Header */}
      <AppHeader variant="internal" title="Add Money" />

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-3.5">
        {/* Current Wallet Balance + 10% Extra Bonus Offer Card */}
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#EFF6FF] text-[#1E3A8A]">
                <Wallet className="h-6 w-6" weight="fill" />
              </span>
              <div>
                <p className="text-[14px] font-medium text-[#475569]">Raahi Wallet balance</p>
                <p className="text-[22px] leading-[28px] font-bold text-[#111827] tabular-nums">
                  {formattedCurrentBalance}
                </p>
              </div>
            </div>
            {walletBalanceMinor < 900 && (
              <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-[14px] font-semibold text-[#B91C1C]">
                Low balance
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 rounded-[12px] bg-[#F0FDF4] px-3.5 py-2.5 text-[14px] font-medium text-[#15803D]">
            <Gift className="h-5 w-5 shrink-0" weight="fill" />
            <span>Get 10% extra bonus on every wallet top-up</span>
          </div>
        </section>

        {/* Enter Amount + Presets */}
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3.5">
          <div>
            <label htmlFor="wallet-amount-input" className="block text-[14px] font-semibold text-[#111827]">
              Enter amount (₹10 – ₹5,000)
            </label>
            <div className="mt-2 flex h-[54px] items-center gap-2 rounded-[12px] border-[1.5px] border-[#D1D5DB] bg-white px-4 focus-within:border-[#1E3A8A] focus-within:ring-2 focus-within:ring-[#1E3A8A]/15">
              <span className="text-[22px] font-bold text-[#111827]">₹</span>
              <input
                id="wallet-amount-input"
                type="number"
                inputMode="numeric"
                min={10}
                max={5000}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full bg-transparent text-[22px] font-bold text-[#111827] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {PRESET_AMOUNTS_RUPEES.map((amt) => {
              const active = parsedRupees === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmountInput(String(amt))}
                  className={cn(
                    'min-h-[40px] rounded-[10px] border text-[14px] font-semibold transition-colors cursor-pointer',
                    active
                      ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'border-[#E5E7EB] bg-[#F8FAFC] text-[#111827] hover:bg-white',
                  )}
                >
                  ₹{amt}
                </button>
              );
            })}
          </div>

          {clampedValid ? (
            <div className="space-y-1.5 border-t border-[#E5E7EB] pt-3 text-[14px]">
              <div className="flex items-center justify-between text-[#475569]">
                <span>You pay</span>
                <span className="font-medium text-[#111827] tabular-nums">{formattedPaid}</span>
              </div>
              <div className="flex items-center justify-between text-[#15803D]">
                <span>10% Extra wallet bonus</span>
                <span className="font-semibold tabular-nums">+{formattedBonus}</span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[15px] font-semibold text-[#111827]">Total added to wallet</span>
                <span className="text-[18px] font-bold text-[#111827] tabular-nums">{formattedCredited}</span>
              </div>
            </div>
          ) : (
            <p className="text-[14px] font-medium text-[#B91C1C]">
              Please enter an amount between ₹10 and ₹5,000.
            </p>
          )}
        </section>

        {/* UPI Payment Option */}
        <section className="space-y-2.5">
          <h2 className="text-[16px] leading-[22px] font-bold text-[#111827]">
            Pay using UPI
          </h2>

          <div className="overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]">
            <div className="grid grid-cols-3 gap-2.5 p-3">
              {upiTiles.map((app) => {
                const selected = selectedUpi === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    aria-label={`Add money with ${app.label}`}
                    disabled={!clampedValid || submitting}
                    onClick={() => {
                      setSelectedUpi(app.id);
                      void handleAddMoney(app.id);
                    }}
                    className={cn(
                      'flex h-[54px] items-center justify-center rounded-[12px] border bg-white px-3 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition-[box-shadow,transform] duration-200 hover:shadow-[0_6px_14px_rgba(15,23,42,0.10)] active:scale-95 cursor-pointer disabled:opacity-50',
                      selected ? 'border-[#1E3A8A] ring-1 ring-[#1E3A8A]' : 'border-[#E5E7EB]',
                    )}
                  >
                    <img src={app.logo} alt={app.label} className={cn('object-contain', app.logoClass)} />
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-[#E5E7EB] border-t border-[#E5E7EB]">
              <button
                type="button"
                onClick={() => setSelectedUpi('other_upi')}
                className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[#F8FAFC] cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/payments/upi.svg"
                    alt="UPI"
                    className="h-4 w-11 object-contain object-left"
                  />
                  <span className="text-[15px] font-medium text-[#111827]">Other UPI ID / App</span>
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                    selectedUpi === 'other_upi' ? 'border-[#1E3A8A]' : 'border-[#9CA3AF]',
                  )}
                >
                  {selectedUpi === 'other_upi' && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#1E3A8A]" />
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedUpi('card')}
                className="flex min-h-[54px] w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[#F8FAFC] cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="flex w-11 items-center justify-start">
                    <CreditCard className="h-6 w-6 text-[#374151]" />
                  </span>
                  <span className="text-[15px] font-medium text-[#111827]">Credit / Debit Card</span>
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                    selectedUpi === 'card' ? 'border-[#1E3A8A]' : 'border-[#9CA3AF]',
                  )}
                >
                  {selectedUpi === 'card' && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#1E3A8A]" />
                  )}
                </span>
              </button>
            </div>
          </div>
        </section>

        <p className="px-0.5 text-[14px] leading-[20px] text-[#475569]">
          Demo top-up only. No real bank transfer or UPI PIN is required.
        </p>
      </main>

      {/* Sticky Bottom Add Money Button */}
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 bg-white px-4 pt-3 shadow-[0_-2px_12px_rgba(15,23,42,0.06)]',
          isPhoneFrame ? 'pb-[36px]' : 'pb-3 safe-bottom',
        )}
      >
        <div className="mx-auto max-w-2xl">
          <Button
            fullWidth
            disabled={!clampedValid || submitting}
            loading={submitting}
            className="min-h-[52px] h-[52px] rounded-[12px] text-[16px] font-semibold"
            onClick={() => void handleAddMoney()}
          >
            {clampedValid ? `Pay ${formattedPaid} · Get ${formattedCredited}` : 'Enter valid amount'}
          </Button>
        </div>
      </div>
    </div>
  );
}
