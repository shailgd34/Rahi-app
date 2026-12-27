import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Gift, Receipt } from 'lucide-react';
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
  const isProviderMode = location.pathname.startsWith('/provider');
  const basePrefix = isProviderMode ? '/provider' : '/app';
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);

  const txQuery = useQuery({
    queryKey: ['transactions', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listUserTransactions(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const providerQuery = useQuery({
    queryKey: ['provider-profile', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getProviderByUserId(currentUser.id) : null),
    enabled: Boolean(currentUser) && isProviderMode,
  });

  const providerWalletQuery = useQuery({
    queryKey: ['provider-wallet', providerQuery.data?.id],
    queryFn: () =>
      providerQuery.data
        ? rahiService.getProviderWalletSummary(providerQuery.data.id)
        : null,
    enabled: Boolean(providerQuery.data?.id) && isProviderMode,
  });

  const transactions = txQuery.data ?? [];
  const pWallet = providerWalletQuery.data;

  return (
    <div className="min-h-full bg-[#F5F6F8] pb-24">
      <AccountPageHeader title="Wallet" />

      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-5">
        <WalletCard returnTo={`${basePrefix}/wallet`} transactionsTo={`${basePrefix}/payments`} />

        {/* Provider Earnings & Settlements Summary */}
        {isProviderMode && pWallet && (
          <section className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] leading-[22px] font-bold text-[#111827]">
                Earnings &amp; Settlements
              </h2>
              <Link
                to="/provider/bookings"
                className="text-[13.5px] font-semibold text-[#1E3A8A] hover:underline"
              >
                Manage Bookings
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[12px] bg-[#F8FAFC] p-3">
                <p className="text-[12.5px] text-[#475569]">Total earnings</p>
                <p className="mt-0.5 text-[18px] font-bold text-[#111827] tabular-nums">
                  {formatCurrencyMinor(pWallet.totalEarningsMinor, 'INR', language)}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#FFFBEB] p-3">
                <p className="text-[12.5px] text-[#92400E]">Pending settlements</p>
                <p className="mt-0.5 text-[18px] font-bold text-[#B45309] tabular-nums">
                  {formatCurrencyMinor(pWallet.pendingSettlementsMinor, 'INR', language)}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#ECFDF5] p-3">
                <p className="text-[12.5px] text-[#065F46]">Available balance</p>
                <p className="mt-0.5 text-[18px] font-bold text-[#15803D] tabular-nums">
                  {formatCurrencyMinor(pWallet.availableBalanceMinor, 'INR', language)}
                </p>
              </div>
              <div className="rounded-[12px] bg-[#EFF6FF] p-3">
                <p className="text-[12.5px] text-[#1E3A8A]">Completed settlements</p>
                <p className="mt-0.5 text-[18px] font-bold text-[#1E3A8A] tabular-nums">
                  {pWallet.completedSettlementsCount}
                </p>
              </div>
            </div>

            {pWallet.settlements.length > 0 && (
              <div className="border-t border-[#E5E7EB] pt-3 space-y-2">
                <p className="text-[13.5px] font-semibold text-[#111827]">
                  Settlement &amp; adjustment ledger
                </p>
                <ul className="divide-y divide-[#E5E7EB] text-[13.5px]">
                  {pWallet.settlements.slice(0, 5).map((stl) => (
                    <li key={stl.id} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#111827]">
                          {stl.listingTitle} · {stl.bookingCode}
                        </p>
                        <p className="text-[12.5px] text-[#475569]">
                          Paid {formatCurrencyMinor(stl.customerPaidMinor, 'INR', language)} · Fee{' '}
                          {formatCurrencyMinor(stl.commissionMinor, 'INR', language)}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={cn(
                            'font-bold tabular-nums',
                            stl.status === 'settled'
                              ? 'text-[#15803D]'
                              : stl.status === 'reversed'
                                ? 'text-[#B91C1C]'
                                : 'text-[#B45309]',
                          )}
                        >
                          {stl.status === 'reversed' ? '-' : '+'}
                          {formatCurrencyMinor(stl.netEarningMinor, 'INR', language)}
                        </p>
                        <p className="text-[12px] capitalize text-[#64748B]">{stl.status}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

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

        {/* Refer & Earn Promo Row */}
        <Link
          to={`${basePrefix}/account/refer`}
          className="flex items-center justify-between gap-3 rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] transition-colors hover:bg-[#F8FAFC]"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#EFF6FF] text-[#1E3A8A]">
              <Gift size={21} strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <p className="text-[15.5px] font-semibold text-[#111827]">
                Refer & Earn ₹100
              </p>
              <p className="text-[13.5px] text-[#475569]">
                Invite friends and earn rewards in your wallet
              </p>
            </div>
          </div>
          <ChevronRight size={18} className="shrink-0 text-[#475569]" />
        </Link>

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
                Your wallet top-ups, bookings, and settlements appear here.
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
                      <span
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]',
                          tx.purpose === 'referral_reward'
                            ? 'bg-[#ECFDF5] text-[#15803D]'
                            : 'bg-[#F5F6F8] text-[#111827]',
                        )}
                      >
                        {tx.purpose === 'referral_reward' ? (
                          <Gift size={19} strokeWidth={1.85} />
                        ) : (
                          <Receipt size={20} strokeWidth={1.75} />
                        )}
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
                        <p
                          className={cn(
                            'text-[15px] font-semibold tabular-nums',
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
