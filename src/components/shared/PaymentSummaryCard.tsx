import { useState } from 'react';
import {
  ChatCircleText,
  Clock,
  CreditCard,
  PhoneCall,
  Plus,
  Wallet,
  WarningCircle,
} from '@phosphor-icons/react';
import type { PaymentMethod, PaymentPurpose, Transaction } from '@/types/domain';
import { formatCurrencyMinor } from '@/utils/format';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { LottieAnimation } from '@/components/shared/LottieAnimation';
import paymentSuccessAnim from '@/assets/animations/password-reset-success.json';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

interface PaymentFlowModalContentProps {
  purpose: PaymentPurpose;
  listingTitle: string;
  amountMinor: number;
  isSubmitting: boolean;
  resultTx: Transaction | null;
  errorMessage: string | null;
  unlockedProviderInfo?: {
    name: string;
    phone: string;
    address?: string;
  };
  onConfirm: (params: {
    method: PaymentMethod;
    simulateOutcome: 'success' | 'failed' | 'pending';
  }) => void;
  onClose: () => void;
  onSuccessContinue?: () => void;
  onCallProvider?: () => void;
}

type CardOptionId = 'gpay' | 'phonepe' | 'paytm' | 'card' | 'wallet';

export function PaymentSummaryCard({
  purpose,
  listingTitle,
  amountMinor,
  isSubmitting,
  resultTx,
  errorMessage,
  unlockedProviderInfo,
  onConfirm,
  onClose,
  onSuccessContinue,
  onCallProvider,
}: PaymentFlowModalContentProps) {
  const language = usePreferencesStore((s) => s.language);
  const { walletBalanceMinor, qaSimulatedOutcome, addWalletFunds } = usePaymentStore();

  const [selectedOption, setSelectedOption] = useState<CardOptionId>('gpay');

  const method: PaymentMethod =
    selectedOption === 'card'
      ? 'card_mock'
      : selectedOption === 'wallet'
        ? 'wallet_mock'
        : 'upi_mock';

  const formattedAmount = formatCurrencyMinor(amountMinor, 'INR', language);
  const formattedWalletBalance = formatCurrencyMinor(walletBalanceMinor, 'INR', language);
  const insufficientWallet = selectedOption === 'wallet' && walletBalanceMinor < amountMinor;

  if (resultTx && resultTx.status === 'succeeded') {
    return (
      <div className="flex flex-col items-center text-center gap-3 py-1">
        <LottieAnimation
          animationData={paymentSuccessAnim}
          loop={false}
          className="h-24 w-24"
        />

        <div className="space-y-1">
          <h3 className="type-h3 text-[var(--rahi-fg)]">
            {purpose === 'booking_payment' ? 'Booking Confirmed!' : 'Publishing Payment Confirmed'}
          </h3>
          <p className="type-caption text-[var(--rahi-fg-muted)]">
            Receipt <strong className="text-[var(--rahi-fg)]">{resultTx.receiptNumber}</strong> ·{' '}
            {formattedAmount}
          </p>
        </div>

        {purpose === 'booking_payment' && unlockedProviderInfo && (
          <div className="w-full rounded-[14px] bg-[var(--rahi-success-tint)] p-3.5 text-left space-y-1.5">
            <p className="text-[14px] font-semibold text-[var(--rahi-success-fg)]">
              Provider Contact Revealed
            </p>
            <p className="text-[15px] font-bold text-[var(--rahi-fg)]">{unlockedProviderInfo.name}</p>
            <p className="text-[14px] font-semibold text-[var(--rahi-fg)]">
              +91 {unlockedProviderInfo.phone}
            </p>
            {unlockedProviderInfo.address && (
              <p className="type-caption text-[var(--rahi-fg-muted)]">
                {unlockedProviderInfo.address}
              </p>
            )}
          </div>
        )}

        {purpose === 'booking_payment' ? (
          <div className="grid w-full grid-cols-2 gap-2.5 pt-1">
            {onCallProvider && (
              <Button variant="secondary" fullWidth onClick={onCallProvider}>
                <PhoneCall className="h-4 w-4" />
                Call Now
              </Button>
            )}
            <Button
              fullWidth
              className={!onCallProvider ? 'col-span-2' : undefined}
              onClick={onSuccessContinue ?? onClose}
            >
              <ChatCircleText className="h-4 w-4" />
              Chat Now
            </Button>
          </div>
        ) : (
          <Button fullWidth onClick={onSuccessContinue ?? onClose}>
            Continue
          </Button>
        )}
      </div>
    );
  }

  if (resultTx && resultTx.status === 'pending') {
    return (
      <div className="flex flex-col items-center text-center gap-3 py-2">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--rahi-amber-tint)] text-[var(--rahi-amber-fg)]">
          <Clock className="h-8 w-8" weight="fill" />
        </span>
        <h3 className="type-h3 text-[var(--rahi-fg)]">Payment Pending</h3>
        <p className="type-body text-[var(--rahi-fg-muted)]">
          Confirming ref {resultTx.receiptNumber}. You will not be charged twice.
        </p>
        <div className="flex w-full gap-2">
          <Button variant="secondary" fullWidth onClick={onClose}>
            Close
          </Button>
          <Button
            fullWidth
            onClick={() => onConfirm({ method, simulateOutcome: 'success' })}
          >
            Check Status
          </Button>
        </div>
      </div>
    );
  }

  const options: Array<{
    id: CardOptionId;
    label: string;
    subtitle?: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'gpay',
      label: 'Google Pay',
      icon: (
        <img
          src="/assets/payments/google-pay.svg"
          alt="Google Pay"
          className="h-5 w-11 object-contain object-left"
        />
      ),
    },
    {
      id: 'phonepe',
      label: 'PhonePe',
      icon: (
        <img
          src="/assets/payments/phonepe.svg"
          alt="PhonePe"
          className="h-5 w-11 object-contain object-left"
        />
      ),
    },
    {
      id: 'paytm',
      label: 'Paytm',
      icon: (
        <img
          src="/assets/payments/paytm.svg"
          alt="Paytm"
          className="h-4 w-11 object-contain object-left"
        />
      ),
    },
    {
      id: 'card',
      label: 'Credit / Debit Card',
      icon: <CreditCard className="h-5 w-5 text-[#374151]" />,
    },
    {
      id: 'wallet',
      label: 'Raahi Wallet',
      subtitle: `Balance: ${formattedWalletBalance}`,
      icon: <Wallet className="h-5 w-5 text-[#374151]" />,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[14px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[16px] font-semibold text-[#111827]">{listingTitle}</p>
            <p className="mt-1 text-[14px] text-[#475569]">
              {purpose === 'booking_payment'
                ? 'Secure booking checkout including Raahi platform fee.'
                : 'One-time fee to submit your verified listing.'}
            </p>
          </div>
          <span className="text-[28px] leading-[34px] font-bold text-[#111827] shrink-0">
            {formattedAmount}
          </span>
        </div>
      </div>

      {(errorMessage || resultTx?.status === 'failed') && (
        <div role="alert" className="flex items-start gap-2 rounded-[12px] bg-[#FEF2F2] p-3 text-[#B91C1C]">
          <WarningCircle className="h-5 w-5 shrink-0 mt-0.5" weight="fill" />
          <div className="text-[14px]">
            <p className="font-semibold">Payment Failed</p>
            <p>{errorMessage || resultTx?.failureReason}</p>
          </div>
        </div>
      )}

      <div
        role="radiogroup"
        aria-label="Payment method"
        className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[14px] bg-white shadow-[var(--rahi-shadow-card)]"
      >
        {options.map((opt) => {
          const selected = selectedOption === opt.id;
          return (
            <div key={opt.id}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setSelectedOption(opt.id)}
                className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#F8FAFC] cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="flex w-11 shrink-0 items-center justify-start">{opt.icon}</span>
                  <div>
                    <p className="text-[15px] font-medium text-[#111827]">{opt.label}</p>
                    {opt.subtitle && (
                      <p className="text-[14px] text-[#475569]">{opt.subtitle}</p>
                    )}
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                    selected ? 'border-[#1E3A8A]' : 'border-[#9CA3AF]',
                  )}
                >
                  {selected && <span className="h-2.5 w-2.5 rounded-full bg-[#1E3A8A]" />}
                </span>
              </button>

              {opt.id === 'wallet' && selected && insufficientWallet && (
                <div className="flex items-center justify-between gap-2 bg-[#FEF2F2] px-4 py-2 text-[14px] text-[#B91C1C]">
                  <span>Insufficient balance</span>
                  <button
                    type="button"
                    onClick={() => addWalletFunds(10000)}
                    className="inline-flex items-center gap-1 rounded-[8px] bg-white px-2.5 py-1 text-[14px] font-semibold text-[#111827] shadow-2xs cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" weight="bold" />
                    Add ₹100
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[14px] text-[#475569]">
        Demo payment only. No real card details or UPI PINs are collected.
      </p>

      <div className="flex gap-2.5">
        <Button variant="secondary" fullWidth onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          fullWidth
          loading={isSubmitting}
          disabled={insufficientWallet}
          className="min-h-[52px]"
          onClick={() =>
            onConfirm({
              method,
              simulateOutcome: qaSimulatedOutcome,
            })
          }
        >
          Pay {formattedAmount}
        </Button>
      </div>
    </div>
  );
}
