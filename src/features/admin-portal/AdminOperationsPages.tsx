import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  CircleMinus,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Gift,
  IndianRupee,
  Info,
  MessageSquare,
  Plus,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Star,
  Trash2,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore, usePersistedAdminTab } from './useAdminAuthStore';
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
  AdminAvatar,
  AdminBreadcrumb,
  AdminCategoryIndicator,
  AdminModerationDialog,
  AdminSectionCard,
  AdminSummaryStrip,
  AdminTabPanelContainer,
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
                  label: 'Remove review',
                  icon: Trash2,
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
          title={
            modModal.action === 'remove'
              ? 'Remove review?'
              : modModal.action === 'hide'
                ? 'Hide review from public view?'
                : modModal.action === 'investigate'
                  ? 'Mark review under investigation?'
                  : 'Restore review?'
          }
          description="Contact unlock is not treated as verified service fulfilment. Honest negative ratings must remain intact."
          confirmLabel={
            modModal.action === 'remove'
              ? 'Remove review'
              : modModal.action === 'hide'
                ? 'Hide review'
                : modModal.action === 'investigate'
                  ? 'Mark investigating'
                  : 'Restore review'
          }
          tone={
            modModal.action === 'remove'
              ? 'destructive'
              : modModal.action === 'hide'
                ? 'warning'
                : 'primary'
          }
          icon={modModal.action === 'remove' ? Trash2 : EyeOff}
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
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [modAction, setModAction] = useState<
    'dismiss' | 'remove' | 'hide' | 'restore' | 'investigate' | null
  >(null);

  useEffect(() => {
    if (!actionsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target as Node)) {
        setActionsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActionsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [actionsOpen]);

  const state = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing review identifier.' };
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
          items={[{ label: 'Not Found' }]}
        />
        <AdminErrorState message={state.error ?? 'Review could not be found.'} />
      </div>
    );
  }

  const { review, canModerate } = state.data;

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

  const validActions = [
    ...(review.moderationStatus !== 'published'
      ? [
          {
            id: 'restore' as const,
            label: 'Restore review',
            icon: RotateCcw,
            iconClass: 'text-[#15803D] dark:text-emerald-400',
            textClass: 'text-[#0F172A] dark:text-slate-100',
          },
        ]
      : []),
    ...(review.moderationStatus !== 'hidden'
      ? [
          {
            id: 'hide' as const,
            label: 'Hide review',
            icon: EyeOff,
            iconClass: 'text-[#B45309] dark:text-amber-300',
            textClass: 'text-[#0F172A] dark:text-slate-100',
          },
        ]
      : []),
    ...(review.moderationStatus !== 'investigating'
      ? [
          {
            id: 'investigate' as const,
            label: 'Mark investigating',
            icon: ShieldAlert,
            iconClass: 'text-[#1E3A8A] dark:text-blue-400',
            textClass: 'text-[#0F172A] dark:text-slate-100',
          },
        ]
      : []),
    ...(review.moderationStatus !== 'removed'
      ? [
          {
            id: 'remove' as const,
            label: 'Remove review',
            icon: Trash2,
            iconClass: 'text-[#DC2626] dark:text-rose-400',
            textClass: 'text-[#DC2626] dark:text-rose-400',
            dividerBefore: true,
          },
        ]
      : []),
  ];

  const dialogCopy: Record<
    'dismiss' | 'remove' | 'hide' | 'restore' | 'investigate',
    { title: string; description: string; confirmLabel: string; tone: 'primary' | 'warning' | 'destructive' }
  > = {
    restore: {
      title: 'Restore review to public listing',
      description: 'Restores customer review visibility and clears any active report flags.',
      confirmLabel: 'Restore review',
      tone: 'primary',
    },
    dismiss: {
      title: 'Dismiss review flag',
      description: 'Keeps this review published and clears the moderation report.',
      confirmLabel: 'Dismiss flag',
      tone: 'primary',
    },
    hide: {
      title: 'Hide review from public view',
      description:
        'Temporarily hides the review while preserving the original rating record and audit trail.',
      confirmLabel: 'Hide review',
      tone: 'warning',
    },
    investigate: {
      title: 'Flag review for investigation',
      description: 'Marks this review under investigation for compliance audit.',
      confirmLabel: 'Mark investigating',
      tone: 'primary',
    },
    remove: {
      title: 'Remove review for policy violation',
      description:
        'Permanently removes this review for verified policy violations—never remove for honest negative feedback.',
      confirmLabel: 'Remove review',
      tone: 'destructive',
    },
  };

  return (
    <div className="space-y-4">
      <AdminBreadcrumb
        backTo="/admin-portal/reviews"
        backLabel="Reviews & Ratings"
        items={[{ label: 'Review details' }]}
      />

      {feedback && (
        <div className="rounded-[8px] bg-[#F0FDF4] px-4 py-2.5 text-[13px] font-medium text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Unified Review Container */}
      <div className="rounded-[8px] bg-white p-5 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
        {/* Header Row */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1F5F9] pb-4 dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <AdminAvatar src={review.customerAvatar} name={review.customerName} size="md" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                {review.customerId ? (
                  <h1 className="text-[19px] font-semibold text-[#101828] dark:text-slate-100">
                    <Link
                      to={`/admin/customers/${review.customerId}`}
                      className="inline-flex items-center gap-1 hover:text-[#1E3A8A] hover:underline dark:hover:text-blue-300"
                    >
                      <span>{review.customerName}</span>
                      <ExternalLink size={13} className="opacity-60" />
                    </Link>
                  </h1>
                ) : (
                  <h1 className="text-[19px] font-semibold text-[#101828] dark:text-slate-100">
                    {review.customerName}
                  </h1>
                )}
                <AdminStatusPill status={review.moderationStatus} />
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#64748B] dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium text-[#B45309] dark:text-amber-300">
                  <Star size={14} className="fill-[#F59E0B] text-[#F59E0B]" />
                  <span className="tabular-nums">{review.rating.toFixed(1)}</span>
                  <span className="font-normal text-[#64748B]">/ 5.0</span>
                </span>
                <span className="tabular-nums">{formatDateTime(review.createdAt)}</span>
              </div>
            </div>
          </div>

          {canModerate && validActions.length > 0 && (
            <div ref={actionsRef} className="relative">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActionsOpen((v) => !v)}
                className="h-[36px] min-h-0 gap-1.5 rounded-[6px] px-3"
              >
                <span>Actions</span>
                <ChevronDown size={14} />
              </Button>
              {actionsOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-40 mt-1.5 w-52 rounded-[8px] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-700"
                >
                  {validActions.map((act) => {
                    const ActIcon = act.icon;
                    return (
                      <div key={act.id}>
                        {act.dividerBefore && (
                          <div className="my-1 h-px bg-[#F1F5F9] dark:bg-slate-800" />
                        )}
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setActionsOpen(false);
                            setModAction(act.id);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium hover:bg-[#F8FAFC] cursor-pointer dark:hover:bg-slate-800 ${act.textClass}`}
                        >
                          <ActIcon size={15} strokeWidth={1.75} className={act.iconClass} />
                          <span>{act.label}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Review Content */}
        <div className="py-5">
          <p className="text-[15px] leading-relaxed text-[#101828] dark:text-slate-100">
            {review.comment}
          </p>

          {review.providerReply && (
            <div className="mt-4 border-l-2 border-[#1E3A8A] pl-3.5 text-[13.5px]">
              <p className="text-[12.5px] font-medium text-[#1E3A8A] dark:text-blue-300">
                Provider reply
              </p>
              <p className="mt-0.5 text-[#334155] dark:text-slate-300">{review.providerReply}</p>
            </div>
          )}

          {review.reportedReason && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-[6px] bg-[#FEF2F2] px-3 py-1.5 text-[12.5px] font-medium text-[#DC2626] dark:bg-rose-950/30 dark:text-rose-300">
              <Flag size={13.5} />
              <span>Flagged: {review.reportedReason}</span>
            </div>
          )}
        </div>

        {/* Compact Context Information Grid */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#F1F5F9] py-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
          <div>
            <p className="text-[12px] text-[#64748B]">Service</p>
            <Link
              to={`/admin/listings/${review.listingId}`}
              className="mt-1 inline-flex items-center gap-1 text-[13.5px] font-medium text-[#1E3A8A] hover:underline dark:text-blue-300"
            >
              <span>{review.listingTitle}</span>
              <ExternalLink size={12} />
            </Link>
          </div>
          <div>
            <p className="text-[12px] text-[#64748B]">Provider</p>
            <Link
              to={`/admin/providers/${review.providerId}`}
              className="mt-1 inline-flex items-center gap-1 text-[13.5px] font-medium text-[#1E3A8A] hover:underline dark:text-blue-300"
            >
              <span>{review.providerName}</span>
              <ExternalLink size={12} />
            </Link>
          </div>
          <div>
            <p className="text-[12px] text-[#64748B]">Category</p>
            <div className="mt-1">
              <AdminCategoryIndicator category={review.category} />
            </div>
          </div>
          <div>
            <p className="text-[12px] text-[#64748B]">Unlock status</p>
            <p className="mt-1 text-[13.5px] font-medium text-[#0F172A] dark:text-slate-100">
              {review.verifiedContact ? 'Contact unlocked' : 'No prior unlock'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-[#F1F5F9] py-2.5 text-[12px] text-[#64748B] dark:border-slate-800">
          <Info size={13.5} className="shrink-0" />
          <span>
            Neither a paid contact unlock nor a customer review verifies offline service fulfilment.
          </span>
        </div>

        {/* Moderation History inside same container separated by divider */}
        <div className="border-t border-[#EAECF0] pt-5 dark:border-slate-800">
          <h2 className="mb-3.5 text-[15px] font-semibold text-[#101828] dark:text-slate-100">
            Moderation history
          </h2>
          {review.moderationHistory.length === 0 ? (
            <p className="text-[13px] text-[#64748B]">No moderation actions recorded yet.</p>
          ) : (
            <ol className="relative ml-3.5 space-y-3.5 border-l border-[#E2E8F0] pl-5 dark:border-slate-800">
              {review.moderationHistory.map((h) => {
                const lower = h.title.toLowerCase();
                const Icon = lower.includes('remove')
                  ? Trash2
                  : lower.includes('hide')
                    ? EyeOff
                    : lower.includes('investigate')
                      ? ShieldAlert
                      : CheckCircle2;
                const iconTone = lower.includes('remove')
                  ? 'bg-[#FEF2F2] text-[#DC2626]'
                  : lower.includes('hide')
                    ? 'bg-[#FFFBEB] text-[#B45309]'
                    : lower.includes('investigate')
                      ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'bg-[#ECFDF5] text-[#15803D]';

                return (
                  <li key={h.id} className="relative flex items-start justify-between gap-4">
                    <span
                      className={`absolute -left-[33px] top-0 flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-white dark:ring-slate-900 ${iconTone}`}
                    >
                      <Icon size={12.5} strokeWidth={1.85} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-medium capitalize text-[#0F172A] dark:text-slate-100">
                        {h.title}
                      </p>
                      <p className="text-[12.5px] text-[#64748B]">
                        {h.detail} · {h.actor}
                      </p>
                    </div>
                    <span className="shrink-0 text-[12px] text-[#64748B] tabular-nums">
                      {formatDateTime(h.at)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>

      {modAction && (
        <AdminModerationDialog
          open={Boolean(modAction)}
          onOpenChange={(o) => !o && setModAction(null)}
          title={dialogCopy[modAction].title}
          description={dialogCopy[modAction].description}
          confirmLabel={dialogCopy[modAction].confirmLabel}
          tone={dialogCopy[modAction].tone}
          requireReason={modAction === 'remove' || modAction === 'hide'}
          showReasonInput
          reasonLabel={
            modAction === 'remove' || modAction === 'hide'
              ? 'Moderation reason (required)'
              : 'Optional note for audit log'
          }
          onConfirm={async ({ reason }) => {
            adminPortalService.moderateReview(session, review.id, modAction, reason);
            if (modAction === 'remove') navigate('/admin-portal/reviews');
            else {
              setTick((t) => t + 1);
              notify('Review moderation status updated.');
            }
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
    .filter((t) => t.purpose === 'booking_payment' && t.status === 'succeeded')
    .reduce((s, t) => s + (t.commissionAmountMinor ?? 0), 0);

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
          <p className="capitalize text-[12px] text-[#667085]">
            {t.method ? t.method.replace(/_/g, ' ') : 'Online payment'}
          </p>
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
          Audit customer booking payments, Raahi commissions, provider settlements, refunds, and referral credits.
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
              { value: 'booking_payment', label: 'Booking payment' },
              { value: 'provider_settlement', label: 'Provider settlement' },
              { value: 'listing_publish', label: 'Listing publish' },
              { value: 'booking_refund', label: 'Booking refund' },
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
              <h1 className="font-mono text-[22px] font-semibold text-[#101828] dark:text-slate-100">
                {tx.receiptNumber}
              </h1>
              <AdminStatusPill status={effectiveStatus} />
            </div>
            <p className="mt-1 text-[14px] text-[#667085]">{revenueClassification}</p>
          </div>
          <p className="text-[22px] font-semibold tabular-nums text-[#101828] dark:text-slate-100">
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
  const [tab, setTab] = usePersistedAdminTab<'wallets' | 'payouts'>('wallets', 'wallets');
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

      <AdminTabPanelContainer
        activeTab={tab}
        onChange={(next) => setTab(next as 'wallets' | 'payouts')}
        tabs={[
          { id: 'wallets', label: 'Account wallets', icon: Wallet },
          { id: 'payouts', label: 'Provider payouts', icon: IndianRupee },
        ]}
      >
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
      </AdminTabPanelContainer>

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
              <h1 className="adm-page-title text-[#101828] dark:text-slate-100">
                {wallet.name}
              </h1>
              <p className="text-[13px] capitalize text-[#667085]">
                {wallet.accountType} wallet · {wallet.id}
              </p>
            </div>
          </div>
          <div className="flex gap-6 text-right">
            <div>
              <p className="text-[12.5px] font-medium text-[#667085]">Available balance</p>
              <p className="text-[24px] font-semibold tabular-nums text-[#101828] dark:text-slate-100">
                {formatInr(wallet.availableBalanceMinor)}
              </p>
            </div>
            <div>
              <p className="text-[12.5px] font-medium text-[#667085]">Promo / referral credits</p>
              <p className="text-[24px] font-semibold tabular-nums text-[#15803D]">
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
