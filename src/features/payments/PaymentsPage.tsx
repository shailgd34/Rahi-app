import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, CreditCard, Gift, Receipt, Wallet } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { AccountPageHeader } from '@/features/account/AccountPageHeader';
import { WalletCard } from '@/components/shared/WalletCard';
import { EmptyState, SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

export function PaymentsPage() {
  const location = useLocation();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);

  const txQuery = useQuery({
    queryKey: ['transactions', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listUserTransactions(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const transactions = txQuery.data ?? [];

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AccountPageHeader title="Payments & Wallet" />

      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-5">
        <WalletCard returnTo={`${basePrefix}/payments`} transactionsTo={`${basePrefix}/wallet`} />

        <section className="space-y-3">
          <h2 className="px-1 text-[17px] leading-[22px] font-bold text-[#111827]">
            Payment History
          </h2>

          {txQuery.isLoading ? (
            <SkeletonLoader className="h-44 rounded-[16px]" />
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={<Receipt size={28} />}
              title="No transactions yet"
              description="Receipts appear here whenever you unlock a contact or add wallet balance."
            />
          ) : (
            <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {transactions.map((tx) => (
                <li key={tx.id}>
                  <Link
                    to={`${basePrefix}/payments/${tx.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]',
                          tx.purpose === 'referral_reward'
                            ? 'bg-[#ECFDF5] text-[#15803D]'
                            : 'bg-[#F5F6F8] text-[#111827]',
                        )}
                      >
                        {tx.purpose === 'referral_reward' ? (
                          <Gift size={20} strokeWidth={1.85} />
                        ) : tx.method === 'upi_mock' ? (
                          <img src="/assets/payments/upi.svg" alt="UPI" className="h-5 w-7 object-contain" />
                        ) : tx.method === 'wallet_mock' ? (
                          <Wallet size={20} strokeWidth={1.75} />
                        ) : (
                          <CreditCard size={20} strokeWidth={1.75} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-[#111827]">
                          {tx.listingTitle}
                        </p>
                        <p className="mt-0.5 text-[14px] text-[#475569]">
                          {formatDateTime(tx.createdAt, 'dd MMM yyyy, h:mm a', language)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <div className="text-right">
                        <p
                          className={cn(
                            'text-[15px] font-bold tabular-nums',
                            tx.purpose === 'referral_reward'
                              ? 'text-[#15803D]'
                              : 'text-[#111827]',
                          )}
                        >
                          {tx.purpose === 'referral_reward' ? '+' : ''}
                          {formatCurrencyMinor(tx.amountMinor, tx.currency, language)}
                        </p>
                        <p
                          className={cn(
                            'text-[14px] font-medium capitalize',
                            tx.status === 'succeeded'
                              ? 'text-[#15803D]'
                              : tx.status === 'failed'
                                ? 'text-[#B91C1C]'
                                : 'text-[#475569]',
                          )}
                        >
                          {tx.purpose === 'referral_reward'
                            ? 'Credited'
                            : tx.status.replace('_', ' ')}
                        </p>
                      </div>
                      <ChevronRight size={18} className="text-[#475569]" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
