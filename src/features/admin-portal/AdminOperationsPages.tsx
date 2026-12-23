import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  CircleMinus,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Gift,
  IndianRupee,
  MessageSquare,
  Plus,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Star,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore } from './useAdminAuthStore';
import {
  adminPortalService,
  type AdminPayoutItem,
  type ReferralCampaignConfig,
} from './adminPortalService';
import {
  AdminDataTable,
  AdminDetailDrawer,
  AdminEmptyState,
  AdminErrorState,
  AdminStatusPill,
  usePersistedFilters,
  type AdminColumn,
} from './AdminPrimitives';
import {
  AdminAnimatedTabs,
  AdminAvatar,
  AdminBreadcrumb,
  AdminCategoryIndicator,
  AdminModerationDialog,
  AdminSectionCard,
  AdminSummaryStrip,
  AdminThreeDotMenu,
  formatDateShort,
  formatDateTime,
  formatInr,
  useAdminRole,
  type ThreeDotMenuItem,
} from './AdminSharedComponents';

// -----------------------------------------------------------------------------
// 6. REVIEWS & RATINGS MODULE
// -----------------------------------------------------------------------------

export function AdminReviewsPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canModerate = hasAdminPermission(role, 'reviews', 'suspend');
  const canExport = hasAdminPermission(role, 'reviews', 'export');

  const [tick, setTick] = useState(0);
  const [filters, setFilters, resetFilters] = usePersistedFilters('reviews-v1', {
    status: 'all',
    rating: 'all',
  });
  const [modModal, setModModal] = useState<{
    id: string;
    action: 'dismiss' | 'remove' | 'hide' | 'restore' | 'investigate';
  } | null>(null);

  const allReviews = useMemo(() => {
    void tick;
    return adminPortalService.listReviews(session);
  }, [session, tick]);

  const filtered = useMemo(() => {
    return allReviews.filter((r) => {
      if (filters.status !== 'all' && r.moderationStatus !== filters.status) return false;
      if (filters.rating === 'reported' && !r.reportedReason) return false;
      if (filters.rating === '5' && Math.round(r.rating) !== 5) return false;
      if (filters.rating === 'low' && r.rating > 3) return false;
      return true;
    });
  }, [allReviews, filters]);

  const avgRating = allReviews.length
    ? (allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length).toFixed(1)
    : '0.0';

  type Row = (typeof filtered)[number];
  const columns: AdminColumn<Row>[] = [
    {
      id: 'customer',
      header: 'Customer',
      sortValue: (r) => r.customerName,
      cell: (r) => (
        <Link
          to={`/admin/reviews/${r.id}`}
          onClick={(e) => e.stopPropagation()}
          className="group flex items-center gap-2.5"
        >
          <AdminAvatar src={r.customerAvatar} name={r.customerName} size="sm" />
          <span className="text-[14px] font-medium text-[#101828] group-hover:text-[#1E3A8A] dark:text-slate-100">
            {r.customerName}
          </span>
        </Link>
      ),
    },
    {
      id: 'service',
      header: 'Service & provider',
      sortValue: (r) => r.listingTitle,
      cell: (r) => (
        <div>
          <p className="text-[14px] font-medium text-[#101828] dark:text-slate-100">
            {r.listingTitle}
          </p>
          <p className="text-[12px] text-[#667085]">{r.providerName}</p>
        </div>
      ),
    },
    {
      id: 'rating',
      header: 'Rating',
      sortValue: (r) => r.rating,
      cell: (r) => (
        <span className="inline-flex items-center gap-1 tabular-nums text-[14px]">
          <Star size={14} className="text-[#B45309]" />
          <span>{r.rating.toFixed(1)}</span>
        </span>
      ),
    },
    {
      id: 'feedback',
      header: 'Feedback',
      cell: (r) => (
        <span title={r.comment} className="block max-w-[230px] truncate text-[13.5px] text-[#475569] dark:text-slate-300">
          {r.comment}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Date',
      sortValue: (r) => new Date(r.createdAt).getTime(),
      csvValue: (r) => formatDateShort(r.createdAt),
      cell: (r) => <span className="text-[13.5px] text-[#667085]">{formatDateShort(r.createdAt)}</span>,
    },
    {
      id: 'status',
      header: 'Moderation',
      sortValue: (r) => r.moderationStatus,
      cell: (r) => (
        <AdminStatusPill
          status={r.moderationStatus === 'published' ? 'active' : r.moderationStatus === 'investigating' ? 'pending' : r.moderationStatus}
        />
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (r) => {
        const items: ThreeDotMenuItem[] = [
          {
            id: 'view',
            label: 'View details',
            icon: Eye,
            onSelect: () => navigate(`/admin/reviews/${r.id}`),
          },
          ...(canModerate
            ? [
                {
                  id: 'keep',
                  label: 'Keep / restore review',
                  icon: CheckCircle2,
                  dividerBefore: true,
                  onSelect: () => setModModal({ id: r.id, action: 'restore' }),
                },
                {
                  id: 'hide',
                  label: 'Hide from public view',
                  icon: EyeOff,
                  onSelect: () => setModModal({ id: r.id, action: 'hide' }),
                },
                {
                  id: 'investigate',
                  label: 'Mark under investigation',
                  icon: ShieldAlert,
                  onSelect: () => setModModal({ id: r.id, action: 'investigate' }),
                },
                {
                  id: 'remove',
                  label: 'Remove policy violation',
                  icon: CircleMinus,
                  destructive: true,
                  dividerBefore: true,
                  onSelect: () => setModModal({ id: r.id, action: 'remove' }),
                },
              ]
            : []),
        ];
        return <AdminThreeDotMenu items={items} label={`Actions for review ${r.id}`} />;
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[#101828] dark:text-slate-100">
          Reviews &amp; Ratings
        </h1>
        <p className="mt-0.5 text-[14px] text-[#667085] dark:text-slate-400">
          Moderate reported feedback fairly. Negative ratings alone are never removed.
        </p>
      </div>

      <AdminSummaryStrip
        items={[
          {
            id: 'total',
            label: 'Total reviews',
            value: allReviews.length,
            icon: MessageSquare,
            iconColorClass: 'text-[#1E3A8A] dark:text-blue-400',
          },
          {
            id: 'avg',
            label: 'Average rating',
            value: avgRating,
            icon: Star,
            iconColorClass: 'text-[#B45309] dark:text-amber-300',
          },
          {
            id: 'reported',
            label: 'Reported reviews',
            value: allReviews.filter((r) => Boolean(r.reportedReason)).length,
            icon: Flag,
            iconColorClass: 'text-[#DC2626] dark:text-rose-400',
          },
          {
            id: 'pending',
            label: 'Pending moderation',
            value: allReviews.filter((r) => r.moderationStatus === 'investigating').length,
            icon: Clock,
            iconColorClass: 'text-[#667085]',
          },
        ]}
      />

      <AdminDataTable
        rows={filtered}
        columns={columns}
        searchPlaceholder="Search reviews..."
        searchFilter={(r, q) =>
          r.customerName.toLowerCase().includes(q) ||
          r.listingTitle.toLowerCase().includes(q) ||
          r.providerName.toLowerCase().includes(q) ||
          r.comment.toLowerCase().includes(q)
        }
        filterFields={[
          {
            id: 'status',
            label: 'Moderation',
            value: filters.status,
            options: [
              { value: 'all', label: 'All states' },
              { value: 'published', label: 'Published' },
              { value: 'investigating', label: 'Investigating' },
              { value: 'hidden', label: 'Hidden' },
            ],
          },
          {
            id: 'rating',
            label: 'Rating & flags',
            value: filters.rating,
            options: [
              { value: 'all', label: 'All ratings' },
              { value: 'reported', label: 'Reported only' },
              { value: '5', label: '5 stars' },
              { value: 'low', label: '3 stars & below' },
            ],
          },
        ]}
        onApplyFilters={(next) =>
          setFilters({
            status: next.status ?? 'all',
            rating: next.rating ?? 'all',
          })
        }
        onRemoveFilter={(id) => setFilters({ ...filters, [id]: 'all' })}
        onResetFilters={resetFilters}
        defaultSortColId="createdAt"
        defaultSortDir="desc"
        exportFilename="rahi-reviews.csv"
        canExport={canExport}
        onRowClick={(r) => navigate(`/admin/reviews/${r.id}`)}
      />

      {modModal && (
        <AdminModerationDialog
          open={Boolean(modModal)}
          onOpenChange={(o) => !o && setModModal(null)}
          title={`Confirm review ${modModal.action}`}
          description="Contact unlock is not treated as verified service fulfilment. Do not remove honest negative feedback."
          confirmLabel={`Confirm ${modModal.action}`}
          destructive={modModal.action === 'remove'}
          requireReason={modModal.action === 'remove' || modModal.action === 'hide'}
          onConfirm={async ({ reason }) => {
            adminPortalService.moderateReview(session, modModal.id, modModal.action, reason);
            setTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}

export function AdminReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const [tick, setTick] = useState(0);
  const [modAction, setModAction] = useState<
    'dismiss' | 'remove' | 'hide' | 'restore' | 'investigate' | null
  >(null);

  const state = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing review ID.' };
    try {
      return { data: adminPortalService.getReviewDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Review not found.' };
    }
  }, [session, id, tick]);

  if (state.error || !state.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/reviews"
          backLabel="Reviews & Ratings"
          items={[{ label: 'Reviews & Ratings', to: '/admin-portal/reviews' }, { label: 'Not Found' }]}
        />
        <AdminErrorState message={state.error ?? 'Review could not be found.'} />
      </div>
    );
  }

  const { review, canModerate } = state.data;

  return (
    <div className="space-y-5">
      <AdminBreadcrumb
        backTo="/admin-portal/reviews"
        backLabel="Reviews & Ratings"
        items={[{ label: 'Reviews & Ratings', to: '/admin-portal/reviews' }, { label: review.id }]}
      />

      <AdminSectionCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <AdminAvatar src={review.customerAvatar} name={review.customerName} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[22px] font-semibold text-[#101828] dark:text-slate-100">
                  {review.customerName}
                </h1>
                <AdminCategoryIndicator category={review.category} />
                <span className="inline-flex items-center gap-1 text-[14px] font-medium text-[#B45309]">
                  <Star size={14} /> {review.rating.toFixed(1)}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-[#667085]">
                For{' '}
                <Link to={`/admin/listings/${review.listingId}`} className="text-[#1E3A8A] hover:underline">
                  {review.listingTitle}
                </Link>{' '}
                by{' '}
                <Link to={`/admin/providers/${review.providerId}`} className="text-[#1E3A8A] hover:underline">
                  {review.providerName}
                </Link>{' '}
                · {formatDateTime(review.createdAt)}
              </p>
              <p className="mt-1 text-[12px] text-[#667085]">
                {review.verifiedContact
                  ? 'Contact details unlocked by customer (service fulfilment itself is coordinated offline)'
                  : 'Submitted without prior unlock record'}
              </p>
            </div>
          </div>

          {canModerate && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setModAction('restore')}>
                Keep / Restore
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setModAction('hide')}>
                Hide
              </Button>
              <Button variant="tertiary" size="sm" onClick={() => setModAction('investigate')}>
                Investigate
              </Button>
              <Button variant="destructive" size="sm" onClick={() => setModAction('remove')}>
                Remove
              </Button>
            </div>
          )}
        </div>

        <div className="mt-5 rounded-[10px] bg-[#F6F7F9] p-4 text-[14px] leading-relaxed text-[#101828] dark:bg-slate-800/70 dark:text-slate-100">
          {review.comment}
        </div>

        {review.providerReply && (
          <div className="mt-3 rounded-[10px] border-l-2 border-[#1E3A8A] bg-[#EFF6FF]/60 p-3.5 text-[13.5px] dark:bg-blue-950/30">
            <p className="font-medium text-[#1E3A8A] dark:text-blue-300">Provider response</p>
            <p className="mt-1 text-[#334155] dark:text-slate-300">{review.providerReply}</p>
          </div>
        )}

        {review.reportedReason && (
          <div className="mt-3 flex items-center gap-2 rounded-[8px] bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#DC2626] dark:bg-rose-950/30">
            <Flag size={14} />
            <span>Reported reason: {review.reportedReason}</span>
          </div>
        )}
      </AdminSectionCard>

      <AdminSectionCard title="Moderation history">
        {review.moderationHistory.length === 0 ? (
          <p className="text-[13.5px] text-[#667085]">No moderation events logged yet.</p>
        ) : (
          <div className="space-y-3">
            {review.moderationHistory.map((h) => (
              <div key={h.id} className="flex justify-between text-[13.5px]">
                <div>
                  <p className="font-medium capitalize">{h.title}</p>
                  <p className="text-[#667085]">{h.detail} · {h.actor}</p>
                </div>
                <span className="text-[12px] text-[#667085]">{formatDateTime(h.at)}</span>
              </div>
            ))}
          </div>
        )}
      </AdminSectionCard>

      {modAction && (
        <AdminModerationDialog
          open={Boolean(modAction)}
          onOpenChange={(o) => !o && setModAction(null)}
          title={`Confirm review ${modAction}`}
          description="Only remove reviews for genuine policy violations—never for honest negative ratings."
          confirmLabel="Confirm"
          destructive={modAction === 'remove'}
          requireReason={modAction === 'remove' || modAction === 'hide'}
          onConfirm={async ({ reason }) => {
            adminPortalService.moderateReview(session, review.id, modAction, reason);
            if (modAction === 'remove') navigate('/admin-portal/reviews');
            else setTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}

// -----------------------------------------------------------------------------
// 7. TRANSACTIONS MODULE
// -----------------------------------------------------------------------------

export function AdminTransactionsPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canExport = hasAdminPermission(role, 'transactions', 'export');

  const { transactions } = useMemo(
    () => adminPortalService.listFinanceData(session),
    [session],
  );
  const [filters, setFilters, resetFilters] = usePersistedFilters('transactions-v1', {
    status: 'all',
    purpose: 'all',
  });

  const rows = useMemo(() => {
    return transactions.filter((t) => {
      if (filters.status !== 'all' && t.status !== filters.status) return false;
      if (filters.purpose !== 'all' && t.purpose !== filters.purpose) return false;
      return true;
    });
  }, [transactions, filters]);

  const unlockRevenueMinor = transactions
    .filter((t) => t.purpose === 'contact_unlock' && t.status === 'succeeded')
    .reduce((s, t) => s + t.amountMinor, 0);

  type TxRow = (typeof rows)[number];
  const columns: AdminColumn<TxRow>[] = [
    {
      id: 'receipt',
      header: 'Transaction',
      sortValue: (t) => t.receiptNumber,
      cell: (t) => (
        <Link
          to={`/admin/transactions/${t.id}`}
          onClick={(e) => e.stopPropagation()}
          className="font-mono text-[13px] font-medium text-[#101828] hover:text-[#1E3A8A] dark:text-slate-100"
        >
          {t.receiptNumber}
        </Link>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      sortValue: (t) => t.listingTitle,
      cell: (t) => (
        <div>
          <p className="text-[14px] font-medium text-[#101828] dark:text-slate-100">
            {t.listingTitle || 'Wallet activity'}
          </p>
          <p className="font-mono text-[12px] text-[#667085]">{t.userId}</p>
        </div>
      ),
    },
    {
      id: 'purpose',
      header: 'Type',
      sortValue: (t) => t.purpose,
      cell: (t) => (
        <span className="capitalize text-[13.5px] text-[#475569] dark:text-slate-300">
          {t.purpose.replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      align: 'right',
      sortValue: (t) => t.amountMinor,
      csvValue: (t) => Math.round(t.amountMinor / 100),
      cell: (t) => <span className="tabular-nums text-[14px] font-medium">{formatInr(t.amountMinor)}</span>,
    },
    {
      id: 'createdAt',
      header: 'Date',
      sortValue: (t) => new Date(t.createdAt).getTime(),
      csvValue: (t) => formatDateShort(t.createdAt),
      cell: (t) => <span className="text-[13.5px] text-[#667085]">{formatDateShort(t.createdAt)}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (t) => t.status,
      cell: (t) => <AdminStatusPill status={t.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (t) => (
        <AdminThreeDotMenu
          label={`Actions for ${t.receiptNumber}`}
          items={[
            {
              id: 'view',
              label: 'View transaction details',
              icon: Eye,
              onSelect: () => navigate(`/admin/transactions/${t.id}`),
            },
            {
              id: 'customer',
              label: 'View user profile',
              icon: UserCheck,
              onSelect: () => navigate(`/admin/customers/${t.userId}`),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[#101828] dark:text-slate-100">
          Transactions
        </h1>
        <p className="mt-0.5 text-[14px] text-[#667085] dark:text-slate-400">
          Audit ₹9 Get Details unlock revenue, listing fees, refunds, and referral credits separately.
        </p>
      </div>

      <AdminSummaryStrip
        items={[
          {
            id: 'succeeded',
            label: 'Successful payments',
            value: transactions.filter((t) => t.status === 'succeeded').length,
            icon: CheckCircle2,
            iconColorClass: 'text-[#15803D] dark:text-emerald-400',
          },
          {
            id: 'unlock-rev',
            label: 'Unlock revenue',
            value: formatInr(unlockRevenueMinor),
            icon: IndianRupee,
            iconColorClass: 'text-[#1E3A8A] dark:text-blue-400',
          },
          {
            id: 'refunds',
            label: 'Refunds',
            value: transactions.filter((t) => t.status === 'refunded').length,
            icon: RotateCcw,
            iconColorClass: 'text-[#667085]',
          },
          {
            id: 'failed',
            label: 'Failed transactions',
            value: transactions.filter((t) => t.status === 'failed').length,
            icon: CircleMinus,
            iconColorClass: 'text-[#DC2626] dark:text-rose-400',
          },
        ]}
      />

      <AdminDataTable
        rows={rows}
        columns={columns}
        searchPlaceholder="Search transactions..."
        searchFilter={(t, q) =>
          t.receiptNumber.toLowerCase().includes(q) ||
          t.listingTitle.toLowerCase().includes(q) ||
          t.userId.toLowerCase().includes(q) ||
          t.purpose.toLowerCase().includes(q)
        }
        filterFields={[
          {
            id: 'status',
            label: 'Status',
            value: filters.status,
            options: [
              { value: 'all', label: 'All statuses' },
              { value: 'succeeded', label: 'Successful' },
              { value: 'pending', label: 'Pending' },
              { value: 'failed', label: 'Failed' },
              { value: 'refunded', label: 'Refunded' },
            ],
          },
          {
            id: 'purpose',
            label: 'Type',
            value: filters.purpose,
            options: [
              { value: 'all', label: 'All types' },
              { value: 'contact_unlock', label: 'Contact unlock' },
              { value: 'listing_publish', label: 'Listing publish' },
              { value: 'referral_reward', label: 'Referral reward' },
            ],
          },
        ]}
        onApplyFilters={(next) =>
          setFilters({
            status: next.status ?? 'all',
            purpose: next.purpose ?? 'all',
          })
        }
        onRemoveFilter={(id) => setFilters({ ...filters, [id]: 'all' })}
        onResetFilters={resetFilters}
        defaultSortColId="createdAt"
        defaultSortDir="desc"
        exportFilename="rahi-transactions.csv"
        canExport={canExport}
        onRowClick={(t) => navigate(`/admin/transactions/${t.id}`)}
      />
    </div>
  );
}

export function AdminTransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAdminAuthStore((s) => s.session);

  const state = useMemo(() => {
    if (!id) return { error: 'Missing transaction identifier.' };
    try {
      return { data: adminPortalService.getTransactionDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Transaction not found.' };
    }
  }, [session, id]);

  if (state.error || !state.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/transactions"
          backLabel="Transactions"
          items={[{ label: 'Transactions', to: '/admin-portal/transactions' }, { label: 'Not Found' }]}
        />
        <AdminErrorState message={state.error ?? 'Transaction not found.'} />
      </div>
    );
  }

  const { transaction: tx, effectiveStatus, customerName, customerId, listingTitle, linkedUnlockId, refundInfo, revenueClassification } =
    state.data;

  return (
    <div className="space-y-5">
      <AdminBreadcrumb
        backTo="/admin-portal/transactions"
        backLabel="Transactions"
        items={[{ label: 'Transactions', to: '/admin-portal/transactions' }, { label: tx.receiptNumber }]}
      />

      <AdminSectionCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-[24px] font-semibold text-[#101828] dark:text-slate-100">
                {tx.receiptNumber}
              </h1>
              <AdminStatusPill status={effectiveStatus} />
            </div>
            <p className="mt-1 text-[14px] text-[#667085]">{revenueClassification}</p>
          </div>
          <p className="text-[28px] font-medium tabular-nums text-[#101828] dark:text-slate-100">
            {formatInr(tx.amountMinor)}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#EAECF0] pt-4 sm:grid-cols-3 text-[14px] dark:border-slate-800">
          <div>
            <p className="text-[12.5px] text-[#667085]">Account holder</p>
            <Link to={`/admin/customers/${customerId}`} className="mt-0.5 block font-medium text-[#1E3A8A] hover:underline">
              {customerName}
            </Link>
          </div>
          <div>
            <p className="text-[12.5px] text-[#667085]">Payment method</p>
            <p className="mt-0.5 capitalize">{tx.method.replace(/_/g, ' ')}</p>
          </div>
          <div>
            <p className="text-[12.5px] text-[#667085]">Created</p>
            <p className="mt-0.5">{formatDateTime(tx.createdAt)}</p>
          </div>
          <div>
            <p className="text-[12.5px] text-[#667085]">Associated service</p>
            <p className="mt-0.5">{listingTitle || '—'}</p>
          </div>
          {linkedUnlockId && (
            <div>
              <p className="text-[12.5px] text-[#667085]">Associated unlock</p>
              <Link to={`/admin/unlocks/${linkedUnlockId}`} className="mt-0.5 block font-medium text-[#1E3A8A] hover:underline">
                {linkedUnlockId}
              </Link>
            </div>
          )}
          {refundInfo && (
            <div>
              <p className="text-[12.5px] text-[#667085]">Refund note</p>
              <p className="mt-0.5 text-[#DC2626]">{refundInfo.reason}</p>
            </div>
          )}
        </div>
      </AdminSectionCard>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 8. WALLETS & PAYOUTS MODULE
// -----------------------------------------------------------------------------

export function AdminWalletsPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canApprove = hasAdminPermission(role, 'wallets', 'approve');
  const canRefund = hasAdminPermission(role, 'wallets', 'refund');
  const canExport = hasAdminPermission(role, 'wallets', 'export');

  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState<'wallets' | 'payouts'>('wallets');
  const [payoutModal, setPayoutModal] = useState<{
    payout: AdminPayoutItem;
    decision: 'completed' | 'failed';
  } | null>(null);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [userId, setUserId] = useState('usr-customer-1');
  const [amountRupees, setAmountRupees] = useState('100');
  const [direction, setDirection] = useState<'credit' | 'debit'>('credit');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const wallets = useMemo(() => {
    void tick;
    return adminPortalService.listWallets(session);
  }, [session, tick]);

  const { payouts } = useMemo(() => {
    void tick;
    return adminPortalService.listFinanceData(session);
  }, [session, tick]);

  type WalletRow = (typeof wallets)[number];
  const walletColumns: AdminColumn<WalletRow>[] = [
    {
      id: 'account',
      header: 'Account holder',
      sortValue: (w) => w.name,
      cell: (w) => (
        <Link
          to={`/admin/wallets/${w.id}`}
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2.5 font-medium text-[#101828] hover:text-[#1E3A8A] dark:text-slate-100"
        >
          <AdminAvatar src={w.avatarUrl} name={w.name} size="sm" />
          <span>{w.name}</span>
        </Link>
      ),
    },
    {
      id: 'type',
      header: 'Role',
      sortValue: (w) => w.accountType,
      cell: (w) => <span className="capitalize text-[#475569]">{w.accountType}</span>,
    },
    {
      id: 'available',
      header: 'Available balance',
      align: 'right',
      sortValue: (w) => w.availableBalanceMinor,
      cell: (w) => <span className="tabular-nums font-medium">{formatInr(w.availableBalanceMinor)}</span>,
    },
    {
      id: 'promo',
      header: 'Promo / referral credits',
      align: 'right',
      sortValue: (w) => w.promotionalBalanceMinor,
      cell: (w) => (
        <span className="tabular-nums text-[#667085]" title="Non-withdrawable promotional credit">
          {formatInr(w.promotionalBalanceMinor)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (w) => (
        <AdminThreeDotMenu
          label={`Actions for ${w.name}`}
          items={[
            {
              id: 'view',
              label: 'View wallet ledger',
              icon: Eye,
              onSelect: () => navigate(`/admin/wallets/${w.id}`),
            },
            ...(canRefund
              ? [
                  {
                    id: 'adjust',
                    label: 'Adjust balance',
                    icon: Wallet,
                    onSelect: () => {
                      setUserId(w.id);
                      setLedgerOpen(true);
                    },
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  const payoutColumns: AdminColumn<AdminPayoutItem>[] = [
    {
      id: 'id',
      header: 'Payout',
      sortValue: (p) => p.id,
      cell: (p) => <span className="font-mono text-[13px] font-medium">{p.id}</span>,
    },
    {
      id: 'provider',
      header: 'Provider',
      sortValue: (p) => p.providerName,
      cell: (p) => (
        <div>
          <p className="font-medium text-[#101828] dark:text-slate-100">{p.providerName}</p>
          <p className="text-[12px] text-[#667085]">UPI: {p.upiHandleMasked}</p>
        </div>
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      align: 'right',
      sortValue: (p) => p.amountMinor,
      cell: (p) => <span className="tabular-nums font-medium">{formatInr(p.amountMinor)}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (p) => p.status,
      cell: (p) => <AdminStatusPill status={p.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (p) =>
        p.status === 'pending' && canApprove ? (
          <AdminThreeDotMenu
            label={`Payout actions for ${p.id}`}
            items={[
              {
                id: 'release',
                label: 'Release payout',
                icon: CheckCircle2,
                onSelect: () => setPayoutModal({ payout: p, decision: 'completed' }),
              },
              {
                id: 'hold',
                label: 'Hold payout',
                icon: CircleMinus,
                destructive: true,
                onSelect: () => setPayoutModal({ payout: p, decision: 'failed' }),
              },
            ]}
          />
        ) : (
          <span className="text-[12.5px] text-[#667085]">
            {p.processedAt ? formatDateShort(p.processedAt) : '—'}
          </span>
        ),
    },
  ];

  const handleLedgerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      adminPortalService.recordWalletAdjustmentLedger(session, {
        userId,
        amountRupees: Number(amountRupees),
        direction,
        reason,
      });
      setReason('');
      setLedgerOpen(false);
      setTick((t) => t + 1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to post ledger entry.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#101828] dark:text-slate-100">
            Wallets &amp; Payouts
          </h1>
          <p className="mt-0.5 text-[14px] text-[#667085] dark:text-slate-400">
            Separate withdrawable funds from non-withdrawable promotional credits.
          </p>
        </div>
        {canRefund && (
          <Button variant="primary" size="sm" onClick={() => setLedgerOpen(true)}>
            <Plus size={15} className="mr-1.5" /> Adjust wallet
          </Button>
        )}
      </div>

      <AdminAnimatedTabs
        activeTab={tab}
        onChange={(next) => setTab(next as 'wallets' | 'payouts')}
        tabs={[
          { id: 'wallets', label: 'Account wallets', count: wallets.length },
          { id: 'payouts', label: 'Provider payouts', count: payouts.length },
        ]}
      />

      {tab === 'wallets' ? (
        <AdminDataTable
          rows={wallets}
          columns={walletColumns}
          searchPlaceholder="Search wallets..."
          exportFilename="rahi-wallets.csv"
          canExport={canExport}
          onRowClick={(w) => navigate(`/admin/wallets/${w.id}`)}
        />
      ) : (
        <AdminDataTable
          rows={payouts}
          columns={payoutColumns}
          searchPlaceholder="Search payouts..."
          exportFilename="rahi-payouts.csv"
          canExport={canExport}
        />
      )}

      <AdminModerationDialog
        open={Boolean(payoutModal)}
        onOpenChange={(o) => !o && setPayoutModal(null)}
        title={
          payoutModal?.decision === 'completed'
            ? `Release ${formatInr(payoutModal.payout.amountMinor)} to ${payoutModal.payout.providerName}?`
            : `Hold payout ${payoutModal?.payout.id ?? ''}?`
        }
        description="Settlement updates are logged permanently with administrator identity."
        confirmLabel={payoutModal?.decision === 'completed' ? 'Release payout' : 'Hold payout'}
        destructive={payoutModal?.decision === 'failed'}
        requireReason={payoutModal?.decision === 'failed'}
        onConfirm={async ({ reason: note }) => {
          if (!payoutModal) return;
          adminPortalService.processPayoutDecision(
            session,
            payoutModal.payout.id,
            payoutModal.decision,
            note,
          );
          setTick((t) => t + 1);
        }}
      />

      <AdminDetailDrawer
        open={ledgerOpen}
        onOpenChange={setLedgerOpen}
        title="Wallet balance adjustment"
        subtitle="Creates an audited transaction entry."
      >
        <form onSubmit={handleLedgerSubmit} className="space-y-4">
          {formError && <AdminErrorState message={formError} />}
          <div>
            <label className="mb-1.5 block text-[13px] font-medium">User ID</label>
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Direction</label>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as 'credit' | 'debit')}
                className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="credit">Credit (+)</option>
                <option value="debit">Debit (-)</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-medium">Amount (₹)</label>
              <input
                type="number"
                min={1}
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium">Audit reason *</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Unlock refund adjustment"
              className="w-full rounded-[8px] border border-[#EAECF0] p-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <Button type="submit" variant="primary" size="md" fullWidth>
            Confirm adjustment
          </Button>
        </form>
      </AdminDetailDrawer>
    </div>
  );
}

export function AdminWalletDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAdminAuthStore((s) => s.session);

  const state = useMemo(() => {
    if (!id) return { error: 'Missing wallet identifier.' };
    try {
      return { data: adminPortalService.getWalletDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Wallet not found.' };
    }
  }, [session, id]);

  if (state.error || !state.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/wallets"
          backLabel="Wallets & Payouts"
          items={[{ label: 'Wallets & Payouts', to: '/admin-portal/wallets' }, { label: 'Not Found' }]}
        />
        <AdminErrorState message={state.error ?? 'Wallet could not be loaded.'} />
      </div>
    );
  }

  const { wallet, transactions, payouts } = state.data;

  return (
    <div className="space-y-5">
      <AdminBreadcrumb
        backTo="/admin-portal/wallets"
        backLabel="Wallets & Payouts"
        items={[{ label: 'Wallets & Payouts', to: '/admin-portal/wallets' }, { label: wallet.name }]}
      />

      <AdminSectionCard>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AdminAvatar src={wallet.avatarUrl} name={wallet.name} size="lg" />
            <div>
              <h1 className="text-[22px] font-semibold text-[#101828] dark:text-slate-100">
                {wallet.name}
              </h1>
              <p className="text-[13px] capitalize text-[#667085]">
                {wallet.accountType} wallet · {wallet.id}
              </p>
            </div>
          </div>
          <div className="flex gap-6 text-right">
            <div>
              <p className="text-[12px] text-[#667085]">Available balance</p>
              <p className="text-[26px] font-medium tabular-nums text-[#101828] dark:text-slate-100">
                {formatInr(wallet.availableBalanceMinor)}
              </p>
            </div>
            <div>
              <p className="text-[12px] text-[#667085]">Promo / referral credits</p>
              <p className="text-[26px] font-medium tabular-nums text-[#15803D]">
                {formatInr(wallet.promotionalBalanceMinor)}
              </p>
            </div>
          </div>
        </div>
      </AdminSectionCard>

      <AdminSectionCard title="Wallet transactions & withdrawals">
        {transactions.length === 0 && payouts.length === 0 ? (
          <AdminEmptyState
            title="No wallet activity"
            description="Credits, debits, refunds, and payouts appear here."
          />
        ) : (
          <div className="divide-y divide-[#EAECF0] dark:divide-slate-800">
            {payouts.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-3.5">
                <div>
                  <p className="text-[14px] font-medium">Payout · {p.id}</p>
                  <p className="text-[12px] text-[#667085]">{p.upiHandleMasked} · {formatDateTime(p.requestedAt)}</p>
                </div>
                <div className="text-right">
                  <p className="tabular-nums font-medium">{formatInr(p.amountMinor)}</p>
                  <AdminStatusPill status={p.status} />
                </div>
              </div>
            ))}
            {transactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between py-3.5">
                <div>
                  <p className="text-[14px] font-medium">{t.listingTitle || t.purpose.replace(/_/g, ' ')}</p>
                  <p className="text-[12px] text-[#667085]">{t.receiptNumber} · {formatDateTime(t.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="tabular-nums font-medium">{formatInr(t.amountMinor)}</p>
                  <AdminStatusPill status={t.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminSectionCard>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 9. REFERRALS & REWARDS MODULE
// -----------------------------------------------------------------------------

export function AdminReferralsPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canEdit = hasAdminPermission(role, 'referrals', 'edit');
  const canExport = hasAdminPermission(role, 'referrals', 'export');

  const [tick, setTick] = useState(0);
  const { referrals, config, suspiciousIds } = useMemo(() => {
    void tick;
    return adminPortalService.getReferralsAdminData(session);
  }, [session, tick]);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [draftConfig, setDraftConfig] = useState<ReferralCampaignConfig>(config);

  type RefRow = (typeof referrals)[number];
  const columns: AdminColumn<RefRow>[] = [
    {
      id: 'referrer',
      header: 'Referrer',
      sortValue: (r) => r.referrerUserId,
      cell: (r) => <span className="font-mono text-[13px] text-[#475569]">{r.referrerUserId}</span>,
    },
    {
      id: 'referred',
      header: 'Referred customer',
      sortValue: (r) => r.referredName,
      cell: (r) => (
        <Link
          to={`/admin/referrals/${r.id}`}
          onClick={(e) => e.stopPropagation()}
          className="font-medium text-[#101828] hover:text-[#1E3A8A] dark:text-slate-100"
        >
          {r.referredName}
        </Link>
      ),
    },
    {
      id: 'code',
      header: 'Code',
      sortValue: (r) => r.referralCode,
      cell: (r) => <span className="font-mono text-[12.5px] text-[#667085]">{r.referralCode}</span>,
    },
    {
      id: 'reward',
      header: 'Reward',
      align: 'right',
      sortValue: (r) => r.rewardMinor,
      cell: (r) => <span className="tabular-nums font-medium">{formatInr(r.rewardMinor)}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      cell: (r) => (
        <div className="flex items-center gap-2">
          <AdminStatusPill status={r.status} />
          {suspiciousIds.includes(r.id) && (
            <span className="inline-flex items-center gap-1 text-[12px] text-[#B45309]">
              <AlertTriangle size={13} /> Flagged
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'created',
      header: 'Date',
      sortValue: (r) => new Date(r.createdAt).getTime(),
      csvValue: (r) => formatDateShort(r.createdAt),
      cell: (r) => <span className="text-[13.5px] text-[#667085]">{formatDateShort(r.createdAt)}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (r) => (
        <AdminThreeDotMenu
          label={`Actions for ${r.referralCode}`}
          items={[
            {
              id: 'view',
              label: 'View referral details',
              icon: Eye,
              onSelect: () => navigate(`/admin/referrals/${r.id}`),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#101828] dark:text-slate-100">
            Referrals &amp; Rewards
          </h1>
          <p className="mt-0.5 text-[14px] text-[#667085] dark:text-slate-400">
            Monitor invite chains, qualification milestones, and promotional wallet credits.
          </p>
        </div>
        {canEdit && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setDraftConfig(config);
              setRulesOpen(true);
            }}
          >
            <SlidersHorizontal size={15} className="mr-1.5" /> Manage rules
          </Button>
        )}
      </div>

      <AdminSummaryStrip
        items={[
          {
            id: 'total',
            label: 'Total referrals',
            value: referrals.length,
            icon: Gift,
            iconColorClass: 'text-[#1E3A8A] dark:text-blue-400',
          },
          {
            id: 'qualified',
            label: 'Qualified referrals',
            value: referrals.filter((r) => r.status === 'rewarded').length,
            icon: CheckCircle2,
            iconColorClass: 'text-[#15803D] dark:text-emerald-400',
          },
          {
            id: 'issued',
            label: 'Rewards issued',
            value: formatInr(
              referrals
                .filter((r) => r.status === 'rewarded')
                .reduce((s, r) => s + r.rewardMinor, 0),
            ),
            icon: IndianRupee,
            iconColorClass: 'text-[#7C3AED] dark:text-violet-400',
          },
          {
            id: 'flagged',
            label: 'Flagged referrals',
            value: suspiciousIds.length,
            icon: AlertTriangle,
            iconColorClass: 'text-[#B45309] dark:text-amber-300',
          },
        ]}
      />

      {/* Compact Read-Only Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] bg-white px-5 py-3.5 text-[13.5px] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <span>
            Reward: <strong className="font-medium">{formatInr(config.rewardAmountMinor)}</strong>
          </span>
          <span>
            Qualifying unlock spend: <strong className="font-medium">{formatInr(config.minBookingMinor)}</strong>
          </span>
          <span>
            Eligibility window: <strong className="font-medium">{config.expiryDays} days</strong>
          </span>
        </div>
        <AdminStatusPill status={config.campaignActive ? 'active' : 'inactive'} />
      </div>

      <AdminDataTable
        rows={referrals}
        columns={columns}
        searchPlaceholder="Search referrals..."
        exportFilename="rahi-referrals.csv"
        canExport={canExport}
        onRowClick={(r) => navigate(`/admin/referrals/${r.id}`)}
      />

      <AdminDetailDrawer
        open={rulesOpen}
        onOpenChange={setRulesOpen}
        title="Manage referral rules"
        subtitle="Changes require confirmation before taking effect."
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-[13px] font-medium">Reward amount (₹)</label>
            <input
              type="number"
              value={Math.round(draftConfig.rewardAmountMinor / 100)}
              onChange={(e) =>
                setDraftConfig((c) => ({ ...c, rewardAmountMinor: Number(e.target.value) * 100 }))
              }
              className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium">Min qualifying spend (₹)</label>
            <input
              type="number"
              value={Math.round(draftConfig.minBookingMinor / 100)}
              onChange={(e) =>
                setDraftConfig((c) => ({ ...c, minBookingMinor: Number(e.target.value) * 100 }))
              }
              className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium">Eligibility window (days)</label>
            <input
              type="number"
              value={draftConfig.expiryDays}
              onChange={(e) =>
                setDraftConfig((c) => ({ ...c, expiryDays: Number(e.target.value) }))
              }
              className="h-9 w-full rounded-[8px] border border-[#EAECF0] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <label className="flex items-center gap-2 text-[13.5px]">
            <input
              type="checkbox"
              checked={draftConfig.campaignActive}
              onChange={(e) =>
                setDraftConfig((c) => ({ ...c, campaignActive: e.target.checked }))
              }
              className="accent-[#1E3A8A]"
            />
            <span>Programme active</span>
          </label>
          <Button variant="primary" size="md" fullWidth onClick={() => setConfirmSaveOpen(true)}>
            Review &amp; save rules
          </Button>
        </div>
      </AdminDetailDrawer>

      <AdminModerationDialog
        open={confirmSaveOpen}
        onOpenChange={setConfirmSaveOpen}
        title="Confirm referral rule changes?"
        description="Updated rules affect all future referral qualifications and are logged in the Admin Audit Log."
        confirmLabel="Confirm changes"
        requireReason={false}
        onConfirm={async () => {
          adminPortalService.updateReferralConfig(session, draftConfig);
          setRulesOpen(false);
          setTick((t) => t + 1);
        }}
      />
    </div>
  );
}

export function AdminReferralDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAdminAuthStore((s) => s.session);
  const [tick, setTick] = useState(0);
  const [flagModal, setFlagModal] = useState(false);

  const state = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing referral ID.' };
    try {
      return { data: adminPortalService.getReferralDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Referral not found.' };
    }
  }, [session, id, tick]);

  if (state.error || !state.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/referrals"
          backLabel="Referrals & Rewards"
          items={[{ label: 'Referrals & Rewards', to: '/admin-portal/referrals' }, { label: 'Not Found' }]}
        />
        <AdminErrorState message={state.error ?? 'Referral record not found.'} />
      </div>
    );
  }

  const { referral, referrer, referredUser, rewardTx, flagged, canEdit } = state.data;

  return (
    <div className="space-y-5">
      <AdminBreadcrumb
        backTo="/admin-portal/referrals"
        backLabel="Referrals & Rewards"
        items={[{ label: 'Referrals & Rewards', to: '/admin-portal/referrals' }, { label: referral.referralCode }]}
      />

      <AdminSectionCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-[22px] font-semibold text-[#101828] dark:text-slate-100">
                {referral.referralCode}
              </h1>
              <AdminStatusPill status={referral.status} />
              {flagged && (
                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#B45309]">
                  <AlertTriangle size={14} /> Fraud review flagged
                </span>
              )}
            </div>
            <p className="mt-1 text-[13.5px] text-[#667085]">
              Reward: {formatInr(referral.rewardMinor)} · Invited {formatDateTime(referral.createdAt)}
            </p>
          </div>
          {canEdit && (
            <Button variant="secondary" size="sm" onClick={() => setFlagModal(true)}>
              {flagged ? 'Clear fraud flag' : 'Flag for review'}
            </Button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#EAECF0] pt-4 sm:grid-cols-2 dark:border-slate-800">
          <div>
            <p className="text-[12px] text-[#667085]">Referrer</p>
            <Link to={`/admin/customers/${referrer.id}`} className="mt-1 flex items-center gap-2 font-medium text-[#1E3A8A] hover:underline">
              <AdminAvatar src={referrer.avatarUrl} name={referrer.name} size="sm" />
              <span>{referrer.name}</span>
            </Link>
          </div>
          <div>
            <p className="text-[12px] text-[#667085]">Referred customer</p>
            {referredUser ? (
              <Link to={`/admin/customers/${referredUser.id}`} className="mt-1 flex items-center gap-2 font-medium text-[#1E3A8A] hover:underline">
                <AdminAvatar src={referredUser.avatarUrl} name={referredUser.name} size="sm" />
                <span>{referredUser.name}</span>
              </Link>
            ) : (
              <p className="mt-1 text-[14px]">{referral.referredName}</p>
            )}
          </div>
        </div>
      </AdminSectionCard>

      <AdminSectionCard title="Qualification & reward events">
        <div className="space-y-3 text-[13.5px]">
          <div className="flex justify-between">
            <span>Invitation generated</span>
            <span className="text-[#667085]">{formatDateTime(referral.createdAt)}</span>
          </div>
          {referral.registeredAt && (
            <div className="flex justify-between">
              <span>Referred customer registered</span>
              <span className="text-[#667085]">{formatDateTime(referral.registeredAt)}</span>
            </div>
          )}
          {referral.rewardedAt && (
            <div className="flex justify-between">
              <span>Reward credited ({rewardTx?.receiptNumber ?? 'Wallet'})</span>
              <span className="text-[#15803D]">{formatDateTime(referral.rewardedAt)}</span>
            </div>
          )}
        </div>
      </AdminSectionCard>

      <AdminModerationDialog
        open={flagModal}
        onOpenChange={setFlagModal}
        title={flagged ? 'Clear suspicious referral flag?' : 'Flag referral for fraud review?'}
        description="Fraud decisions are recorded permanently in the Admin Audit Log."
        confirmLabel={flagged ? 'Clear flag' : 'Flag referral'}
        destructive={!flagged}
        requireReason
        onConfirm={async ({ reason }) => {
          adminPortalService.toggleSuspiciousReferral(session, referral.id, !flagged, reason);
          setTick((t) => t + 1);
        }}
      />
    </div>
  );
}


export { AdminSupportPage, AdminSupportDetailPage } from './AdminSupportWorkspacePage';
export { AdminNotificationsPage } from './AdminNotificationsWorkspacePage';
export { AdminReportsPage, AdminReportDetailPage } from './AdminReportsWorkspacePage';
