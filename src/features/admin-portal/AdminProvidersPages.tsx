import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CircleMinus,
  Clock,
  Eye,
  FileCheck2,
  FileText,
  Gift,
  KeyRound,
  Layers,
  LayoutGrid,
  LifeBuoy,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Star,
  Store,
  UserCheck,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Listing, ServiceCategory } from '@/types/domain';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore, usePersistedAdminTab } from './useAdminAuthStore';
import { adminPortalService } from './adminPortalService';
import {
  AdminDataTable,
  AdminEmptyState,
  AdminErrorState,
  AdminSkeletonBlock,
  AdminStatusPill,
  usePersistedFilters,
  type AdminColumn,
} from './AdminPrimitives';
import {
  AdminAccountActivityTimeline,
  AdminAvatar,
  AdminBreadcrumb,
  AdminCategoryIndicator,
  AdminContactMenu,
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

const PROVIDER_IMPACT: Record<
  'active' | 'suspended' | 'blocked' | 'deactivated',
  string
> = {
  active:
    'Provider listings become discoverable again and can receive new paid contact unlocks.',
  suspended:
    'Temporarily hides active listings from new paid unlocks until review date. Existing customer connections, wallet balance, and financial/audit history remain preserved.',
  deactivated:
    'Temporarily unpublishes active services without confiscating wallet balances or deleting historical records.',
  blocked:
    'Permanently restricts marketplace access and disables new customer unlocks due to policy violation. Existing connections and ledger records are retained.',
};

export function AdminProvidersPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canSuspend = hasAdminPermission(role, 'providers', 'suspend');
  const canEdit = hasAdminPermission(role, 'providers', 'edit');
  const canExport = hasAdminPermission(role, 'providers', 'export');

  const [tick, setTick] = useState(0);
  const [filters, setFilters, resetFilters] = usePersistedFilters('providers', {
    category: 'all',
    verification: 'all',
    status: 'all',
    location: 'all',
    date: 'all',
  });

  const [modModal, setModModal] = useState<{
    providerId: string;
    name: string;
    action: 'suspend' | 'deactivate' | 'block' | 'reactivate' | 'unblock';
  } | null>(null);
  const [noteModal, setNoteModal] = useState<{ providerId: string; name: string } | null>(null);

  const allProviders = useMemo(() => {
    void tick;
    return adminPortalService.listProviders(session);
  }, [session, tick]);

  const locationOptions = useMemo(() => {
    const cities = new Set(allProviders.map((p) => p.city || 'Indore'));
    return ['all', ...Array.from(cities)];
  }, [allProviders]);

  const filteredProviders = useMemo(() => {
    const now = Date.now();
    return allProviders.filter((p) => {
      if (filters.category !== 'all' && !p.categories.includes(filters.category as ServiceCategory)) {
        return false;
      }
      if (filters.verification !== 'all' && p.verificationStatus !== filters.verification) {
        return false;
      }
      if (filters.status !== 'all' && p.accountStatus !== filters.status) return false;
      if (filters.location !== 'all' && (p.city || 'Indore') !== filters.location) return false;
      if (filters.date !== 'all') {
        const ageDays = (now - new Date(p.createdAt).getTime()) / 86400000;
        if (filters.date === '7d' && ageDays > 7) return false;
        if (filters.date === '30d' && ageDays > 30) return false;
      }
      return true;
    });
  }, [allProviders, filters]);

  const summaryItems = [
    {
      id: 'total',
      label: 'Total providers',
      value: allProviders.length,
      icon: Store,
      iconColorClass: 'text-[#1E3A8A] dark:text-blue-400',
      active: filters.status === 'all' && filters.verification === 'all',
      onClick: () => setFilters({ ...filters, status: 'all', verification: 'all' }),
    },
    {
      id: 'verified',
      label: 'Verified providers',
      value: allProviders.filter((p) => p.verificationStatus === 'approved').length,
      icon: ShieldCheck,
      iconColorClass: 'text-[#15803D] dark:text-emerald-400',
      active: filters.verification === 'approved',
      onClick: () => setFilters({ ...filters, status: 'all', verification: 'approved' }),
    },
    {
      id: 'pending',
      label: 'Pending verification',
      value: allProviders.filter(
        (p) => p.verificationStatus === 'pending' || p.verificationStatus === 'info_required',
      ).length,
      icon: Clock,
      iconColorClass: 'text-[#D97706] dark:text-amber-300',
      active: filters.verification === 'pending',
      onClick: () => setFilters({ ...filters, status: 'all', verification: 'pending' }),
    },
    {
      id: 'restricted',
      label: 'Restricted accounts',
      value: allProviders.filter((p) => p.accountStatus !== 'active').length,
      icon: ShieldBan,
      iconColorClass: 'text-[#DC2626] dark:text-rose-400',
      active: filters.status !== 'all',
      onClick: () =>
        setFilters({
          ...filters,
          verification: 'all',
          status: filters.status === 'suspended' ? 'all' : 'suspended',
        }),
    },
  ];

  type Row = (typeof filteredProviders)[number];

  const columns: AdminColumn<Row>[] = [
    {
      id: 'provider',
      header: 'Provider',
      sortValue: (p) => p.displayName,
      csvValue: (p) => `${p.displayName} (${p.displayPhone})`,
      cell: (p) => (
        <Link
          to={`/admin/providers/${p.id}`}
          onClick={(e) => e.stopPropagation()}
          className="group flex items-center gap-3 py-1"
        >
          <AdminAvatar src={p.avatarUrl} name={p.displayName} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-[#0F172A] transition-colors group-hover:text-[#1E3A8A] dark:text-slate-100 dark:group-hover:text-blue-300">
              {p.displayName}
            </p>
            <p className="truncate text-[12.5px] font-normal text-[#64748B] dark:text-slate-400">
              {p.displayPhone}
            </p>
          </div>
        </Link>
      ),
    },
    {
      id: 'business',
      header: 'Business',
      sortValue: (p) => p.businessName ?? 'Individual',
      cell: (p) => (
        <span
          title={p.businessName ?? 'Independent Partner'}
          className="block max-w-[160px] truncate text-[14px] font-normal text-[#0F172A] dark:text-slate-200"
        >
          {p.businessName ?? 'Independent Partner'}
        </span>
      ),
    },
    {
      id: 'categories',
      header: 'Services',
      sortValue: (p) => p.categories.join(', '),
      cell: (p) => (
        <div className="flex flex-wrap items-center gap-2">
          {p.categories.map((cat) => (
            <AdminCategoryIndicator key={cat} category={cat} />
          ))}
        </div>
      ),
    },
    {
      id: 'location',
      header: 'Location',
      sortValue: (p) => p.locationLabel,
      cell: (p) => (
        <span className="text-[14px] font-normal text-[#475569] dark:text-slate-300">
          {p.locationLabel}
        </span>
      ),
    },
    {
      id: 'listings',
      header: 'Listings',
      align: 'right',
      sortValue: (p) => p.activeListingsCount,
      cell: (p) => (
        <span className="tabular-nums text-[14px] font-normal">{p.activeListingsCount}</span>
      ),
    },
    {
      id: 'unlocks',
      header: 'Unlocks',
      align: 'right',
      sortValue: (p) => p.paidDetailUnlocksCount,
      cell: (p) => (
        <span className="tabular-nums text-[14px] font-normal">{p.paidDetailUnlocksCount}</span>
      ),
    },
    {
      id: 'connections',
      header: 'Connections',
      align: 'right',
      sortValue: (p) => p.customerConnectionsCount,
      cell: (p) => (
        <span className="tabular-nums text-[14px] font-normal">
          {p.customerConnectionsCount}
        </span>
      ),
    },
    {
      id: 'rating',
      header: 'Rating',
      align: 'right',
      sortValue: (p) => p.ratingAverage,
      cell: (p) => (
        <span className="inline-flex items-center gap-1 tabular-nums text-[14px] font-normal">
          <Star size={14} strokeWidth={1.6} className="text-[#D97706]" />
          <span>{p.ratingAverage.toFixed(1)}</span>
          <span className="text-[12px] text-[#64748B]">({p.reviewCount})</span>
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Joined',
      sortValue: (p) => new Date(p.createdAt).getTime(),
      csvValue: (p) => formatDateShort(p.createdAt),
      cell: (p) => (
        <span className="whitespace-nowrap text-[14px] font-normal text-[#64748B]">
          {formatDateShort(p.createdAt)}
        </span>
      ),
    },
    {
      id: 'verification',
      header: 'KYC',
      sortValue: (p) => p.verificationStatus,
      cell: (p) => <AdminStatusPill status={p.verificationStatus} />,
    },
    {
      id: 'accountStatus',
      header: 'Status',
      sortValue: (p) => p.accountStatus,
      cell: (p) => <AdminStatusPill status={p.accountStatus} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (p) => {
        const items: ThreeDotMenuItem[] = [
          {
            id: 'view-profile',
            label: 'View profile',
            icon: Eye,
            onSelect: () => navigate(`/admin/providers/${p.id}`),
          },
          {
            id: 'view-services',
            label: 'View services',
            icon: Layers,
            onSelect: () => navigate(`/admin/providers/${p.id}?tab=services`),
          },
          {
            id: 'contact',
            label: 'Contact provider',
            icon: MessageSquare,
            onSelect: () => navigate(`/admin/providers/${p.id}`),
          },
          {
            id: 'review-kyc',
            label: 'Review verification',
            icon: FileCheck2,
            onSelect: () => navigate(`/admin/providers/${p.id}?tab=verification`),
          },
          ...(canEdit
            ? [
                {
                  id: 'add-note',
                  label: 'Add internal note',
                  icon: FileText,
                  onSelect: () => setNoteModal({ providerId: p.id, name: p.displayName }),
                },
              ]
            : []),
          ...(canSuspend
            ? p.accountStatus === 'active'
              ? [
                  {
                    id: 'suspend',
                    label: 'Suspend account',
                    icon: Clock,
                    dividerBefore: true,
                    onSelect: () =>
                      setModModal({ providerId: p.id, name: p.displayName, action: 'suspend' }),
                  },
                  {
                    id: 'deactivate',
                    label: 'Deactivate account',
                    icon: CircleMinus,
                    onSelect: () =>
                      setModModal({
                        providerId: p.id,
                        name: p.displayName,
                        action: 'deactivate',
                      }),
                  },
                  {
                    id: 'block',
                    label: 'Block provider',
                    icon: ShieldBan,
                    destructive: true,
                    onSelect: () =>
                      setModModal({ providerId: p.id, name: p.displayName, action: 'block' }),
                  },
                ]
              : [
                  {
                    id: 'restore',
                    label:
                      p.accountStatus === 'blocked' ? 'Unblock provider' : 'Reactivate account',
                    icon: UserCheck,
                    dividerBefore: true,
                    onSelect: () =>
                      setModModal({
                        providerId: p.id,
                        name: p.displayName,
                        action: p.accountStatus === 'blocked' ? 'unblock' : 'reactivate',
                      }),
                  },
                ]
            : []),
        ];
        return (
          <AdminThreeDotMenu
            items={items}
            label={`Actions for ${p.displayName}`}
          />
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
          Service providers
        </h1>
        <p className="mt-0.5 text-[14px] font-normal text-[#64748B] dark:text-slate-400">
          Manage providers, services and account activity.
        </p>
      </div>

      <AdminSummaryStrip items={summaryItems} />

      <AdminDataTable
        rows={filteredProviders}
        columns={columns}
        searchPlaceholder="Search providers..."
        searchFilter={(p, q) =>
          p.displayName.toLowerCase().includes(q) ||
          (p.businessName ?? '').toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.displayPhone.toLowerCase().includes(q) ||
          p.displayEmail.toLowerCase().includes(q)
        }
        filterFields={[
          {
            id: 'category',
            label: 'Services',
            value: filters.category,
            options: [
              { value: 'all', label: 'All services' },
              { value: 'food', label: 'Food' },
              { value: 'ride', label: 'Ride' },
              { value: 'stay', label: 'Stay' },
            ],
          },
          {
            id: 'verification',
            label: 'KYC status',
            value: filters.verification,
            options: [
              { value: 'all', label: 'All KYC states' },
              { value: 'approved', label: 'Verified' },
              { value: 'pending', label: 'Pending' },
              { value: 'info_required', label: 'Resubmission' },
              { value: 'rejected', label: 'Rejected' },
            ],
          },
          {
            id: 'status',
            label: 'Account status',
            value: filters.status,
            options: [
              { value: 'all', label: 'All statuses' },
              { value: 'active', label: 'Active' },
              { value: 'suspended', label: 'Suspended' },
              { value: 'blocked', label: 'Blocked' },
              { value: 'deactivated', label: 'Deactivated' },
            ],
          },
          {
            id: 'location',
            label: 'Location',
            value: filters.location,
            options: locationOptions.map((loc) => ({
              value: loc,
              label: loc === 'all' ? 'All locations' : loc,
            })),
          },
          {
            id: 'date',
            label: 'Joined',
            value: filters.date,
            options: [
              { value: 'all', label: 'Any time' },
              { value: '7d', label: 'Last 7 days' },
              { value: '30d', label: 'Last 30 days' },
            ],
          },
        ]}
        onApplyFilters={(next) =>
          setFilters({
            category: next.category ?? 'all',
            verification: next.verification ?? 'all',
            status: next.status ?? 'all',
            location: next.location ?? 'all',
            date: next.date ?? 'all',
          })
        }
        onRemoveFilter={(id) => setFilters({ ...filters, [id]: 'all' })}
        onResetFilters={resetFilters}
        defaultHiddenColumns={['business', 'location', 'connections', 'rating', 'createdAt']}
        defaultSortColId="unlocks"
        defaultSortDir="desc"
        exportFilename="rahi-service-providers.csv"
        canExport={canExport}
        emptyTitle="No service providers match your filters"
        emptyDescription="Reset category, location, or verification filters to inspect all providers."
        onRowClick={(p) => navigate(`/admin/providers/${p.id}`)}
      />

      {modModal && (
        <AdminModerationDialog
          open={Boolean(modModal)}
          onOpenChange={(o) => !o && setModModal(null)}
          title={`${modModal.action.charAt(0).toUpperCase() + modModal.action.slice(1)} ${modModal.name}?`}
          description="Action is logged permanently in the Admin Audit Log."
          impactNotice={
            PROVIDER_IMPACT[
              modModal.action === 'reactivate' || modModal.action === 'unblock'
                ? 'active'
                : modModal.action === 'suspend'
                  ? 'suspended'
                  : modModal.action === 'block'
                    ? 'blocked'
                    : 'deactivated'
            ]
          }
          confirmLabel={`Confirm ${modModal.action}`}
          destructive={modModal.action === 'block' || modModal.action === 'suspend'}
          requireReason
          showDurationSelector={modModal.action === 'suspend'}
          onConfirm={async ({ reason, reviewDate }) => {
            adminPortalService.moderateProviderAccount(session, {
              providerId: modModal.providerId,
              action: modModal.action,
              reason,
              reviewDate,
            });
            setTick((t) => t + 1);
          }}
        />
      )}

      {noteModal && (
        <AdminModerationDialog
          open={Boolean(noteModal)}
          onOpenChange={(o) => !o && setNoteModal(null)}
          title={`Internal note for ${noteModal.name}`}
          description="Internal notes are restricted to authorised Rahi staff."
          confirmLabel="Save Note"
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.addProviderInternalNote(session, noteModal.providerId, reason);
            setTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}

type ProviderTabId =
  | 'overview'
  | 'services'
  | 'unlocks'
  | 'connections'
  | 'verification'
  | 'wallet'
  | 'reviews'
  | 'referrals'
  | 'support'
  | 'activity';

export function AdminProviderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();

  const initialTabQuery = useMemo(() => {
    const search = new URLSearchParams(window.location.search);
    return (search.get('tab') as ProviderTabId | null) ?? null;
  }, []);

  const [tick, setTick] = useState(0);
  const sysReduced = useReducedMotion();
  const [expandedVerIds, setExpandedVerIds] = useState<Record<string, boolean>>({});
  const [tab, setTab] = usePersistedAdminTab<ProviderTabId>(
    `provider-${id ?? 'unknown'}`,
    'overview',
    initialTabQuery,
  );
  const [loadingSkeleton, setLoadingSkeleton] = useState(true);
  const [listingStatusFilter, setListingStatusFilter] = useState<
    'all' | 'active' | 'pending_review' | 'rejected' | 'expired' | 'unpublished'
  >('all');
  const [ratingFilter, setRatingFilter] = useState<'all' | 'reported' | '5' | '4' | 'low'>('all');
  const [inspectListing, setInspectListing] = useState<(Listing & { effectiveStatus: string }) | null>(null);
  const [listingModTarget, setListingModTarget] = useState<{
    id: string;
    title: string;
    decision: 'active' | 'rejected' | 'changes_requested' | 'unpublished';
  } | null>(null);
  const [reviewModTarget, setReviewModTarget] = useState<{
    id: string;
    action: 'remove' | 'dismiss';
  } | null>(null);
  const [modAction, setModAction] = useState<
    'suspend' | 'deactivate' | 'block' | 'reactivate' | 'unblock' | null
  >(null);
  const [noteInput, setNoteInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoadingSkeleton(true);
    const t = setTimeout(() => setLoadingSkeleton(false), 140);
    return () => clearTimeout(t);
  }, [id]);

  const detailState = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing provider identifier.' };
    try {
      return { data: adminPortalService.getProviderDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to load provider profile.' };
    }
  }, [session, id, tick]);

  if (loadingSkeleton) {
    return (
      <div className="space-y-5">
        <AdminSkeletonBlock className="h-8 w-64" />
        <AdminSkeletonBlock className="h-48 w-full rounded-[12px]" />
        <div className="grid grid-cols-4 gap-4">
          <AdminSkeletonBlock className="h-28 rounded-[12px]" />
          <AdminSkeletonBlock className="h-28 rounded-[12px]" />
          <AdminSkeletonBlock className="h-28 rounded-[12px]" />
          <AdminSkeletonBlock className="h-28 rounded-[12px]" />
        </div>
      </div>
    );
  }

  if (detailState.error || !detailState.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/providers"
          backLabel="Service providers"
          items={[
            { label: 'Service providers', to: '/admin-portal/providers' },
            { label: 'Not Found' },
          ]}
        />
        <AdminErrorState message={detailState.error ?? 'Provider could not be loaded.'} />
      </div>
    );
  }

  const detail = detailState.data;
  const { provider } = detail;

  const notify = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 2600);
  };

  const filteredListings = provider.listings.filter((l) => {
    if (listingStatusFilter === 'all') return true;
    return l.effectiveStatus === listingStatusFilter;
  });

  const filteredReviews = provider.reviews.filter((r) => {
    if (ratingFilter === 'reported') return Boolean(r.reportedReason);
    if (ratingFilter === '5') return Math.round(r.rating) === 5;
    if (ratingFilter === '4') return Math.round(r.rating) === 4;
    if (ratingFilter === 'low') return r.rating <= 3;
    return true;
  });

  const accountMenu: ThreeDotMenuItem[] = [
    {
      id: 'services',
      label: 'View services',
      icon: Layers,
      onSelect: () => setTab('services'),
    },
    {
      id: 'verification',
      label: 'Review verification',
      icon: FileCheck2,
      onSelect: () => setTab('verification'),
    },
    ...(detail.canModerate
      ? provider.accountStatus === 'active'
        ? [
            {
              id: 'suspend',
              label: 'Suspend account',
              icon: Clock,
              dividerBefore: true,
              onSelect: () => setModAction('suspend'),
            },
            {
              id: 'deactivate',
              label: 'Deactivate account',
              icon: CircleMinus,
              onSelect: () => setModAction('deactivate'),
            },
            {
              id: 'block',
              label: 'Block provider',
              icon: ShieldBan,
              destructive: true,
              onSelect: () => setModAction('block'),
            },
          ]
        : [
            {
              id: 'restore',
              label:
                provider.accountStatus === 'blocked'
                  ? 'Unblock provider'
                  : 'Reactivate account',
              icon: UserCheck,
              dividerBefore: true,
              onSelect: () =>
                setModAction(provider.accountStatus === 'blocked' ? 'unblock' : 'reactivate'),
            },
          ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <AdminBreadcrumb
        backTo="/admin-portal/providers"
        backLabel="Service providers"
        items={[
          { label: 'Service providers', to: '/admin-portal/providers' },
          { label: provider.displayName },
        ]}
      />

      {feedbackMsg && (
        <div className="rounded-[10px] bg-[#F0FDF4] px-4 py-2.5 text-[13px] text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-300">
          {feedbackMsg}
        </div>
      )}

      {/* Profile Header */}
      <AdminSectionCard>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex flex-wrap items-start gap-4">
            <AdminAvatar src={provider.avatarUrl} name={provider.displayName} size="lg" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
                  {provider.displayName}
                </h1>
                <AdminStatusPill status={provider.verificationStatus} />
                <AdminStatusPill status={provider.accountStatus} />
              </div>

              {provider.businessName && (
                <p className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#1E293B] dark:text-slate-200">
                  <span className="flex h-5 w-5 items-center justify-center rounded-[5px] bg-[#EEF2FF] text-[#4338CA] dark:bg-indigo-950/60 dark:text-indigo-300">
                    <Store size={12.5} strokeWidth={1.9} />
                  </span>
                  <span>{provider.businessName}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-[#334155] dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#EFF6FF] text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300">
                    <KeyRound size={13.5} strokeWidth={1.9} />
                  </span>
                  <span className="font-mono text-[12.5px] font-medium">{provider.id}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300">
                    <Phone size={13.5} strokeWidth={1.9} />
                  </span>
                  <span className="font-medium">{provider.displayPhone}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#F5F3FF] text-[#7C3AED] dark:bg-purple-950/60 dark:text-purple-300">
                    <Mail size={13.5} strokeWidth={1.9} />
                  </span>
                  <span className="font-medium">{provider.displayEmail}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#FFF1F2] text-[#E11D48] dark:bg-rose-950/60 dark:text-rose-300">
                    <MapPin size={13.5} strokeWidth={1.9} />
                  </span>
                  <span className="font-medium">{provider.locationLabel}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                {provider.categories.map((c) => (
                  <AdminCategoryIndicator key={c} category={c} />
                ))}
                <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[#475467] dark:text-slate-400">
                  <span className="flex h-5 w-5 items-center justify-center rounded-[5px] bg-[#FFFBEB] text-[#D97706] dark:bg-amber-950/60 dark:text-amber-300">
                    <Calendar size={12.5} strokeWidth={1.9} />
                  </span>
                  <span>
                    Registered {formatDateShort(provider.createdAt)}
                    {provider.suspensionUntil ? ` · Review on ${provider.suspensionUntil}` : ''}
                  </span>
                </span>
              </div>

              {provider.suspensionReason && (
                <div className="mt-2 inline-flex items-center gap-2 rounded-[8px] bg-[#FEF2F2] px-3 py-1.5 text-[12.5px] text-[#B91C1C] dark:bg-rose-950/30 dark:text-rose-300">
                  <ShieldAlert size={14} />
                  <span>Account note: {provider.suspensionReason}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AdminContactMenu
              recipientName={provider.displayName}
              rawPhone={provider.rawPhone}
              rawEmail={provider.rawEmail}
              whatsappSupported={Boolean(provider.rawWhatsApp)}
              canRevealContact={detail.canRevealContact}
              canSupportMessage={detail.canSupportMessage}
              onAction={(channel, msg) => {
                adminPortalService.logProviderContactAction(session, provider.id, channel, msg);
                setTick((t) => t + 1);
                notify(`Logged ${channel.replace('_', ' ')} action with ${provider.displayName}.`);
              }}
            />
            <AdminThreeDotMenu
              items={accountMenu}
              label="Provider management actions"
            />
          </div>
        </div>
      </AdminSectionCard>

      {/* 4 Summary Cards */}
      <AdminSummaryStrip
        items={[
          {
            id: 'active-listings',
            label: 'Active listings',
            value: detail.metrics.activeListings,
            icon: Layers,
            iconColorClass: 'text-[#1E3A8A] dark:text-blue-400',
          },
          {
            id: 'unlocks',
            label: 'Paid detail unlocks',
            value: detail.metrics.paidDetailUnlocks,
            icon: KeyRound,
            iconColorClass: 'text-[#4C1D95] dark:text-violet-400',
          },
          {
            id: 'connections',
            label: 'Customer connections',
            value: detail.metrics.customerConnections,
            icon: UserPlus,
            iconColorClass: 'text-[#BE185D] dark:text-rose-400',
          },
          {
            id: 'rating',
            label: 'Average rating',
            value: `${detail.metrics.averageRating.toFixed(1)} (${detail.metrics.reviewCount})`,
            icon: Star,
            iconColorClass: 'text-[#D97706] dark:text-amber-300',
          },
        ]}
      />

      {/* Unified 10-Tab Container (Single 8px card, neutral icons, subtle brand underline) */}
      <AdminTabPanelContainer
        activeTab={tab}
        onChange={(next) => setTab(next as ProviderTabId)}
        tabs={[
          { id: 'overview', label: 'Overview', icon: LayoutGrid },
          { id: 'services', label: 'Services', icon: Layers },
          { id: 'unlocks', label: 'Unlock history', icon: KeyRound },
          { id: 'connections', label: 'Connections', icon: UserPlus },
          { id: 'verification', label: 'Verification', icon: ShieldCheck },
          { id: 'wallet', label: 'Wallet & transactions', icon: Wallet },
          { id: 'reviews', label: 'Reviews', icon: Star },
          { id: 'referrals', label: 'Referrals', icon: Gift },
          { id: 'support', label: 'Support', icon: LifeBuoy },
          { id: 'activity', label: 'Activity', icon: Activity },
        ]}
      >

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:divide-x lg:divide-[#F1F5F9] dark:lg:divide-slate-800">
          <div className="space-y-6 lg:col-span-2 lg:pr-2">
            <AdminSectionCard title="Partner overview">
              <p className="text-[14px] leading-relaxed text-[#334155] dark:text-slate-300">
                {provider.bio}
              </p>
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#F1F5F9] pt-4 sm:grid-cols-2 text-[14px] dark:border-slate-800">
                <div>
                  <p className="text-[12.5px] text-[#64748B]">Provider type</p>
                  <p className="mt-0.5 capitalize text-[#0F172A] dark:text-slate-200">
                    {provider.providerType}
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-[#64748B]">Government ID (masked)</p>
                  <p className="mt-0.5 font-mono text-[13px] text-[#0F172A] dark:text-slate-200">
                    {provider.maskedGovtIdNumber ?? 'XXXX XXXX ••••'}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-[12.5px] text-[#64748B]">Business address</p>
                  <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                    {detail.canRevealContact
                      ? provider.address ?? provider.locationLabel
                      : `${provider.city}, India (exact address restricted for role)`}
                  </p>
                </div>
                {provider.foodEstablishments && provider.foodEstablishments.length > 0 && (
                  <div className="sm:col-span-2">
                    <p className="text-[12.5px] text-[#64748B]">
                      Food establishments ({provider.foodEstablishments.length})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {provider.foodEstablishments.map((est) => (
                        <span
                          key={est.id}
                          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[12.5px] font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Store size={12.5} className="text-[#1E3A8A] dark:text-blue-400" />
                          <span>{est.name}</span>
                          <span className="font-mono text-[11px] text-[#64748B]">({est.id})</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {provider.stayProperties && provider.stayProperties.length > 0 && (
                  <div className="sm:col-span-2">
                    <p className="text-[12.5px] text-[#64748B]">
                      Stay properties ({provider.stayProperties.length})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {provider.stayProperties.map((prop) => (
                        <span
                          key={prop.id}
                          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1 text-[12.5px] font-medium text-[#9D174D] dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200"
                        >
                          <Store size={12.5} />
                          <span>{prop.name}</span>
                          <span className="font-mono text-[11px] opacity-75">({prop.id})</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </AdminSectionCard>

            <div className="border-t border-[#F1F5F9] pt-5 dark:border-slate-800">
              <AdminSectionCard
                title="Category verification overview"
                action={
                  <button
                    type="button"
                    onClick={() => setTab('verification')}
                    className="text-[13px] font-medium text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
                  >
                    Open verification tab
                  </button>
                }
              >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {provider.categories.map((cat) => (
                  <div
                    key={cat}
                    className="flex items-center justify-between rounded-[10px] bg-[#F8FAFC] px-3.5 py-3 dark:bg-slate-800/70"
                  >
                    <AdminCategoryIndicator category={cat} />
                    <AdminStatusPill status={provider.categoryVerification[cat]} />
                  </div>
                ))}
              </div>
              </AdminSectionCard>
            </div>
          </div>

          <div className="lg:pl-6">
            <AdminSectionCard title="Internal admin notes" subtitle="Ops moderation log">
            {detail.canEdit && (
              <div className="mb-4 space-y-2">
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add private provider note…"
                  className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] p-2.5 text-[13px] text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={noteInput.trim().length < 3}
                  onClick={() => {
                    adminPortalService.addProviderInternalNote(session, provider.id, noteInput);
                    setNoteInput('');
                    setTick((t) => t + 1);
                  }}
                >
                  Add internal note
                </Button>
              </div>
            )}

            {detail.internalNotes.length === 0 ? (
              <p className="text-[13px] text-[#64748B]">No notes recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {detail.internalNotes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-[8px] bg-[#F8FAFC] p-3 text-[13px] dark:bg-slate-800/70"
                  >
                    <p className="text-[#0F172A] dark:text-slate-100">{n.text}</p>
                    <p className="mt-1.5 text-[11.5px] text-[#64748B]">
                      {n.author} · {formatDateTime(n.at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
            </AdminSectionCard>
          </div>
        </div>
      )}

      {tab === 'services' && (
        <AdminSectionCard
          title="Service listings"
          subtitle="Review Food, Ride, and Stay offerings published by this partner."
          action={
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'Published' },
                  { id: 'pending_review', label: 'Pending' },
                  { id: 'rejected', label: 'Rejected' },
                  { id: 'expired', label: 'Expired' },
                  { id: 'unpublished', label: 'Unpublished' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setListingStatusFilter(f.id)}
                  className={`h-8 rounded-[8px] px-2.5 text-[12.5px] font-medium cursor-pointer transition-colors ${
                    listingStatusFilter === f.id
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-[#F6F7FA] text-[#64748B] hover:text-[#0F172A] dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          }
        >
          {filteredListings.length === 0 ? (
            <AdminEmptyState
              title="No listings in this status"
              description="Switch the filter above to inspect other services created by this provider."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead>
                  <tr className="h-[40px] border-b border-[#F1F5F9] text-[13px] font-semibold text-[#475467] dark:border-slate-800 dark:text-slate-300">
                    <th className="py-3 pr-4">Service</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Service price</th>
                    <th className="py-3 px-4">Listing date</th>
                    <th className="py-3 px-4">Expiry date</th>
                    <th className="py-3 px-4 text-right">Detail unlocks</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
                  {filteredListings.map((l) => {
                    const menuItems: ThreeDotMenuItem[] = [
                      {
                        id: 'inspect',
                        label: 'View service details',
                        icon: Eye,
                        onSelect: () => setInspectListing(l),
                      },
                      ...(detail.canModerateListings
                        ? [
                            ...(l.effectiveStatus !== 'active'
                              ? [
                                  {
                                    id: 'approve',
                                    label:
                                      l.effectiveStatus === 'unpublished' ||
                                      l.effectiveStatus === 'suspended'
                                        ? 'Restore listing'
                                        : 'Approve listing',
                                    icon: CheckCircle2,
                                    onSelect: () => {
                                      adminPortalService.moderateProviderListing(
                                        session,
                                        l.id,
                                        'active',
                                        'Listing approved by admin',
                                      );
                                      setTick((t) => t + 1);
                                    },
                                  },
                                ]
                              : []),
                            {
                              id: 'request-changes',
                              label: 'Request changes',
                              icon: Clock,
                              onSelect: () =>
                                setListingModTarget({
                                  id: l.id,
                                  title: l.title,
                                  decision: 'changes_requested',
                                }),
                            },
                            ...(l.effectiveStatus === 'active'
                              ? [
                                  {
                                    id: 'unpublish',
                                    label: 'Temporarily unpublish',
                                    icon: CircleMinus,
                                    onSelect: () =>
                                      setListingModTarget({
                                        id: l.id,
                                        title: l.title,
                                        decision: 'unpublished',
                                      }),
                                  },
                                ]
                              : []),
                            {
                              id: 'reject',
                              label: 'Reject listing',
                              icon: ShieldBan,
                              destructive: true,
                              onSelect: () =>
                                setListingModTarget({
                                  id: l.id,
                                  title: l.title,
                                  decision: 'rejected',
                                }),
                            },
                          ]
                        : []),
                    ];
                    return (
                      <tr key={l.id} className="h-[68px]">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={l.images[0] || '/assets/food/special-thali.webp'}
                              alt={l.title}
                              className="h-10 w-12 shrink-0 rounded-[8px] bg-slate-100 object-cover dark:bg-slate-800"
                            />
                            <div>
                              <p className="font-medium text-[#0F172A] dark:text-slate-100">
                                {l.title}
                              </p>
                              <p className="text-[12px] text-[#64748B]">{l.publicLocation.area}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <AdminCategoryIndicator category={l.category} />
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {formatInr(l.priceMinor)}
                        </td>
                        <td className="py-3 px-4 text-[#64748B]">
                          {formatDateShort(l.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-[#64748B]">
                          {formatDateShort(l.expiresAt)}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {l.unlockCountDisplay}
                        </td>
                        <td className="py-3 px-4">
                          <AdminStatusPill
                            status={
                              l.effectiveStatus === 'active'
                                ? 'published'
                                : l.effectiveStatus
                            }
                          />
                        </td>
                        <td className="py-3 pl-4 text-right">
                          <AdminThreeDotMenu
                            items={menuItems}
                            label={`Actions for ${l.title}`}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'unlocks' && (
        <AdminSectionCard
          title="Provider booking history"
          subtitle="Customer bookings placed for this provider's listings."
        >
          {detail.unlockHistory.length === 0 ? (
            <AdminEmptyState
              title="No paid detail unlocks recorded"
              description="Paid customer unlocks for this provider will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead>
                  <tr className="h-[40px] border-b border-[#F1F5F9] text-[13px] font-semibold text-[#475467] dark:border-slate-800 dark:text-slate-300">
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Unlock date</th>
                    <th className="py-3 px-4 text-right">Unlock fee</th>
                    <th className="py-3 px-4">Transaction ID</th>
                    <th className="py-3 pl-4">Payment status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
                  {detail.unlockHistory.map((u) => (
                    <tr key={u.id} className="h-[64px]">
                      <td className="py-3 pr-4">
                        <Link
                          to={`/admin/customers/${u.customerId}`}
                          className="flex items-center gap-2.5 font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100 dark:hover:text-blue-300"
                        >
                          <AdminAvatar src={u.customerAvatar} name={u.customerName} size="sm" />
                          <span>{u.customerName}</span>
                        </Link>
                      </td>
                      <td className="py-3 px-4">{u.serviceName}</td>
                      <td className="py-3 px-4">
                        <AdminCategoryIndicator category={u.category} />
                      </td>
                      <td className="py-3 px-4 text-[#64748B]">{formatDateShort(u.unlockDate)}</td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatInr(u.unlockFeeMinor)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12.5px] text-[#64748B]">
                        {u.transactionId}
                      </td>
                      <td className="py-3 pl-4">
                        <AdminStatusPill status={u.paymentStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'connections' && (
        <AdminSectionCard
          title="Customer connections"
          subtitle="Direct customer coordination & conversations tracked separately from unlock fees."
        >
          {detail.connections.length === 0 ? (
            <AdminEmptyState
              title="No active customer connections"
              description="Customer-initiated chats and coordination events appear here."
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
              {detail.connections.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <AdminAvatar src={c.customerAvatar} name={c.customerName} size="md" />
                    <div>
                      <div className="flex items-center gap-2.5">
                        <Link
                          to={`/admin/customers/${c.customerId}`}
                          className="text-[14px] font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100"
                        >
                          {c.customerName}
                        </Link>
                        <AdminCategoryIndicator category={c.category} />
                      </div>
                      <p className="mt-0.5 text-[13px] text-[#64748B]">
                        {c.serviceName} · “{c.lastMessage}”
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] text-[#0F172A] dark:text-slate-200">
                      {formatDateShort(c.connectionDate)}
                    </p>
                    <p className="text-[12px] text-[#64748B]">Direct coordination</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'verification' && (
        <AdminSectionCard title="Identity & verification" className="rounded-[8px]">
          {/* Compact Horizontal Identity Verification Summary */}
          <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#F1F5F9] pb-3.5 text-[13px] dark:border-slate-800">
            <div className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={15} strokeWidth={1.9} className="shrink-0 text-[#16A34A] dark:text-emerald-400" />
              <span className="text-[#667085] dark:text-slate-400">Mobile:</span>
              <span className="font-medium text-[#15803D] dark:text-emerald-400">OTP Verified</span>
            </div>

            <div className="inline-flex items-center gap-1.5">
              {provider.contactEmail ? (
                <>
                  <CheckCircle2 size={15} strokeWidth={1.9} className="shrink-0 text-[#16A34A] dark:text-emerald-400" />
                  <span className="text-[#667085] dark:text-slate-400">Email:</span>
                  <span className="font-medium text-[#101828] dark:text-slate-100">Verified</span>
                </>
              ) : (
                <>
                  <AlertTriangle size={15} strokeWidth={1.9} className="shrink-0 text-[#D97706] dark:text-amber-400" />
                  <span className="text-[#667085] dark:text-slate-400">Email:</span>
                  <span className="font-medium text-[#B45309] dark:text-amber-300">Not verified</span>
                </>
              )}
            </div>

            <div className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} strokeWidth={1.9} className="shrink-0 text-[#1E3A8A] dark:text-blue-400" />
              <span className="text-[#667085] dark:text-slate-400">Identity ID:</span>
              <span className="font-mono text-[13px] font-medium text-[#101828] dark:text-slate-100">
                {provider.maskedGovtIdNumber ?? 'XXXX XXXX ••••'}
              </span>
            </div>
          </div>

          {detail.verifications.length === 0 ? (
            <AdminEmptyState
              title="No verification submissions found"
              description="Submitted KYC applications for this provider will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {detail.verifications.map((ver) => {
                const isExpanded = expandedVerIds[ver.id] ?? ver.status !== 'approved';
                const canReviewDocs = hasAdminPermission(role, 'verifications', 'view');
                const showCorrectionNote = ver.status !== 'approved' && Boolean(ver.reviewerNote);

                return (
                  <div
                    key={ver.id}
                    className="overflow-hidden rounded-[8px] border border-[#EAECF0] bg-white dark:border-slate-800 dark:bg-slate-900"
                  >
                    {/* Accordion Header */}
                    <div
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedVerIds((prev) => ({
                          ...prev,
                          [ver.id]: !isExpanded,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setExpandedVerIds((prev) => ({
                            ...prev,
                            [ver.id]: !isExpanded,
                          }));
                        }
                      }}
                      className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-[#F8FAFC] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A8A] dark:hover:bg-slate-800/60"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <ChevronDown
                          size={15}
                          className={
                            isExpanded
                              ? 'rotate-180 text-[#475467] transition-transform duration-200 dark:text-slate-300'
                              : 'text-[#667085] transition-transform duration-200 dark:text-slate-400'
                          }
                        />
                        <div className="text-[14px] font-semibold">
                          <AdminCategoryIndicator category={ver.category} />
                        </div>
                        <AdminStatusPill status={ver.status} variant="kyc" />
                        <span className="text-[12.5px] text-[#667085] dark:text-slate-400">
                          {ver.reviewedAt
                            ? `Reviewed ${formatDateShort(ver.reviewedAt)}`
                            : `Submitted ${formatDateShort(ver.submittedAt)}`}
                        </span>
                      </div>

                      {canReviewDocs && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-[34px] rounded-[6px] px-3 text-[12.5px]"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/admin/verifications/${ver.id}`);
                          }}
                        >
                          Review documents
                        </Button>
                      )}
                    </div>

                    {/* Smooth Expandable Checklist */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={sysReduced ? false : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={sysReduced ? undefined : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden border-t border-[#F1F5F9] dark:border-slate-800"
                        >
                          <div className="px-3.5 py-3">
                            {showCorrectionNote && (
                              <div className="mb-3 flex items-start gap-2 rounded-[6px] bg-[#FFFBEB] px-3 py-2 text-[12.5px] text-[#92400E] dark:bg-amber-950/40 dark:text-amber-200">
                                <AlertTriangle
                                  size={14}
                                  strokeWidth={1.85}
                                  className="mt-0.5 shrink-0 text-[#D97706] dark:text-amber-300"
                                />
                                <span>Correction required: {ver.reviewerNote}</span>
                              </div>
                            )}

                            <ul className="divide-y divide-[#F1F5F9] dark:divide-slate-800/70">
                              {ver.enrichedDocs.map((doc) => {
                                const DocIcon =
                                  doc.effectiveStatus === 'verified'
                                    ? FileCheck2
                                    : doc.effectiveStatus === 'rejected' ||
                                        doc.effectiveStatus === 'resubmission_required' ||
                                        doc.effectiveStatus === 'expired'
                                      ? AlertTriangle
                                      : Clock;
                                const docTone =
                                  doc.effectiveStatus === 'verified'
                                    ? 'text-[#16A34A] dark:text-emerald-400'
                                    : doc.effectiveStatus === 'rejected'
                                      ? 'text-[#DC2626] dark:text-rose-400'
                                      : doc.effectiveStatus === 'resubmission_required' ||
                                          doc.effectiveStatus === 'expired' ||
                                          doc.effectiveStatus === 'under_review' ||
                                          doc.effectiveStatus === 'submitted'
                                        ? 'text-[#D97706] dark:text-amber-400'
                                        : 'text-[#667085] dark:text-slate-400';

                                return (
                                  <li
                                    key={doc.id}
                                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                                  >
                                    <span className="inline-flex min-w-0 items-center gap-2 text-[14px] font-normal text-[#101828] dark:text-slate-100">
                                      <DocIcon size={14} strokeWidth={1.8} className={docTone} />
                                      <span className="truncate">{doc.label}</span>
                                    </span>
                                    <AdminStatusPill status={doc.effectiveStatus} variant="kyc" />
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-3 text-[12px] text-[#667085] dark:text-slate-400">
            Prototype verification records · Live Aadhaar and DigiLocker integrations are inactive.
          </p>
        </AdminSectionCard>
      )}

      {tab === 'wallet' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-[8px] bg-[#F8FAFC] p-4 dark:bg-slate-800/60">
              <p className="text-[13px] text-[#64748B]">Provider wallet balance</p>
              <p className="mt-1.5 text-[22px] font-semibold tabular-nums text-[#0F172A] dark:text-slate-100">
                {formatInr(detail.walletAndFinance.walletBalanceMinor)}
              </p>
            </div>
            <div className="rounded-[8px] bg-[#F8FAFC] p-4 dark:bg-slate-800/60">
              <p className="text-[13px] text-[#64748B]">Listing publishing fee</p>
              <p className="mt-1.5 text-[22px] font-semibold tabular-nums text-[#15803D] dark:text-emerald-400">
                Free (₹0)
              </p>
            </div>
            <div className="rounded-[8px] bg-[#F8FAFC] p-4 dark:bg-slate-800/60">
              <p className="text-[13px] text-[#64748B]">Raahi unlock revenue</p>
              <p className="mt-1.5 text-[22px] font-semibold tabular-nums text-[#1E3A8A] dark:text-blue-400">
                {formatInr(detail.walletAndFinance.platformUnlockRevenueFromProviderListingsMinor)}
              </p>
            </div>
            <div className="rounded-[8px] bg-[#F8FAFC] p-4 dark:bg-slate-800/60">
              <p className="text-[13px] text-[#64748B]">Referral rewards</p>
              <p className="mt-1.5 text-[22px] font-semibold tabular-nums text-[#15803D] dark:text-emerald-400">
                {formatInr(detail.walletAndFinance.referralRewardsMinor)}
              </p>
            </div>
          </div>

          <AdminSectionCard
            title="Provider payouts & Raahi commission ledger"
            subtitle="Raahi collects commission on confirmed customer bookings and settles base earnings to verified providers."
          >
            {detail.walletAndFinance.transactions.length === 0 &&
            detail.walletAndFinance.payouts.length === 0 ? (
              <AdminEmptyState
                title="No financial entries recorded"
                description="Listing plan fees, referral rewards, refunds, and payouts appear here."
              />
            ) : (
              <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
                {detail.walletAndFinance.payouts.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                        Payout · {pay.id}
                      </p>
                      <p className="text-[12.5px] text-[#64748B]">
                        {pay.upiHandleMasked} · Requested {formatDateShort(pay.requestedAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="tabular-nums text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                        {formatInr(pay.amountMinor)}
                      </p>
                      <AdminStatusPill status={pay.status} />
                    </div>
                  </div>
                ))}
                {detail.walletAndFinance.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                        {tx.listingTitle || tx.purpose.replace(/_/g, ' ')}
                      </p>
                      <p className="text-[12.5px] text-[#64748B]">
                        {tx.purpose.replace(/_/g, ' ')} · {tx.receiptNumber} ·{' '}
                        {formatDateShort(tx.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="tabular-nums text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                        {formatInr(tx.amountMinor)}
                      </p>
                      <AdminStatusPill status={tx.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminSectionCard>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <AdminSectionCard title="Rating distribution">
            <div className="mb-4 flex items-baseline gap-2">
              <span className="text-[22px] font-semibold tabular-nums text-[#0F172A] dark:text-slate-100">
                {provider.ratingAverage.toFixed(1)}
              </span>
              <span className="text-[13px] text-[#64748B]">
                from {provider.reviewCount} customer reviews
              </span>
            </div>
            <div className="space-y-2.5">
              {detail.ratingDistribution.map((row) => (
                <div key={row.stars} className="flex items-center gap-3 text-[13px]">
                  <span className="w-8 tabular-nums text-[#475569]">{row.stars} ★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#1E3A8A] dark:bg-blue-400"
                      style={{ width: `${row.percent}%` }}
                    />
                  </div>
                  <span className="w-8 text-right tabular-nums text-[#64748B]">{row.count}</span>
                </div>
              ))}
            </div>
          </AdminSectionCard>

          <AdminSectionCard
            className="lg:col-span-2"
            title="Customer reviews"
            action={
              <select
                aria-label="Filter reviews"
                value={ratingFilter}
                onChange={(e) =>
                  setRatingFilter(e.target.value as 'all' | 'reported' | '5' | '4' | 'low')
                }
                className="h-8 rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-2.5 text-[12.5px] dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All reviews</option>
                <option value="reported">Reported only</option>
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="low">3 stars & below</option>
              </select>
            }
          >
            {filteredReviews.length === 0 ? (
              <AdminEmptyState
                title="No matching reviews"
                description="No customer reviews match the selected filter."
              />
            ) : (
              <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
                {filteredReviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                          {rev.customerName} ·{' '}
                          <span className="text-[#D97706]">{rev.rating.toFixed(1)} ★</span>
                        </p>
                        <p className="mt-1 text-[13.5px] text-[#334155] dark:text-slate-300">
                          {rev.comment}
                        </p>
                        <p className="mt-1 text-[12px] text-[#64748B]">
                          {rev.listingTitle ?? rev.category.toUpperCase()} ·{' '}
                          {formatDateShort(rev.createdAt)}
                        </p>
                        {rev.reportedReason && (
                          <p className="mt-1.5 text-[12.5px] text-[#DC2626]">
                            Flagged: {rev.reportedReason}
                          </p>
                        )}
                      </div>
                      {detail.canModerateReviews && (
                        <div className="flex items-center gap-2">
                          {rev.reportedReason && (
                            <Button
                              variant="tertiary"
                              size="sm"
                              onClick={() =>
                                setReviewModTarget({ id: rev.id, action: 'dismiss' })
                              }
                            >
                              Dismiss flag
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              setReviewModTarget({ id: rev.id, action: 'remove' })
                            }
                          >
                            Remove
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminSectionCard>
        </div>
      )}

      {tab === 'referrals' && (
        <AdminSectionCard
          title="Provider referral activity"
          subtitle={`Referral code: ${detail.referrals.code}`}
        >
          {detail.referrals.items.length === 0 ? (
            <AdminEmptyState
              title="No referral invites yet"
              description="Partners or customers referred by this provider will appear here."
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
              {detail.referrals.items.map((ref) => (
                <div key={ref.id} className="flex items-center justify-between py-3.5">
                  <div>
                    <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                      {ref.referredName}
                    </p>
                    <p className="text-[12.5px] text-[#64748B]">
                      Invited {formatDateShort(ref.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="tabular-nums">{formatInr(ref.rewardMinor)}</span>
                    <AdminStatusPill status={ref.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'support' && (
        <AdminSectionCard title="Support & communications">
          {detail.supportTickets.length === 0 ? (
            <AdminEmptyState
              title="No support tickets"
              description="No complaints or partner support tickets found."
            />
          ) : (
            <div className="space-y-3">
              {detail.supportTickets.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start justify-between gap-4 rounded-[10px] bg-[#F8FAFC] p-4 dark:bg-slate-800/70"
                >
                  <div className="flex items-start gap-3">
                    <LifeBuoy size={17} className="mt-0.5 text-[#1E3A8A]" />
                    <div>
                      <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                        {t.subject}
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#64748B]">{t.message}</p>
                    </div>
                  </div>
                  <AdminStatusPill status={t.meta.status} />
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'activity' && (
        <AdminAccountActivityTimeline
          events={detail.activityTimeline}
          ownerName={provider.displayName}
          title="Account activity"
        />
      )}
      </AdminTabPanelContainer>

      {/* Inspect Listing Modal */}
      <DialogPrimitive.Root
        open={Boolean(inspectListing)}
        onOpenChange={(o) => !o && setInspectListing(null)}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-slate-950/50 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="admin-portal-root fixed left-1/2 top-1/2 z-[81] max-h-[88vh] w-[92vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[8px] bg-white p-6 shadow-xl focus:outline-none dark:bg-slate-900">
            {inspectListing && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <DialogPrimitive.Title className="text-[18px] font-medium text-[#0F172A] dark:text-slate-100">
                      {inspectListing.title}
                    </DialogPrimitive.Title>
                    <p className="mt-1 text-[13px] text-[#64748B]">
                      {inspectListing.publicLocation.area}, {inspectListing.publicLocation.city} ·{' '}
                      {formatInr(inspectListing.priceMinor)}
                    </p>
                  </div>
                  <DialogPrimitive.Close asChild>
                    <button
                      type="button"
                      aria-label="Close"
                      className="rounded-full p-1 text-[#64748B] hover:bg-slate-100 cursor-pointer"
                    >
                      <X size={18} />
                    </button>
                  </DialogPrimitive.Close>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {inspectListing.images.slice(0, 3).map((src, idx) => (
                    <img
                      key={src + idx}
                      src={src}
                      alt={inspectListing.title}
                      className="h-28 w-full rounded-[8px] object-cover"
                    />
                  ))}
                </div>

                <p className="text-[14px] leading-relaxed text-[#334155] dark:text-slate-300">
                  {inspectListing.description}
                </p>

                <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-4 text-[13px] dark:border-slate-800">
                  <span className="inline-flex items-center gap-2">
                    <Lock size={14} className="text-[#64748B]" />
                    <span>
                      Private address:{' '}
                      {detail.canRevealContact
                        ? inspectListing.privateAddress ?? inspectListing.publicLocation.area
                        : 'Restricted for your admin role'}
                    </span>
                  </span>
                  <AdminStatusPill status={inspectListing.effectiveStatus} />
                </div>
              </div>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {listingModTarget && (
        <AdminModerationDialog
          open={Boolean(listingModTarget)}
          onOpenChange={(o) => !o && setListingModTarget(null)}
          title={`${listingModTarget.decision.replace('_', ' ')} — ${listingModTarget.title}`}
          description="Moderation changes update service visibility immediately and log an audit entry."
          confirmLabel="Confirm"
          destructive={listingModTarget.decision === 'rejected'}
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.moderateProviderListing(
              session,
              listingModTarget.id,
              listingModTarget.decision,
              reason,
            );
            setTick((t) => t + 1);
          }}
        />
      )}

      {reviewModTarget && (
        <AdminModerationDialog
          open={Boolean(reviewModTarget)}
          onOpenChange={(o) => !o && setReviewModTarget(null)}
          title={reviewModTarget.action === 'remove' ? 'Remove customer review?' : 'Dismiss flag?'}
          description="All review moderation decisions are audited."
          confirmLabel={reviewModTarget.action === 'remove' ? 'Remove review' : 'Dismiss flag'}
          destructive={reviewModTarget.action === 'remove'}
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.moderateReview(
              session,
              reviewModTarget.id,
              reviewModTarget.action,
              reason,
            );
            setTick((t) => t + 1);
          }}
        />
      )}

      {modAction && (
        <AdminModerationDialog
          open={Boolean(modAction)}
          onOpenChange={(o) => !o && setModAction(null)}
          title={`${modAction.charAt(0).toUpperCase() + modAction.slice(1)} ${provider.displayName}?`}
          description="Updates provider marketplace standing and writes an immutable audit log."
          impactNotice={
            PROVIDER_IMPACT[
              modAction === 'reactivate' || modAction === 'unblock'
                ? 'active'
                : modAction === 'suspend'
                  ? 'suspended'
                  : modAction === 'block'
                    ? 'blocked'
                    : 'deactivated'
            ]
          }
          confirmLabel={`Confirm ${modAction}`}
          destructive={modAction === 'block' || modAction === 'suspend'}
          requireReason
          showDurationSelector={modAction === 'suspend'}
          onConfirm={async ({ reason, reviewDate }) => {
            adminPortalService.moderateProviderAccount(session, {
              providerId: provider.id,
              action: modAction,
              reason,
              reviewDate,
            });
            setTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}
