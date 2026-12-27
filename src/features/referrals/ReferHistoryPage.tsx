import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { CheckCircle2, Clock, Gift } from 'lucide-react';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePaymentStore } from '@/stores/usePaymentStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { AccountPageHeader } from '@/features/account/AccountPageHeader';
import { EmptyState, SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';
import type { ReferralStatus } from '@/types/domain';

type HistoryTab = 'all' | 'pending' | 'rewarded';

const STATUS_BADGES: Record<
  ReferralStatus,
  { label: string; badgeClass: string }
> = {
  invited: {
    label: 'Invited',
    badgeClass: 'bg-[var(--rahi-surface)] text-[var(--rahi-fg-muted)]',
  },
  registered: {
    label: 'Registered',
    badgeClass: 'bg-[var(--rahi-surface-alt)] text-[var(--rahi-action-primary)]',
  },
  pending: {
    label: 'Booking pending',
    badgeClass: 'bg-[var(--rahi-amber-tint)] text-[var(--rahi-amber-fg)]',
  },
  rewarded: {
    label: 'Rewarded',
    badgeClass: 'bg-[var(--rahi-success-tint)] text-[var(--rahi-success)]',
  },
};

export function ReferHistoryPage({
  defaultForceEmpty = false,
}: {
  defaultForceEmpty?: boolean;
} = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const addWalletFunds = usePaymentStore((s) => s.addWalletFunds);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<HistoryTab>('all');
  const [previewEmpty, setPreviewEmpty] = useState(defaultForceEmpty);
  const [settlingId, setSettlingId] = useState<string | null>(null);

  const isDevPreview = Boolean(
    (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV,
  );

  const summaryQuery = useQuery({
    queryKey: ['referrals', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.getReferralSummary(currentUser.id) : null),
    enabled: Boolean(currentUser),
  });

  const allReferrals = previewEmpty ? [] : (summaryQuery.data?.referrals ?? []);
  const pendingReferrals = allReferrals.filter((r) => r.status !== 'rewarded');
  const rewardedReferrals = allReferrals.filter((r) => r.status === 'rewarded');

  const visibleReferrals =
    activeTab === 'pending'
      ? pendingReferrals
      : activeTab === 'rewarded'
        ? rewardedReferrals
        : allReferrals;

  const tabs: Array<{ id: HistoryTab; label: string; count: number }> = [
    { id: 'all', label: 'All', count: allReferrals.length },
    { id: 'pending', label: 'Pending', count: pendingReferrals.length },
    { id: 'rewarded', label: 'Rewarded', count: rewardedReferrals.length },
  ];

  const handleSimulateBookingComplete = async (referralId: string) => {
    if (!currentUser) return;
    setSettlingId(referralId);
    try {
      const { record } = await rahiService.completeReferralReward({
        referralRecordId: referralId,
      });
      addWalletFunds(record.rewardMinor);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['referrals', currentUser.id] }),
        queryClient.invalidateQueries({ queryKey: ['transactions', currentUser.id] }),
      ]);
      addToast({
        title: '₹100 credited to Raahi Wallet',
        description: `${record.referredName} completed their first booking.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: err instanceof Error ? err.message : 'Could not settle reward',
        variant: 'error',
      });
    } finally {
      setSettlingId(null);
    }
  };

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-24 text-[var(--rahi-fg)]">
      <AccountPageHeader
        title="Referral History"
        backTo={`${basePrefix}/account/refer`}
        rightSlot={
          isDevPreview && !isFigmaExportActive() ? (
            <button
              type="button"
              onClick={() => setPreviewEmpty((v) => !v)}
              className="rounded-full bg-[var(--rahi-surface)] px-2.5 py-1 text-[12.5px] font-semibold text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)] cursor-pointer"
            >
              {previewEmpty ? 'Show Sample' : 'Empty State'}
            </button>
          ) : undefined
        }
      />

      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {/* Filter Tabs: All | Pending | Rewarded */}
        <div
          role="tablist"
          aria-label="Filter referrals"
          className="grid grid-cols-3 gap-1.5 rounded-[14px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] p-1 shadow-[var(--rahi-shadow-xs)]"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'relative z-10 flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] px-2 text-[14px] font-semibold transition-colors cursor-pointer',
                  selected
                    ? 'text-white'
                    : 'text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
                )}
              >
                {selected && (
                  <motion.span
                    layoutId={isFigmaExportActive() ? undefined : 'refer-history-tab-pill'}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-[10px] bg-[var(--rahi-action-primary)]"
                  />
                )}
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[12px] tabular-nums leading-none',
                    selected
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--rahi-surface)] text-[var(--rahi-fg-muted)]',
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Referrals List / Empty State */}
        {summaryQuery.isLoading ? (
          <SkeletonLoader className="h-56 rounded-[18px]" />
        ) : visibleReferrals.length === 0 ? (
          <div className="rounded-[18px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] p-6 shadow-[var(--rahi-shadow-card)]">
            <EmptyState
              icon={<Gift size={28} strokeWidth={1.75} />}
              title={
                activeTab === 'rewarded'
                  ? 'No rewards credited yet'
                  : activeTab === 'pending'
                    ? 'No pending referrals'
                    : 'No referrals yet'
              }
              description="Share your referral code with friends. You earn ₹100 in your Raahi Wallet after their first eligible booking."
              actionLabel="Invite Friends"
              onAction={() => navigate(`${basePrefix}/account/refer`)}
            />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--rahi-divider)] overflow-hidden rounded-[18px] border border-[var(--rahi-divider)] bg-[var(--rahi-surface-elevated)] shadow-[var(--rahi-shadow-card)]">
            {visibleReferrals.map((rec) => {
              const badge = STATUS_BADGES[rec.status];
              const isRewarded = rec.status === 'rewarded';

              return (
                <li key={rec.id} className="px-4 py-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-bold',
                          isRewarded
                            ? 'bg-[var(--rahi-success-tint)] text-[var(--rahi-success)]'
                            : 'bg-[var(--rahi-surface-alt)] text-[var(--rahi-action-primary)]',
                        )}
                      >
                        {rec.referredName.slice(0, 1).toUpperCase()}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-[15.5px] font-semibold text-[var(--rahi-fg)]">
                          {rec.referredName}
                        </p>
                        <p className="text-[13.5px] text-[var(--rahi-fg-muted)]">
                          {rec.referredPhoneMasked ? `${rec.referredPhoneMasked} · ` : ''}
                          {formatDateTime(
                            rec.rewardedAt ?? rec.registeredAt ?? rec.createdAt,
                            'dd MMM yyyy',
                            language,
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={cn(
                          'text-[15.5px] font-bold tabular-nums',
                          isRewarded
                            ? 'text-[var(--rahi-success)]'
                            : 'text-[var(--rahi-fg)]',
                        )}
                      >
                        {isRewarded ? '+' : ''}
                        {formatCurrencyMinor(rec.rewardMinor, 'INR', language)}
                      </p>
                      <span
                        className={cn(
                          'mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold',
                          badge.badgeClass,
                        )}
                      >
                        {isRewarded ? (
                          <CheckCircle2 size={12} />
                        ) : (
                          <Clock size={12} />
                        )}
                        {badge.label}
                      </span>
                    </div>
                  </div>

                  {isDevPreview &&
                    !isFigmaExportActive() &&
                    (rec.status === 'registered' || rec.status === 'pending') && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={settlingId === rec.id}
                          onClick={() => void handleSimulateBookingComplete(rec.id)}
                          className="inline-flex min-h-[34px] items-center rounded-[8px] bg-[var(--rahi-surface-alt)] px-2.5 text-[12.5px] font-semibold text-[var(--rahi-action-primary)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        >
                          {settlingId === rec.id
                            ? 'Crediting ₹100...'
                            : 'Simulate first booking complete (Credit ₹100)'}
                        </button>
                      </div>
                    )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
