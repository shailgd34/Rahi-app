import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  CircleMinus,
  Clock,
  Eye,
  FileText,
  Gift,
  KeyRound,
  LifeBuoy,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore } from './useAdminAuthStore';
import { adminPortalService, type CustomerAccountStatus } from './adminPortalService';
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
  AdminAnimatedTabs,
  AdminAvatar,
  AdminBreadcrumb,
  AdminCategoryIndicator,
  AdminContactMenu,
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

const CUSTOMER_STATUS_META: Record<
  CustomerAccountStatus | 'active',
  {
    suspendActionTitle: string;
    impact: string;
  }
> = {
  active: {
    suspendActionTitle: 'Reactivate customer account',
    impact: 'Customer regains access to discovery, contact unlocks, and wallet balance.',
  },
  suspended: {
    suspendActionTitle: 'Suspend customer account',
    impact:
      'Temporarily pauses new detail unlocks and messaging until review date. Existing connections, wallet balance, and financial/audit history remain preserved.',
  },
  deactivated: {
    suspendActionTitle: 'Deactivate customer account',
    impact:
      'Marks the account inactive without deleting past unlock records, referrals, or wallet ledger history.',
  },
  blocked: {
    suspendActionTitle: 'Block customer account',
    impact:
      'Prevents login, unlocks, and new provider outreach due to policy violation. All financial and audit records are retained.',
  },
};

export function AdminCustomersPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canSuspend = hasAdminPermission(role, 'users', 'suspend');
  const canEdit = hasAdminPermission(role, 'users', 'edit');
  const canExport = hasAdminPermission(role, 'users', 'export');

  const [tick, setTick] = useState(0);
  const [filters, setFilters, resetFilters] = usePersistedFilters('customers', {
    status: 'all',
    location: 'all',
    date: 'all',
    verification: 'all',
  });
  const [modModal, setModModal] = useState<{
    userId: string;
    name: string;
    action: 'suspend' | 'deactivate' | 'block' | 'reactivate' | 'unblock';
  } | null>(null);
  const [noteModal, setNoteModal] = useState<{ userId: string; name: string } | null>(null);
  const [noteText, setNoteText] = useState('');

  const allUsers = useMemo(() => {
    void tick;
    return adminPortalService.listUsers(session);
  }, [session, tick]);

  const locationOptions = useMemo(() => {
    const cities = new Set(allUsers.map((u) => u.homeLocation?.city || 'Indore'));
    return ['all', ...Array.from(cities)];
  }, [allUsers]);

  const filteredUsers = useMemo(() => {
    const now = Date.now();
    return allUsers.filter((u) => {
      if (filters.status !== 'all' && u.status !== filters.status) return false;
      if (filters.location !== 'all' && (u.homeLocation?.city || 'Indore') !== filters.location) {
        return false;
      }
      if (filters.verification === 'verified' && !(u.mobileVerified && u.emailVerified)) {
        return false;
      }
      if (filters.verification === 'pending' && u.mobileVerified && u.emailVerified) return false;
      if (filters.date !== 'all') {
        const ageDays = (now - new Date(u.createdAt).getTime()) / 86400000;
        if (filters.date === '7d' && ageDays > 7) return false;
        if (filters.date === '30d' && ageDays > 30) return false;
      }
      return true;
    });
  }, [allUsers, filters]);

  const summaryItems = [
    {
      id: 'total',
      label: 'Total customers',
      value: allUsers.length,
      icon: Users,
      iconColorClass: 'text-[#1E3A8A] dark:text-blue-400',
      active: filters.status === 'all',
      onClick: () => setFilters({ ...filters, status: 'all' }),
    },
    {
      id: 'active',
      label: 'Active customers',
      value: allUsers.filter((u) => u.status === 'active').length,
      icon: UserCheck,
      iconColorClass: 'text-[#15803D] dark:text-emerald-400',
      active: filters.status === 'active',
      onClick: () => setFilters({ ...filters, status: 'active' }),
    },
    {
      id: 'blocked',
      label: 'Blocked customers',
      value: allUsers.filter((u) => u.status === 'blocked').length,
      icon: ShieldBan,
      iconColorClass: 'text-[#DC2626] dark:text-rose-400',
      active: filters.status === 'blocked',
      onClick: () => setFilters({ ...filters, status: 'blocked' }),
    },
    {
      id: 'deactivated',
      label: 'Deactivated customers',
      value: allUsers.filter((u) => u.status === 'deactivated').length,
      icon: CircleMinus,
      iconColorClass: 'text-[#64748B] dark:text-slate-400',
      active: filters.status === 'deactivated',
      onClick: () => setFilters({ ...filters, status: 'deactivated' }),
    },
  ];

  type Row = (typeof filteredUsers)[number];

  const columns: AdminColumn<Row>[] = [
    {
      id: 'customer',
      header: 'Customer',
      sortValue: (u) => u.name,
      csvValue: (u) => `${u.name} (${u.displayPhone})`,
      cell: (u) => (
        <Link
          to={`/admin/customers/${u.id}`}
          onClick={(e) => e.stopPropagation()}
          className="group flex items-center gap-3 py-1"
        >
          <AdminAvatar src={u.avatarUrl} name={u.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-[#0F172A] transition-colors group-hover:text-[#1E3A8A] dark:text-slate-100 dark:group-hover:text-blue-300">
              {u.name}
            </p>
            <p className="truncate text-[12.5px] font-normal text-[#64748B] dark:text-slate-400">
              {u.displayPhone}
            </p>
          </div>
        </Link>
      ),
    },
    {
      id: 'location',
      header: 'Location',
      sortValue: (u) => u.locationLabel,
      cell: (u) => (
        <span
          title={u.locationLabel}
          className="block max-w-[150px] truncate text-[14px] font-normal text-[#475569] dark:text-slate-300"
        >
          {u.locationLabel}
        </span>
      ),
    },
    {
      id: 'unlocks',
      header: 'Unlocks',
      align: 'right',
      sortValue: (u) => u.paidDetailUnlocksCount,
      cell: (u) => (
        <span className="tabular-nums text-[14px] font-normal text-[#0F172A] dark:text-slate-200">
          {u.paidDetailUnlocksCount}
        </span>
      ),
    },
    {
      id: 'connections',
      header: 'Connections',
      align: 'right',
      sortValue: (u) => u.connectionsCount,
      cell: (u) => (
        <span className="tabular-nums text-[14px] font-normal text-[#0F172A] dark:text-slate-200">
          {u.connectionsCount}
        </span>
      ),
    },
    {
      id: 'wallet',
      header: 'Wallet',
      align: 'right',
      sortValue: (u) => u.walletBalanceMinor,
      csvValue: (u) => Math.round(u.walletBalanceMinor / 100),
      cell: (u) => (
        <span className="tabular-nums text-[14px] font-normal text-[#0F172A] dark:text-slate-200">
          {formatInr(u.walletBalanceMinor)}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Joined',
      sortValue: (u) => new Date(u.createdAt).getTime(),
      csvValue: (u) => formatDateShort(u.createdAt),
      cell: (u) => (
        <span className="whitespace-nowrap text-[14px] font-normal text-[#64748B] dark:text-slate-400">
          {formatDateShort(u.createdAt)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (u) => u.status,
      cell: (u) => <AdminStatusPill status={u.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (u) => {
        const menuItems: ThreeDotMenuItem[] = [
          {
            id: 'view',
            label: 'View profile',
            icon: Eye,
            onSelect: () => navigate(`/admin/customers/${u.id}`),
          },
          ...(canEdit
            ? [
                {
                  id: 'note',
                  label: 'Add internal note',
                  icon: FileText,
                  onSelect: () => setNoteModal({ userId: u.id, name: u.name }),
                },
              ]
            : []),
          ...(canSuspend
            ? u.status === 'active'
              ? [
                  {
                    id: 'suspend',
                    label: 'Suspend account',
                    icon: Clock,
                    dividerBefore: true,
                    onSelect: () =>
                      setModModal({ userId: u.id, name: u.name, action: 'suspend' }),
                  },
                  {
                    id: 'deactivate',
                    label: 'Deactivate account',
                    icon: CircleMinus,
                    onSelect: () =>
                      setModModal({ userId: u.id, name: u.name, action: 'deactivate' }),
                  },
                  {
                    id: 'block',
                    label: 'Block customer',
                    icon: ShieldBan,
                    destructive: true,
                    onSelect: () =>
                      setModModal({ userId: u.id, name: u.name, action: 'block' }),
                  },
                ]
              : [
                  {
                    id: 'restore',
                    label: u.status === 'blocked' ? 'Unblock customer' : 'Reactivate account',
                    icon: UserCheck,
                    dividerBefore: true,
                    onSelect: () =>
                      setModModal({
                        userId: u.id,
                        name: u.name,
                        action: u.status === 'blocked' ? 'unblock' : 'reactivate',
                      }),
                  },
                ]
            : []),
        ];
        return (
          <AdminThreeDotMenu
            items={menuItems}
            label={`Actions for ${u.name}`}
          />
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
          Customers
        </h1>
        <p className="mt-0.5 text-[14px] font-normal text-[#64748B] dark:text-slate-400">
          Manage customers and their platform activity.
        </p>
      </div>

      <AdminSummaryStrip items={summaryItems} />

      <AdminDataTable
        rows={filteredUsers}
        columns={columns}
        searchPlaceholder="Search customers..."
        searchFilter={(u, q) =>
          u.name.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q) ||
          (u.phone ?? '').toLowerCase().includes(q) ||
          (u.email ?? '').toLowerCase().includes(q) ||
          u.displayPhone.toLowerCase().includes(q)
        }
        filterFields={[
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
          {
            id: 'verification',
            label: 'Verification',
            value: filters.verification,
            options: [
              { value: 'all', label: 'All states' },
              { value: 'verified', label: 'Verified' },
              { value: 'pending', label: 'Pending' },
            ],
          },
        ]}
        onApplyFilters={(next) =>
          setFilters({
            status: next.status ?? 'all',
            location: next.location ?? 'all',
            date: next.date ?? 'all',
            verification: next.verification ?? 'all',
          })
        }
        onRemoveFilter={(id) => setFilters({ ...filters, [id]: 'all' })}
        onResetFilters={resetFilters}
        defaultSortColId="createdAt"
        defaultSortDir="desc"
        defaultHiddenColumns={['connections']}
        exportFilename="rahi-customers.csv"
        canExport={canExport}
        emptyTitle="No matching customers"
        emptyDescription="Try clearing your search query or adjusting status and location filters."
        onRowClick={(u) => navigate(`/admin/customers/${u.id}`)}
      />

      {modModal && (
        <AdminModerationDialog
          open={Boolean(modModal)}
          onOpenChange={(o) => !o && setModModal(null)}
          title={
            modModal.action === 'reactivate'
              ? `Reactivate ${modModal.name}?`
              : modModal.action === 'unblock'
                ? `Unblock ${modModal.name}?`
                : `${modModal.action.charAt(0).toUpperCase() + modModal.action.slice(1)} ${modModal.name}?`
          }
          description="This moderation action is recorded permanently in the Raahi Admin Audit Log."
          impactNotice={
            CUSTOMER_STATUS_META[
              modModal.action === 'reactivate' || modModal.action === 'unblock'
                ? 'active'
                : modModal.action === 'suspend'
                  ? 'suspended'
                  : modModal.action === 'block'
                    ? 'blocked'
                    : 'deactivated'
            ].impact
          }
          confirmLabel={
            modModal.action === 'reactivate'
              ? 'Reactivate Account'
              : modModal.action === 'unblock'
                ? 'Unblock Customer'
                : `Confirm ${modModal.action}`
          }
          destructive={modModal.action === 'block' || modModal.action === 'suspend'}
          requireReason
          showDurationSelector={modModal.action === 'suspend'}
          onConfirm={async ({ reason, reviewDate }) => {
            adminPortalService.moderateCustomerAccount(session, {
              userId: modModal.userId,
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
          description="Internal notes are visible only to authorised administrators."
          confirmLabel="Save Note"
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.addCustomerInternalNote(session, noteModal.userId, reason);
            setNoteText('');
            setTick((t) => t + 1);
          }}
        />
      )}
      {void noteText}
    </div>
  );
}

type CustomerTabId =
  | 'overview'
  | 'unlocks'
  | 'connections'
  | 'wallet'
  | 'referrals'
  | 'support'
  | 'activity';

export function AdminCustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAdminAuthStore((s) => s.session);
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState<CustomerTabId>('overview');
  const [loadingSkeleton, setLoadingSkeleton] = useState(true);
  const [noteInput, setNoteInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [modAction, setModAction] = useState<
    'suspend' | 'deactivate' | 'block' | 'reactivate' | 'unblock' | null
  >(null);

  useEffect(() => {
    setLoadingSkeleton(true);
    const t = setTimeout(() => setLoadingSkeleton(false), 140);
    return () => clearTimeout(t);
  }, [id]);

  const detailState = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing customer identifier.' };
    try {
      return { data: adminPortalService.getCustomerDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to load customer.' };
    }
  }, [session, id, tick]);

  if (loadingSkeleton) {
    return (
      <div className="space-y-5">
        <AdminSkeletonBlock className="h-8 w-56" />
        <AdminSkeletonBlock className="h-44 w-full rounded-[12px]" />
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
          backTo="/admin-portal/users"
          backLabel="Back to Customers"
          items={[{ label: 'Customers', to: '/admin-portal/users' }, { label: 'Not Found' }]}
        />
        <AdminErrorState message={detailState.error ?? 'Customer profile could not be loaded.'} />
      </div>
    );
  }

  const detail = detailState.data;
  const { customer } = detail;

  const accountActions: ThreeDotMenuItem[] = [
    ...(detail.canEdit
      ? [
          {
            id: 'scroll-activity',
            label: 'Review account history',
            icon: Activity,
            onSelect: () => setTab('activity'),
          },
        ]
      : []),
    ...(detail.canModerate
      ? customer.status === 'active'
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
              label: 'Block customer',
              icon: ShieldBan,
              destructive: true,
              onSelect: () => setModAction('block'),
            },
          ]
        : [
            {
              id: 'restore',
              label: customer.status === 'blocked' ? 'Unblock customer' : 'Reactivate account',
              icon: UserCheck,
              dividerBefore: true,
              onSelect: () =>
                setModAction(customer.status === 'blocked' ? 'unblock' : 'reactivate'),
            },
          ]
      : []),
  ];

  const notify = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 2600);
  };

  return (
    <div className="space-y-6">
      <AdminBreadcrumb
        backTo="/admin-portal/users"
        backLabel="Customers"
        items={[
          { label: 'Customers', to: '/admin-portal/users' },
          { label: customer.name },
        ]}
      />

      {feedbackMsg && (
        <div className="rounded-[10px] bg-[#F0FDF4] px-4 py-2.5 text-[13px] text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-300">
          {feedbackMsg}
        </div>
      )}

      {/* Profile Header Card */}
      <AdminSectionCard>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex flex-wrap items-start gap-4">
            <AdminAvatar src={customer.avatarUrl} name={customer.name} size="lg" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
                  {customer.name}
                </h1>
                <AdminStatusPill status={customer.status} />
                {customer.isDemoAccount && (
                  <span className="text-[12px] text-[#64748B] dark:text-slate-400">
                    Prototype account
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-[#475569] dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound size={14} strokeWidth={1.6} className="text-[#64748B]" />
                  <span className="font-mono text-[12.5px]">{customer.id}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={14} strokeWidth={1.6} className="text-[#64748B]" />
                  <span>{customer.displayPhone}</span>
                  {customer.mobileVerified && (
                    <CheckCircle2 size={13} className="text-[#15803D]" aria-label="Mobile verified" />
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={14} strokeWidth={1.6} className="text-[#64748B]" />
                  <span>{customer.displayEmail}</span>
                  {customer.emailVerified ? (
                    <CheckCircle2 size={13} className="text-[#15803D]" aria-label="Email verified" />
                  ) : (
                    <Clock size={13} className="text-[#D97706]" aria-label="Email pending" />
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} strokeWidth={1.6} className="text-[#64748B]" />
                  <span>{customer.locationLabel}</span>
                </span>
              </div>

              <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">
                Registered {formatDateShort(customer.createdAt)}
                {customer.suspensionUntil
                  ? ` · Scheduled review ${customer.suspensionUntil}`
                  : ''}
              </p>

              {customer.suspensionReason && (
                <div className="mt-2 inline-flex items-center gap-2 rounded-[8px] bg-[#FEF2F2] px-3 py-1.5 text-[12.5px] text-[#B91C1C] dark:bg-rose-950/30 dark:text-rose-300">
                  <ShieldAlert size={14} />
                  <span>Moderation note: {customer.suspensionReason}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AdminContactMenu
              recipientName={customer.name}
              rawPhone={customer.rawPhone}
              rawEmail={customer.rawEmail}
              whatsappSupported
              canRevealContact={detail.canRevealContact}
              canSupportMessage={detail.canSupportMessage}
              onAction={(channel, msg) => {
                adminPortalService.logCustomerContactAction(session, customer.id, channel, msg);
                setTick((t) => t + 1);
                notify(`Recorded ${channel.replace('_', ' ')} action for ${customer.name}.`);
              }}
            />
            {accountActions.length > 0 && (
              <AdminThreeDotMenu
                items={accountActions}
                label="Customer account actions"
              />
            )}
          </div>
        </div>
      </AdminSectionCard>

      {/* 4 Compact Summary Metrics */}
      <AdminSummaryStrip
        items={[
          {
            id: 'unlocks',
            label: 'Paid detail unlocks',
            value: detail.metrics.paidDetailUnlocks,
            icon: KeyRound,
            iconColorClass: 'text-[#1E3A8A] dark:text-blue-400',
          },
          {
            id: 'connections',
            label: 'Unique provider connections',
            value: detail.metrics.uniqueProviderConnections,
            icon: UserPlus,
            iconColorClass: 'text-[#7C3AED] dark:text-violet-400',
          },
          {
            id: 'spent',
            label: 'Total amount spent',
            value: formatInr(detail.metrics.totalSpentMinor),
            icon: Wallet,
            iconColorClass: 'text-[#DB2777] dark:text-pink-400',
          },
          {
            id: 'wallet',
            label: 'Wallet balance',
            value: formatInr(detail.metrics.walletBalanceMinor),
            icon: Gift,
            iconColorClass: 'text-[#15803D] dark:text-emerald-400',
          },
        ]}
      />

      {/* Tabs */}
      <AdminAnimatedTabs
        activeTab={tab}
        onChange={(next) => setTab(next as CustomerTabId)}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'unlocks', label: 'Unlock history', count: detail.unlockHistory.length },
          { id: 'connections', label: 'Connections', count: detail.connections.length },
          {
            id: 'wallet',
            label: 'Wallet & transactions',
            count: detail.walletSummary.transactions.length,
          },
          { id: 'referrals', label: 'Referrals', count: detail.referrals.items.length },
          { id: 'support', label: 'Support', count: detail.supportTickets.length },
          { id: 'activity', label: 'Activity', count: detail.activityTimeline.length },
        ]}
      />

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <AdminSectionCard title="Personal & verification information">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-[14px]">
                <div>
                  <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">Full name</p>
                  <p className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-100">
                    {customer.name}
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">Preferred language</p>
                  <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                    {customer.preferredLanguage === 'hi' ? 'Hindi (हिन्दी)' : 'English'}
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">Mobile verification</p>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-[#15803D] dark:text-emerald-400">
                    <ShieldCheck size={15} />
                    <span>{customer.mobileVerified ? 'OTP Verified' : 'Pending'}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">Email verification</p>
                  <p className="mt-0.5">
                    <AdminStatusPill status={customer.emailVerified ? 'verified' : 'pending'} />
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">Saved locations</p>
                  <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                    {(customer.savedAddresses ?? []).length > 0
                      ? customer.savedAddresses
                          .map((a) => `${a.tag}: ${a.location.area}, ${a.location.city}`)
                          .join(' · ')
                      : customer.locationLabel}
                  </p>
                </div>
              </div>
              {!detail.canRevealContact && (
                <div className="mt-4 flex items-center gap-2 rounded-[8px] bg-[#F8FAFC] px-3 py-2 text-[12.5px] text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
                  <Lock size={14} />
                  <span>Private phone and email digits are masked for your admin role.</span>
                </div>
              )}
            </AdminSectionCard>

            <AdminSectionCard
              title="Recent activity"
              action={
                <button
                  type="button"
                  onClick={() => setTab('activity')}
                  className="text-[13px] font-medium text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
                >
                  View full timeline
                </button>
              }
            >
              <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
                {detail.activityTimeline.slice(0, 4).map((ev) => (
                  <div key={ev.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100 capitalize">
                        {ev.title}
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#64748B] dark:text-slate-400">
                        {ev.detail}
                      </p>
                    </div>
                    <span className="shrink-0 text-[12px] text-[#64748B] dark:text-slate-400">
                      {formatDateShort(ev.at)}
                    </span>
                  </div>
                ))}
              </div>
            </AdminSectionCard>
          </div>

          <AdminSectionCard
            title="Internal admin notes"
            subtitle="Private moderation and ops notes"
          >
            {(detail.canEdit || detail.canModerate) && (
              <div className="mb-4 space-y-2">
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add internal note for ops team…"
                  className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] p-2.5 text-[13px] text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={noteInput.trim().length < 3}
                  onClick={() => {
                    adminPortalService.addCustomerInternalNote(session, customer.id, noteInput);
                    setNoteInput('');
                    setTick((t) => t + 1);
                  }}
                >
                  Add internal note
                </Button>
              </div>
            )}

            {detail.internalNotes.length === 0 ? (
              <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                No internal notes added yet.
              </p>
            ) : (
              <div className="space-y-3">
                {detail.internalNotes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-[8px] bg-[#F8FAFC] p-3 text-[13px] dark:bg-slate-800/70"
                  >
                    <p className="text-[#0F172A] dark:text-slate-100">{n.text}</p>
                    <p className="mt-1.5 text-[11.5px] text-[#64748B] dark:text-slate-400">
                      {n.author} · {formatDateTime(n.at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </AdminSectionCard>
        </div>
      )}

      {tab === 'unlocks' && (
        <AdminSectionCard
          title="Paid detail unlock history"
          subtitle="Tracks ₹9 Get Details transactions separately from downstream provider connections."
        >
          {detail.unlockHistory.length === 0 ? (
            <AdminEmptyState
              title="No paid detail unlocks"
              description="This customer has not unlocked any provider contact details yet."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#F1F5F9] text-[12px] font-medium uppercase tracking-wide text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                    <th className="py-3 pr-4">Service</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Provider</th>
                    <th className="py-3 px-4 text-right">Unlock fee</th>
                    <th className="py-3 px-4">Transaction ID</th>
                    <th className="py-3 px-4">Payment status</th>
                    <th className="py-3 pl-4 text-right">Unlock date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
                  {detail.unlockHistory.map((item) => (
                    <tr key={item.id} className="h-[64px]">
                      <td className="py-3 pr-4 font-medium text-[#0F172A] dark:text-slate-100">
                        {item.serviceName}
                      </td>
                      <td className="py-3 px-4">
                        <AdminCategoryIndicator category={item.category} />
                      </td>
                      <td className="py-3 px-4">
                        {item.providerId ? (
                          <Link
                            to={`/admin/providers/${item.providerId}`}
                            className="text-[#1E3A8A] hover:underline dark:text-blue-400"
                          >
                            {item.providerName}
                          </Link>
                        ) : (
                          item.providerName
                        )}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatInr(item.unlockFeeMinor)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12.5px] text-[#64748B]">
                        {item.transactionId}
                      </td>
                      <td className="py-3 px-4">
                        <AdminStatusPill status={item.paymentStatus} />
                      </td>
                      <td className="py-3 pl-4 text-right text-[#64748B]">
                        {formatDateShort(item.unlockDate)}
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
          title="Provider connections"
          subtitle="Direct provider outreach and conversations. Paying to unlock contact details does not imply a completed booking."
        >
          {detail.connections.length === 0 ? (
            <AdminEmptyState
              title="No provider connections yet"
              description="Direct messaging or contact coordination history will appear here."
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
              {detail.connections.map((conn) => (
                <div
                  key={conn.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <AdminAvatar
                      src={conn.providerAvatar}
                      name={conn.providerName}
                      size="md"
                    />
                    <div>
                      <div className="flex items-center gap-2.5">
                        <Link
                          to={`/admin/providers/${conn.providerId}`}
                          className="text-[14px] font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100 dark:hover:text-blue-300"
                        >
                          {conn.providerName}
                        </Link>
                        <AdminCategoryIndicator category={conn.category} />
                      </div>
                      <p className="mt-0.5 text-[13px] text-[#64748B] dark:text-slate-400">
                        {conn.serviceName} · “{conn.historyNote}”
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] text-[#0F172A] dark:text-slate-200">
                      {formatDateShort(conn.connectionDate)}
                    </p>
                    <p className="text-[12px] text-[#64748B] dark:text-slate-400">
                      Coordination active
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'wallet' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <AdminSectionCard>
              <p className="text-[13px] text-[#64748B] dark:text-slate-400">Available balance</p>
              <p className="mt-1.5 text-[28px] font-medium tabular-nums text-[#0F172A] dark:text-slate-100">
                {formatInr(detail.walletSummary.availableBalanceMinor)}
              </p>
            </AdminSectionCard>
            <AdminSectionCard>
              <p className="text-[13px] text-[#64748B] dark:text-slate-400">Total wallet credits</p>
              <p className="mt-1.5 text-[28px] font-medium tabular-nums text-[#15803D] dark:text-emerald-400">
                +{formatInr(detail.walletSummary.creditsMinor)}
              </p>
            </AdminSectionCard>
            <AdminSectionCard>
              <p className="text-[13px] text-[#64748B] dark:text-slate-400">Total debits & unlocks</p>
              <p className="mt-1.5 text-[28px] font-medium tabular-nums text-[#0F172A] dark:text-slate-100">
                -{formatInr(detail.walletSummary.debitsMinor)}
              </p>
            </AdminSectionCard>
          </div>

          <AdminSectionCard
            title="Transaction ledger"
            subtitle="Unlock payments, referral reward credits, and eligible refunds."
          >
            {detail.walletSummary.transactions.length === 0 ? (
              <AdminEmptyState
                title="No transactions recorded"
                description="Wallet credits, refunds, and unlock charges will appear here."
              />
            ) : (
              <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
                {detail.walletSummary.transactions.map((tx) => {
                  const isCredit = tx.purpose === 'referral_reward' || tx.status === 'refunded';
                  return (
                    <div
                      key={tx.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                          {tx.listingTitle || tx.purpose.replace(/_/g, ' ')}
                        </p>
                        <p className="mt-0.5 text-[12.5px] text-[#64748B] dark:text-slate-400">
                          {tx.purpose.replace(/_/g, ' ')} · {tx.receiptNumber} ·{' '}
                          {formatDateTime(tx.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-[14px] font-medium tabular-nums ${
                            isCredit
                              ? 'text-[#15803D] dark:text-emerald-400'
                              : 'text-[#0F172A] dark:text-slate-100'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatInr(tx.amountMinor)}
                        </p>
                        <AdminStatusPill status={tx.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </AdminSectionCard>
        </div>
      )}

      {tab === 'referrals' && (
        <AdminSectionCard
          title="Referral programme activity"
          subtitle={`Unique code: ${detail.referrals.code} · Total rewarded: ${formatInr(detail.referrals.totalRewardedMinor)}`}
        >
          {detail.referrals.items.length === 0 ? (
            <AdminEmptyState
              title="No referral records"
              description="Friends invited by this customer will appear once registered."
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
              {detail.referrals.items.map((ref) => (
                <div
                  key={ref.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                      {ref.referredName}
                    </p>
                    <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">
                      Code {ref.referralCode} · Invited {formatDateShort(ref.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="tabular-nums text-[14px] text-[#0F172A] dark:text-slate-200">
                      {formatInr(ref.rewardMinor)}
                    </span>
                    <AdminStatusPill status={ref.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'support' && (
        <AdminSectionCard
          title="Support requests & communication"
          subtitle="Customer complaints, tickets, and authorised admin outreach."
        >
          {detail.supportTickets.length === 0 ? (
            <AdminEmptyState
              title="No support tickets"
              description="No complaints or assistance requests have been logged by this customer."
            />
          ) : (
            <div className="space-y-3">
              {detail.supportTickets.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-[10px] bg-[#F8FAFC] p-4 dark:bg-slate-800/70"
                >
                  <div className="flex items-start gap-3">
                    <LifeBuoy size={17} className="mt-0.5 text-[#1E3A8A] dark:text-blue-400" />
                    <div>
                      <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                        {t.subject}
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#64748B] dark:text-slate-400">
                        {t.message}
                      </p>
                      <p className="mt-1.5 text-[12px] text-[#64748B]">
                        {t.id} · Assigned to {t.meta.assignedTo} · {formatDateTime(t.createdAt)}
                      </p>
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
        <AdminSectionCard
          title="Account & security timeline"
          subtitle="Login history, verification events, unlock logs, and admin moderation actions."
        >
          <div className="space-y-4">
            {detail.activityTimeline.map((ev) => (
              <div key={ev.id} className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F6F7FA] text-[#475569] dark:bg-slate-800 dark:text-slate-300">
                    {ev.kind === 'contact' ? (
                      <MessageSquare size={14} strokeWidth={1.6} />
                    ) : ev.kind === 'verification' ? (
                      <ShieldCheck size={14} strokeWidth={1.6} />
                    ) : ev.kind === 'unlock' ? (
                      <KeyRound size={14} strokeWidth={1.6} />
                    ) : (
                      <Activity size={14} strokeWidth={1.6} />
                    )}
                  </span>
                  <div>
                    <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100 capitalize">
                      {ev.title}
                    </p>
                    <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                      {ev.detail} · <span className="text-[#475569] dark:text-slate-300">{ev.actor}</span>
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[12px] text-[#64748B] dark:text-slate-400">
                  {formatDateTime(ev.at)}
                </span>
              </div>
            ))}
          </div>
        </AdminSectionCard>
      )}

      {modAction && (
        <AdminModerationDialog
          open={Boolean(modAction)}
          onOpenChange={(o) => !o && setModAction(null)}
          title={`${modAction.charAt(0).toUpperCase() + modAction.slice(1)} ${customer.name}?`}
          description="This action updates customer access and writes a permanent audit log record."
          impactNotice={
            CUSTOMER_STATUS_META[
              modAction === 'reactivate' || modAction === 'unblock'
                ? 'active'
                : modAction === 'suspend'
                  ? 'suspended'
                  : modAction === 'block'
                    ? 'blocked'
                    : 'deactivated'
            ].impact
          }
          confirmLabel={`Confirm ${modAction}`}
          destructive={modAction === 'block' || modAction === 'suspend'}
          requireReason
          showDurationSelector={modAction === 'suspend'}
          onConfirm={async ({ reason, reviewDate }) => {
            adminPortalService.moderateCustomerAccount(session, {
              userId: customer.id,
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
