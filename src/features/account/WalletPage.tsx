import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Receipt } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { AccountPageHeader } from './AccountPageHeader';
import { WalletCard } from '@/components/shared/WalletCard';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

const QUICK_TOPUP_PRESETS = [50, 100, 200, 500];

export function WalletPage() {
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
      <AccountPageHeader title="Wallet" />

      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-5">
        <WalletCard returnTo={`${basePrefix}/wallet`} transactionsTo={`${basePrefix}/payments`} />

        {/* Quick Top-up Presets */}
        <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3">
          <h2 className="text-[16px] leading-[22px] font-bold text-[#111827]">
            Quick add money
          </h2>
          <div className="grid grid-cols-4 gap-2">
            {QUICK_TOPUP_PRESETS.map((rupees) => (
              <Link
                key={rupees}
                to={`${basePrefix}/wallet/add?returnTo=${encodeURIComponent(`${basePrefix}/wallet`)}&amount=${rupees}`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#F5F6F8] text-[14px] font-semibold text-[#111827] hover:bg-[#E5E7EB]"
              >
                +₹{rupees}
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Transactions */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] leading-[23px] font-bold text-[#111827]">
              Recent transactions
            </h2>
            <Link
              to={`${basePrefix}/payments`}
              className="text-[14px] font-semibold text-[#1E3A8A] hover:underline"
            >
              See all
            </Link>
          </div>

          {txQuery.isLoading ? (
            <SkeletonLoader className="h-36 rounded-[16px]" />
          ) : transactions.length === 0 ? (
            <div className="rounded-[16px] bg-white p-6 text-center shadow-[var(--rahi-shadow-card)]">
              <p className="text-[15px] font-medium text-[#111827]">No wallet activity yet</p>
              <p className="mt-1 text-[14px] text-[#475569]">
                Your wallet top-ups and contact unlocks appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]">
              {transactions.slice(0, 6).map((tx) => (
                <li key={tx.id}>
                  <Link
                    to={`${basePrefix}/payments/${tx.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#F8FAFC]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#F5F6F8] text-[#111827]">
                        <Receipt size={20} strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium text-[#111827]">
                          {tx.listingTitle}
                        </p>
                        <p className="text-[14px] text-[#475569]">
                          {formatDateTime(tx.createdAt, 'dd MMM, h:mm a', language)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <div className="text-right">
                        <p className="text-[15px] font-semibold text-[#111827] tabular-nums">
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
                          {tx.status.replace('_', ' ')}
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
