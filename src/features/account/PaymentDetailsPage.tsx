import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, CreditCard, RotateCcw, Wallet, XCircle } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { AccountPageHeader } from './AccountPageHeader';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Overlay';
import { TextAreaField } from '@/components/ui/Input';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

export function PaymentDetailsPage({ exportRefundOpen = false }: { exportRefundOpen?: boolean } = {}) {
  const { txId } = useParams<{ txId: string }>();
  const location = useLocation();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [refundOpen, setRefundOpen] = useState(exportRefundOpen);
  const [refundReason, setRefundReason] = useState('');

  const txQuery = useQuery({
    queryKey: ['transactions', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listUserTransactions(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const tx = (txQuery.data ?? []).find((item) => item.id === txId) ?? null;

  const handleRequestRefund = async () => {
    if (!tx || refundReason.trim().length < 5) return;
    await rahiService.requestRefund(tx.id, refundReason.trim());
    await queryClient.invalidateQueries({ queryKey: ['transactions', currentUser?.id] });
    setRefundOpen(false);
    setRefundReason('');
    addToast({ title: 'Refund request submitted', variant: 'success' });
  };

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AccountPageHeader title="Payment Details" />

      <div className="mx-auto max-w-2xl px-4 pt-5 space-y-5">
        {txQuery.isLoading ? (
          <SkeletonLoader className="h-60 rounded-[16px]" />
        ) : !tx ? (
          <div className="rounded-[16px] bg-white p-6 text-center shadow-[var(--rahi-shadow-card)] space-y-3">
            <p className="text-[16px] font-semibold text-[#111827]">Transaction not found</p>
            <Link
              to={`${basePrefix}/payments`}
              className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] px-4 text-[14px] font-semibold text-white hover:opacity-95"
            >
              Back to Payment History
            </Link>
          </div>
        ) : (
          <>
            {/* Status & Amount */}
            <section className="flex flex-col items-center rounded-[16px] bg-white p-6 text-center shadow-[var(--rahi-shadow-card)]">
              <span
                className={cn(
                  'flex h-14 w-14 items-center justify-center rounded-full',
                  tx.status === 'succeeded'
                    ? 'bg-[#ECFDF5] text-[#15803D]'
                    : tx.status === 'failed'
                      ? 'bg-[#FEF2F2] text-[#DC2626]'
                      : 'bg-[#FFFBEB] text-[#D97706]',
                )}
              >
                {tx.status === 'succeeded' ? (
                  <CheckCircle2 size={28} strokeWidth={2} />
                ) : tx.status === 'failed' ? (
                  <XCircle size={28} strokeWidth={2} />
                ) : (
                  <Clock size={28} strokeWidth={2} />
                )}
              </span>

              <p className="mt-3 text-[32px] leading-[38px] font-bold text-[#111827] tabular-nums">
                {formatCurrencyMinor(tx.amountMinor, tx.currency, language)}
              </p>
              <p className="mt-1 text-[15px] font-medium capitalize text-[#475569]">
                Payment {tx.status.replace('_', ' ')}
              </p>
            </section>

            {/* Transaction Receipt Breakdown */}
            <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)]">
              <h2 className="mb-3 text-[17px] font-bold text-[#111827]">Receipt details</h2>
              <dl className="divide-y divide-[#E5E7EB] text-[14px]">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-[#475569]">Transaction ID</dt>
                  <dd className="font-semibold text-[#111827] tabular-nums">{tx.receiptNumber}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-[#475569]">Service</dt>
                  <dd className="font-semibold text-[#111827] text-right">{tx.listingTitle}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-[#475569]">Purpose</dt>
                  <dd className="font-semibold capitalize text-[#111827]">
                    {tx.purpose.replace('_', ' ')}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-[#475569]">Payment method</dt>
                  <dd className="inline-flex items-center gap-1.5 font-semibold text-[#111827]">
                    {tx.method === 'upi_mock' ? (
                      <>
                        <img src="/assets/payments/upi.svg" alt="" className="h-4 w-7 object-contain" />
                        <span>UPI (Demo)</span>
                      </>
                    ) : tx.method === 'wallet_mock' ? (
                      <>
                        <Wallet size={16} />
                        <span>Raahi Wallet</span>
                      </>
                    ) : (
                      <>
                        <CreditCard size={16} />
                        <span>Card (Demo)</span>
                      </>
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-[#475569]">Date & time</dt>
                  <dd className="font-semibold text-[#111827]">
                    {formatDateTime(tx.createdAt, 'dd MMM yyyy, h:mm a', language)}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Actions */}
            <div className="space-y-2.5">
              {tx.listingId && (
                <Link
                  to={
                    basePrefix === '/provider'
                      ? `/provider/services/${tx.listingId}`
                      : `/app/listings/${tx.listingId}`
                  }
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] px-4 text-[15px] font-semibold text-white hover:opacity-95"
                >
                  Open Listing
                </Link>
              )}

              {tx.status === 'succeeded' && tx.purpose !== 'referral_reward' && (
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => setRefundOpen(true)}
                  className="min-h-[48px]"
                >
                  <RotateCcw size={18} />
                  Request Refund
                </Button>
              )}
            </div>
          </>
        )}
      </div>

      <ModalDialog
        open={refundOpen}
        onOpenChange={setRefundOpen}
        title="Request Refund"
        description="Submit a refund request for review."
      >
        <div className="space-y-4">
          <TextAreaField
            label="Reason"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Describe why you need a refund…"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRefundOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={refundReason.trim().length < 5}
              onClick={() => void handleRequestRefund()}
            >
              Submit Request
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
