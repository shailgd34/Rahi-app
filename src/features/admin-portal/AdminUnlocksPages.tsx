import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  FileText,
  IndianRupee,
  Info,
  KeyRound,
  Layers,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
  Store,
  User,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ServiceCategory } from '@/types/domain';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore, usePersistedAdminTab } from './useAdminAuthStore';
import { adminPortalService, type AdminDisputeItem } from './adminPortalService';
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

type UnlockTab = 'unlocks' | 'settlements' | 'connections' | 'disputes';

export function AdminUnlocksPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canEdit = hasAdminPermission(role, 'bookings', 'edit');
  const canRefund = hasAdminPermission(role, 'bookings', 'refund');
  const canExport = hasAdminPermission(role, 'bookings', 'export');

  const [tick, setTick] = useState(0);
  const [tab, setTab] = usePersistedAdminTab<UnlockTab>('unlocks', 'unlocks');
  const [filters, setFilters, resetFilters] = usePersistedFilters('unlocks-v1', {
    category: 'all',
    paymentStatus: 'all',
    disputeStatus: 'all',
    date: 'all',
    customer: 'all',
    provider: 'all',
  });

  const [refundTarget, setRefundTarget] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [noteTarget, setNoteTarget] = useState<{
    id: string;
    label: string;
  } | null>(null);

  const data = useMemo(() => {
    void tick;
    return adminPortalService.listUnlocksAndConnections(session);
  }, [session, tick]);

  const bookingsOverview = useMemo(() => {
    void tick;
    return adminPortalService.listAllBookingsAndSettlements(session);
  }, [session, tick]);

  const customerOptions = useMemo(() => {
    const names = new Set(data.unlocks.map((u) => u.customerName));
    return ['all', ...Array.from(names)];
  }, [data.unlocks]);

  const providerOptions = useMemo(() => {
    const names = new Set(data.unlocks.map((u) => u.providerName));
    return ['all', ...Array.from(names)];
  }, [data.unlocks]);

  const filteredUnlocks = useMemo(() => {
    const now = Date.now();
    return data.unlocks.filter((u) => {
      if (filters.category !== 'all' && u.category !== filters.category) return false;
      if (filters.paymentStatus !== 'all' && u.paymentStatus !== filters.paymentStatus) return false;
      if (filters.customer !== 'all' && u.customerName !== filters.customer) return false;
      if (filters.provider !== 'all' && u.providerName !== filters.provider) return false;
      if (filters.date !== 'all') {
        const ageDays = (now - new Date(u.createdAt).getTime()) / 86400000;
        if (filters.date === '7d' && ageDays > 7) return false;
        if (filters.date === '30d' && ageDays > 30) return false;
      }
      return true;
    });
  }, [data.unlocks, filters]);

  const filteredConnections = useMemo(() => {
    const now = Date.now();
    return data.connections.filter((c) => {
      if (filters.category !== 'all' && c.category !== filters.category) return false;
      if (filters.customer !== 'all' && c.customerName !== filters.customer) return false;
      if (filters.provider !== 'all' && c.providerName !== filters.provider) return false;
      if (filters.date !== 'all') {
        const ageDays = (now - new Date(c.connectedAt).getTime()) / 86400000;
        if (filters.date === '7d' && ageDays > 7) return false;
        if (filters.date === '30d' && ageDays > 30) return false;
      }
      return true;
    });
  }, [data.connections, filters]);

  const filteredDisputes = useMemo(() => {
    return data.disputes.filter((d) => {
      if (filters.category !== 'all' && d.category !== filters.category) return false;
      if (filters.disputeStatus !== 'all' && d.status !== filters.disputeStatus) return false;
      return true;
    });
  }, [data.disputes, filters]);

  const summaryItems = [
    {
      id: 'paid-unlocks',
      label: 'Total bookings',
      value: bookingsOverview.summary.totalBookings,
      icon: KeyRound,
      iconColorClass: 'text-[#1E3A8A] dark:text-blue-400',
      active: tab === 'unlocks' && filters.paymentStatus === 'all',
      onClick: () => {
        setTab('unlocks');
        setFilters({ ...filters, paymentStatus: 'all' });
      },
    },
    {
      id: 'gross-booking-value',
      label: 'Gross booking value',
      value: formatInr(bookingsOverview.summary.grossBookingValueMinor),
      icon: IndianRupee,
      iconColorClass: 'text-[#7C3AED] dark:text-violet-400',
      active: tab === 'unlocks' && filters.paymentStatus === 'succeeded',
      onClick: () => {
        setTab('unlocks');
        setFilters({ ...filters, paymentStatus: 'succeeded' });
      },
    },
    {
      id: 'revenue',
      label: 'Commission revenue',
      value: formatInr(bookingsOverview.summary.commissionRevenueMinor),
      icon: IndianRupee,
      iconColorClass: 'text-[#15803D] dark:text-emerald-400',
    },
    {
      id: 'settlements',
      label: 'Pending settlements',
      value: formatInr(bookingsOverview.summary.pendingSettlementsMinor),
      icon: CreditCard,
      iconColorClass: 'text-[#D97706] dark:text-amber-300',
      active: tab === 'settlements',
      onClick: () => setTab('settlements'),
    },
  ];

  type UnlockRow = (typeof filteredUnlocks)[number];
  const unlockColumns: AdminColumn<UnlockRow>[] = [
    {
      id: 'unlock',
      header: 'Booking',
      sortValue: (u) => new Date(u.createdAt).getTime(),
      csvValue: (u) => `${u.receiptNumber} (${formatDateShort(u.createdAt)})`,
      cell: (u) => (
        <Link
          to={`/admin/unlocks/${u.id}`}
          onClick={(e) => e.stopPropagation()}
          className="group block py-0.5"
        >
          <p className="font-mono text-[13px] font-medium text-[#0F172A] group-hover:text-[#1E3A8A] dark:text-slate-100 dark:group-hover:text-blue-300">
            {u.receiptNumber}
          </p>
          <p className="text-[12px] text-[#64748B]">{formatDateShort(u.createdAt)}</p>
        </Link>
      ),
    },
    {
      id: 'service',
      header: 'Service',
      sortValue: (u) => u.serviceName,
      csvValue: (u) => `${u.serviceName} — ${u.providerName}`,
      cell: (u) => (
        <div className="flex items-center gap-2.5">
          {u.serviceImage ? (
            <img
              src={u.serviceImage}
              alt={u.serviceName}
              className="h-10 w-10 shrink-0 rounded-[8px] bg-slate-100 object-cover dark:bg-slate-800"
            />
          ) : (
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#F6F7FA] text-[#64748B] dark:bg-slate-800">
              <Layers size={16} />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate max-w-[170px] text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
              {u.serviceName}
            </p>
            <p className="truncate text-[12px] text-[#64748B]">{u.providerName}</p>
          </div>
        </div>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      sortValue: (u) => u.customerName,
      cell: (u) => (
        <Link
          to={`/admin/customers/${u.customerId}`}
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2.5 hover:text-[#1E3A8A]"
        >
          <AdminAvatar src={u.customerAvatar} name={u.customerName} size="sm" />
          <span className="truncate max-w-[140px] text-[14px] font-normal text-[#0F172A] dark:text-slate-200">
            {u.customerName}
          </span>
        </Link>
      ),
    },
    {
      id: 'category',
      header: 'Services',
      sortValue: (u) => u.category,
      cell: (u) => <AdminCategoryIndicator category={u.category} />,
    },
    {
      id: 'fee',
      header: 'Commission',
      align: 'right',
      sortValue: (u) => u.unlockFeeMinor,
      csvValue: (u) => Math.round(u.unlockFeeMinor / 100),
      cell: (u) => <span className="tabular-nums text-[14px]">{formatInr(u.unlockFeeMinor)}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (u) => u.paymentStatus,
      cell: (u) => <AdminStatusPill status={u.paymentStatus} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (u) => {
        const linkedDispute = data.disputes.find((d) => d.unlockId === u.id);
        const items: ThreeDotMenuItem[] = [
          {
            id: 'details',
            label: 'View details',
            icon: Eye,
            onSelect: () => navigate(`/admin/unlocks/${u.id}`),
          },
          {
            id: 'customer',
            label: 'View customer',
            icon: User,
            onSelect: () => navigate(`/admin/customers/${u.customerId}`),
          },
          {
            id: 'provider',
            label: 'View provider',
            icon: Store,
            onSelect: () =>
              u.providerId
                ? navigate(`/admin/providers/${u.providerId}`)
                : navigate('/admin-portal/providers'),
          },
          {
            id: 'tx',
            label: 'View transaction',
            icon: CreditCard,
            onSelect: () => navigate('/admin-portal/transactions'),
          },
          {
            id: 'contact-cust',
            label: 'Contact customer',
            icon: MessageSquare,
            dividerBefore: true,
            onSelect: () => navigate(`/admin/unlocks/${u.id}`),
          },
          {
            id: 'contact-prov',
            label: 'Contact provider',
            icon: MessageSquare,
            onSelect: () => navigate(`/admin/unlocks/${u.id}`),
          },
          ...(canEdit
            ? [
                {
                  id: 'note',
                  label: 'Add internal note',
                  icon: FileText,
                  dividerBefore: true,
                  onSelect: () => setNoteTarget({ id: u.id, label: u.receiptNumber }),
                },
              ]
            : []),
          ...(linkedDispute
            ? [
                {
                  id: 'dispute',
                  label: 'Review dispute',
                  icon: ShieldAlert,
                  onSelect: () => navigate(`/admin/disputes/${linkedDispute.id}`),
                },
              ]
            : []),
          ...(canRefund && u.paymentStatus === 'succeeded'
            ? [
                {
                  id: 'refund',
                  label: 'Process refund',
                  icon: RotateCcw,
                  destructive: true,
                  dividerBefore: true,
                  onSelect: () => setRefundTarget({ id: u.id, label: u.receiptNumber }),
                },
              ]
            : []),
        ];
        return <AdminThreeDotMenu items={items} label={`Actions for ${u.receiptNumber}`} />;
      },
    },
  ];

  type ConnRow = (typeof filteredConnections)[number];
  const connectionColumns: AdminColumn<ConnRow>[] = [
    {
      id: 'customer',
      header: 'Customer',
      sortValue: (c) => c.customerName,
      cell: (c) => (
        <Link
          to={`/admin/customers/${c.customerId}`}
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2.5 hover:text-[#1E3A8A]"
        >
          <AdminAvatar src={c.customerAvatar} name={c.customerName} size="sm" />
          <span className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
            {c.customerName}
          </span>
        </Link>
      ),
    },
    {
      id: 'provider',
      header: 'Provider',
      sortValue: (c) => c.providerName,
      cell: (c) => (
        <Link
          to={`/admin/providers/${c.providerId}`}
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2.5 hover:text-[#1E3A8A]"
        >
          <AdminAvatar src={c.providerAvatar} name={c.providerName} size="sm" />
          <span className="text-[14px] text-[#0F172A] dark:text-slate-200">{c.providerName}</span>
        </Link>
      ),
    },
    {
      id: 'service',
      header: 'Service',
      sortValue: (c) => c.serviceName,
      cell: (c) => (
        <Link
          to={`/admin/listings/${c.listingId}`}
          onClick={(e) => e.stopPropagation()}
          className="text-[14px] hover:text-[#1E3A8A]"
        >
          {c.serviceName}
        </Link>
      ),
    },
    {
      id: 'category',
      header: 'Services',
      sortValue: (c) => c.category,
      cell: (c) => <AdminCategoryIndicator category={c.category} />,
    },
    {
      id: 'connectedAt',
      header: 'Connected',
      sortValue: (c) => new Date(c.connectedAt).getTime(),
      csvValue: (c) => formatDateShort(c.connectedAt),
      cell: (c) => <span className="text-[14px] text-[#64748B]">{formatDateShort(c.connectedAt)}</span>,
    },
    {
      id: 'method',
      header: 'Method',
      sortValue: (c) => c.method,
      cell: (c) => <span className="text-[13.5px] text-[#475569]">{c.method}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (c) => c.status,
      cell: (c) => <AdminStatusPill status={c.status} />,
    },
  ];

  type DisputeRow = AdminDisputeItem;
  const disputeColumns: AdminColumn<DisputeRow>[] = [
    {
      id: 'dispute',
      header: 'Dispute',
      sortValue: (d) => new Date(d.submittedAt).getTime(),
      csvValue: (d) => `${d.id} (${formatDateShort(d.submittedAt)})`,
      cell: (d) => (
        <Link
          to={`/admin/disputes/${d.id}`}
          onClick={(e) => e.stopPropagation()}
          className="group block"
        >
          <p className="font-mono text-[13px] font-medium text-[#0F172A] group-hover:text-[#1E3A8A] dark:text-slate-100">
            {d.id}
          </p>
          <p className="text-[12px] text-[#64748B]">{formatDateShort(d.submittedAt)}</p>
        </Link>
      ),
    },
    {
      id: 'parties',
      header: 'Parties',
      sortValue: (d) => d.customerName,
      cell: (d) => (
        <div>
          <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
            {d.customerName}
          </p>
          <p className="text-[12px] text-[#64748B]">Provider: {d.providerName}</p>
        </div>
      ),
    },
    {
      id: 'service',
      header: 'Service',
      sortValue: (d) => d.serviceName,
      cell: (d) => (
        <div className="flex items-center gap-2">
          <AdminCategoryIndicator category={d.category} />
          <span className="text-[14px]">{d.serviceName}</span>
        </div>
      ),
    },
    {
      id: 'reason',
      header: 'Reason',
      sortValue: (d) => d.reason,
      cell: (d) => (
        <span title={d.reason} className="block max-w-[220px] truncate text-[13.5px] text-[#475569]">
          {d.reason}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (d) => d.status,
      cell: (d) => <AdminStatusPill status={d.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (d) => (
        <AdminThreeDotMenu
          label={`Actions for ${d.id}`}
          items={[
            {
              id: 'review',
              label: 'Review dispute',
              icon: Eye,
              onSelect: () => navigate(`/admin/disputes/${d.id}`),
            },
            ...(d.unlockId
              ? [
                  {
                    id: 'unlock',
                    label: 'View unlock details',
                    icon: KeyRound,
                    onSelect: () => navigate(`/admin/unlocks/${d.unlockId}`),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  const commonFilterFields = [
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
    ...(tab === 'unlocks'
      ? [
          {
            id: 'paymentStatus',
            label: 'Payment status',
            value: filters.paymentStatus,
            options: [
              { value: 'all', label: 'All payment states' },
              { value: 'succeeded', label: 'Successful' },
              { value: 'pending', label: 'Pending' },
              { value: 'failed', label: 'Failed' },
              { value: 'refunded', label: 'Refunded' },
            ],
          },
        ]
      : []),
    ...(tab === 'disputes'
      ? [
          {
            id: 'disputeStatus',
            label: 'Dispute status',
            value: filters.disputeStatus,
            options: [
              { value: 'all', label: 'All dispute states' },
              { value: 'open', label: 'Open' },
              { value: 'under_review', label: 'Under review' },
              { value: 'resolved', label: 'Resolved' },
              { value: 'closed', label: 'Closed' },
            ],
          },
        ]
      : []),
    {
      id: 'date',
      label: 'Date range',
      value: filters.date,
      options: [
        { value: 'all', label: 'Any time' },
        { value: '7d', label: 'Last 7 days' },
        { value: '30d', label: 'Last 30 days' },
      ],
    },
    {
      id: 'customer',
      label: 'Customer',
      value: filters.customer,
      options: customerOptions.map((c) => ({
        value: c,
        label: c === 'all' ? 'All customers' : c,
      })),
    },
    {
      id: 'provider',
      label: 'Provider',
      value: filters.provider,
      options: providerOptions.map((p) => ({
        value: p,
        label: p === 'all' ? 'All providers' : p,
      })),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
          Bookings &amp; Settlements
        </h1>
        <p className="mt-0.5 text-[14px] font-normal text-[#64748B] dark:text-slate-400">
          Manage customer bookings, commissions, OTP/QR verifications, and provider settlements.
        </p>
      </div>

      <AdminSummaryStrip items={summaryItems} />

      <AdminTabPanelContainer
        activeTab={tab}
        onChange={(next) => setTab(next as UnlockTab)}
        tabs={[
          { id: 'unlocks', label: 'Bookings', icon: KeyRound },
          { id: 'settlements', label: 'Settlements', icon: CreditCard },
          { id: 'connections', label: 'Connections', icon: UserPlus },
          { id: 'disputes', label: 'Disputes', icon: ShieldAlert },
        ]}
      >

      {tab === 'unlocks' && (
        <AdminDataTable
          rows={filteredUnlocks}
          columns={unlockColumns}
          searchPlaceholder="Search bookings..."
          searchFilter={(u, q) =>
            u.receiptNumber.toLowerCase().includes(q) ||
            u.id.toLowerCase().includes(q) ||
            u.serviceName.toLowerCase().includes(q) ||
            u.customerName.toLowerCase().includes(q) ||
            u.providerName.toLowerCase().includes(q)
          }
          filterFields={commonFilterFields}
          onApplyFilters={(next) =>
            setFilters({
              ...filters,
              category: (next.category as ServiceCategory | 'all') ?? 'all',
              paymentStatus: next.paymentStatus ?? 'all',
              date: next.date ?? 'all',
              customer: next.customer ?? 'all',
              provider: next.provider ?? 'all',
            })
          }
          onRemoveFilter={(id) => setFilters({ ...filters, [id]: 'all' })}
          onResetFilters={resetFilters}
          defaultHiddenColumns={['category']}
          defaultSortColId="unlock"
          defaultSortDir="desc"
          exportFilename="rahi-bookings-history.csv"
          canExport={canExport}
          emptyTitle="No bookings found"
          emptyDescription="Adjust filters or search terms to review customer bookings."
          onRowClick={(u) => navigate(`/admin/unlocks/${u.id}`)}
        />
      )}

      {tab === 'settlements' && (
        <AdminDataTable
          rows={bookingsOverview.settlements}
          columns={[
            {
              id: 'code',
              header: 'Booking',
              sortValue: (s) => s.bookingCode,
              cell: (s) => (
                <div>
                  <p className="font-mono text-[13px] font-semibold text-[#0F172A] dark:text-slate-100">
                    {s.bookingCode}
                  </p>
                  <p className="text-[12px] text-[#64748B]">{formatDateShort(s.createdAt)}</p>
                </div>
              ),
            },
            {
              id: 'service',
              header: 'Service & Provider',
              sortValue: (s) => s.listingTitle,
              cell: (s) => (
                <div>
                  <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                    {s.listingTitle}
                  </p>
                  <p className="text-[12px] text-[#64748B]">{s.providerName}</p>
                </div>
              ),
            },
            {
              id: 'paid',
              header: 'Customer Paid',
              align: 'right',
              sortValue: (s) => s.customerPaidMinor,
              cell: (s) => <span className="tabular-nums text-[14px]">{formatInr(s.customerPaidMinor)}</span>,
            },
            {
              id: 'commission',
              header: 'Commission',
              align: 'right',
              sortValue: (s) => s.commissionMinor,
              cell: (s) => <span className="tabular-nums text-[14px] text-[#1E3A8A]">{formatInr(s.commissionMinor)}</span>,
            },
            {
              id: 'net',
              header: 'Provider Net',
              align: 'right',
              sortValue: (s) => s.netEarningMinor,
              cell: (s) => <span className="tabular-nums text-[14px] font-semibold text-[#15803D]">{formatInr(s.netEarningMinor)}</span>,
            },
            {
              id: 'status',
              header: 'Status',
              sortValue: (s) => s.status,
              cell: (s) => <AdminStatusPill status={s.status} />,
            },
            {
              id: 'actions',
              header: 'Actions',
              align: 'right',
              cell: (s) =>
                s.status === 'pending' && canEdit ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      adminPortalService.releaseSettlementAdmin(session, s.bookingId);
                      setTick((t) => t + 1);
                    }}
                  >
                    Release settlement
                  </Button>
                ) : (
                  <span className="text-[12.5px] text-[#64748B] capitalize">{s.status}</span>
                ),
            },
          ]}
          searchPlaceholder="Search settlements..."
          searchFilter={(s, q) =>
            s.bookingCode.toLowerCase().includes(q) ||
            s.listingTitle.toLowerCase().includes(q) ||
            s.providerName.toLowerCase().includes(q)
          }
          exportFilename="rahi-provider-settlements.csv"
          canExport={canExport}
          emptyTitle="No settlement records"
          emptyDescription="Provider settlements appear here as bookings are created."
        />
      )}

      {tab === 'connections' && (
        <AdminDataTable
          rows={filteredConnections}
          columns={connectionColumns}
          searchPlaceholder="Search connections..."
          searchFilter={(c, q) =>
            c.customerName.toLowerCase().includes(q) ||
            c.providerName.toLowerCase().includes(q) ||
            c.serviceName.toLowerCase().includes(q)
          }
          filterFields={commonFilterFields}
          onApplyFilters={(next) =>
            setFilters({
              ...filters,
              category: (next.category as ServiceCategory | 'all') ?? 'all',
              date: next.date ?? 'all',
              customer: next.customer ?? 'all',
              provider: next.provider ?? 'all',
            })
          }
          onRemoveFilter={(id) => setFilters({ ...filters, [id]: 'all' })}
          onResetFilters={resetFilters}
          defaultHiddenColumns={['method']}
          exportFilename="rahi-customer-connections.csv"
          canExport={canExport}
          emptyTitle="No recorded customer connections"
          emptyDescription="Recorded customer-provider conversations appear here."
        />
      )}

      {tab === 'disputes' && (
        <AdminDataTable
          rows={filteredDisputes}
          columns={disputeColumns}
          searchPlaceholder="Search disputes..."
          searchFilter={(d, q) =>
            d.id.toLowerCase().includes(q) ||
            d.customerName.toLowerCase().includes(q) ||
            d.providerName.toLowerCase().includes(q) ||
            d.reason.toLowerCase().includes(q)
          }
          filterFields={commonFilterFields}
          onApplyFilters={(next) =>
            setFilters({
              ...filters,
              category: (next.category as ServiceCategory | 'all') ?? 'all',
              disputeStatus: next.disputeStatus ?? 'all',
            })
          }
          onRemoveFilter={(id) => setFilters({ ...filters, [id]: 'all' })}
          onResetFilters={resetFilters}
          exportFilename="rahi-unlock-disputes.csv"
          canExport={canExport}
          emptyTitle="No disputes found"
          emptyDescription="Reported issues related to detail unlocks and connections appear here."
          onRowClick={(d) => navigate(`/admin/disputes/${d.id}`)}
        />
      )}
      </AdminTabPanelContainer>

      {refundTarget && (
        <AdminModerationDialog
          open={Boolean(refundTarget)}
          onOpenChange={(o) => !o && setRefundTarget(null)}
          title={`Refund unlock fee (${refundTarget.label})?`}
          description="Refunds the ₹9 detail unlock fee back to the customer while preserving unlock and audit history."
          impactNotice="Unlock revenue metrics deduct this refunded amount immediately. Existing connection threads are preserved."
          confirmLabel="Process refund"
          destructive
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.processUnlockRefund(session, refundTarget.id, reason);
            setTick((t) => t + 1);
          }}
        />
      )}

      {noteTarget && (
        <AdminModerationDialog
          open={Boolean(noteTarget)}
          onOpenChange={(o) => !o && setNoteTarget(null)}
          title={`Internal note — ${noteTarget.label}`}
          description="Internal notes are visible only to authorised staff."
          confirmLabel="Save Note"
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.addUnlockInternalNote(session, noteTarget.id, reason);
            setTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}

export function AdminUnlockDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAdminAuthStore((s) => s.session);
  const [tick, setTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [noteInput, setNoteInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<'unlock' | 'tx' | 'receipt' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 140);
    return () => clearTimeout(t);
  }, [id]);

  const detailState = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing unlock identifier.' };
    try {
      return { data: adminPortalService.getUnlockDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to load unlock details.' };
    }
  }, [session, id, tick]);

  if (loading) {
    return (
      <div className="space-y-4">
        <AdminSkeletonBlock className="h-7 w-56 rounded-[6px]" />
        <AdminSkeletonBlock className="h-32 w-full rounded-[8px]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((k) => (
            <AdminSkeletonBlock key={k} className="h-[92px] rounded-[8px]" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <AdminSkeletonBlock className="h-28 rounded-[8px]" />
          <AdminSkeletonBlock className="h-28 rounded-[8px]" />
        </div>
      </div>
    );
  }

  if (detailState.error || !detailState.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/unlocks"
          backLabel="Unlocks & Connections"
          items={[{ label: 'Not Found' }]}
        />
        <AdminErrorState message={detailState.error ?? 'Unlock record not found.'} />
      </div>
    );
  }

  const detail = detailState.data;
  const { unlock, customerProfile, providerProfile } = detail;

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

  const copyToken = async (key: 'unlock' | 'tx' | 'receipt', val: string) => {
    try {
      await navigator.clipboard?.writeText(val);
    } catch {
      // Clipboard blocked in headless sandbox
    }
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const isMockMethod =
    unlock.paymentMethod.includes('mock') || unlock.paymentMethod.includes('test');
  const formattedMethod = unlock.paymentMethod
    .replace(/_mock/gi, '')
    .replace(/_/g, ' ')
    .toUpperCase();
  const refundableBalanceMinor =
    unlock.paymentStatus === 'succeeded' && !unlock.refundInfo ? unlock.unlockFeeMinor : 0;
  const refundEligible = detail.canRefund && refundableBalanceMinor > 0;
  const refundedMinor = unlock.refundInfo ? unlock.unlockFeeMinor : 0;

  const hasCustomerPhone = customerProfile.displayPhone !== 'Not provided';
  const hasCustomerEmail = customerProfile.displayEmail !== 'Not provided';
  const hasProviderPhone = providerProfile.displayPhone !== 'Not provided';
  const hasProviderEmail = providerProfile.displayEmail !== 'Not provided';

  return (
    <div className="space-y-4">
      <AdminBreadcrumb
        backTo="/admin-portal/unlocks"
        backLabel="Unlocks & Connections"
        items={[{ label: unlock.receiptNumber }]}
      />

      {feedback && (
        <div className="rounded-[8px] bg-[#F0FDF4] px-4 py-2.5 text-[13px] font-medium text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Header Overview — Service primary identity + Compact Transaction Details */}
      <div className="rounded-[8px] bg-white p-5 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5">
            {unlock.serviceImage && (
              <img
                src={unlock.serviceImage}
                alt={unlock.serviceName}
                className="h-14 w-14 shrink-0 rounded-[8px] object-cover"
              />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[22px] font-semibold leading-tight text-[#0F172A] dark:text-slate-100">
                  <Link
                    to={`/admin/listings/${unlock.listingId}`}
                    className="inline-flex items-center gap-1.5 hover:text-[#1E3A8A] hover:underline dark:hover:text-blue-300"
                  >
                    <span>{unlock.serviceName}</span>
                    <ExternalLink size={14} className="shrink-0 opacity-60" />
                  </Link>
                </h1>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#475567] dark:text-slate-300">
                <span className="font-medium text-[#0F172A] dark:text-slate-100">
                  Receipt {unlock.receiptNumber}
                </span>
                <AdminCategoryIndicator category={unlock.category} />
                <AdminStatusPill status={unlock.paymentStatus} />
                <span className="text-[#64748B] tabular-nums dark:text-slate-400">
                  {formatDateTime(unlock.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              to="/admin-portal/transactions"
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <CreditCard size={14} strokeWidth={1.6} />
              <span>Transactions</span>
            </Link>
            {refundEligible && (
              <button
                type="button"
                onClick={() => setRefundOpen(true)}
                className="inline-flex h-[36px] items-center gap-1.5 rounded-[6px] border border-[#FECACA] bg-white px-3 text-[13px] font-medium text-[#DC2626] transition-colors hover:bg-[#FEF2F2] cursor-pointer dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <RotateCcw size={14} strokeWidth={1.7} />
                <span>Issue refund</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Technical Transaction Details + Revenue Boundary */}
        <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 border-t border-[#F1F5F9] pt-3.5 text-[12.5px] sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#64748B] dark:text-slate-400">Unlock ID</span>
            <button
              type="button"
              onClick={() => copyToken('unlock', unlock.id)}
              title="Copy unlock ID"
              className="inline-flex max-w-[165px] items-center gap-1.5 font-mono text-[12px] text-[#0F172A] hover:text-[#1E3A8A] cursor-pointer dark:text-slate-200"
            >
              <span className="truncate">{unlock.id}</span>
              {copiedId === 'unlock' ? (
                <Check size={12.5} className="shrink-0 text-[#15803D]" />
              ) : (
                <Copy size={12.5} className="shrink-0 text-[#94A3B8]" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#64748B] dark:text-slate-400">Transaction ID</span>
            <button
              type="button"
              onClick={() => copyToken('tx', unlock.transactionId)}
              title="Copy transaction ID"
              className="inline-flex max-w-[165px] items-center gap-1.5 font-mono text-[12px] text-[#0F172A] hover:text-[#1E3A8A] cursor-pointer dark:text-slate-200"
            >
              <span className="truncate">{unlock.transactionId}</span>
              {copiedId === 'tx' ? (
                <Check size={12.5} className="shrink-0 text-[#15803D]" />
              ) : (
                <Copy size={12.5} className="shrink-0 text-[#94A3B8]" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#64748B] dark:text-slate-400">Payment method</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] dark:text-slate-200">
              <span>{formattedMethod}</span>
              {isMockMethod && (
                <span className="rounded-[4px] bg-[#FFFBEB] px-1.5 py-0.5 text-[11px] font-medium text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300">
                  Test payment method
                </span>
              )}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#64748B] dark:text-slate-400">Listed service price</span>
            <span
              title="Paid directly between customer and provider — excluded from Raahi earnings"
              className="font-medium tabular-nums text-[#0F172A] dark:text-slate-200"
            >
              {formatInr(unlock.servicePriceMinor)} · Direct
            </span>
          </div>
        </div>
      </div>

      {/* 4 Compact KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[8px] bg-white p-4 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-[#475467] dark:text-slate-400">
              Unlock fee
            </p>
            <KeyRound size={17} strokeWidth={1.65} className="text-[#1E3A8A] dark:text-blue-400" />
          </div>
          <p className="mt-2 text-[22px] font-semibold tabular-nums leading-7 text-[#0F172A] dark:text-slate-100">
            {formatInr(unlock.unlockFeeMinor)}
          </p>
        </div>

        <div className="rounded-[8px] bg-white p-4 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-[#475467] dark:text-slate-400">
              Refunded amount
            </p>
            <RotateCcw size={17} strokeWidth={1.65} className="text-[#64748B] dark:text-slate-400" />
          </div>
          <p className="mt-2 text-[22px] font-semibold tabular-nums leading-7 text-[#0F172A] dark:text-slate-100">
            {formatInr(refundedMinor)}
          </p>
        </div>

        <div className="rounded-[8px] bg-white p-4 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-[#475467] dark:text-slate-400">
              Net revenue
            </p>
            <IndianRupee
              size={17}
              strokeWidth={1.65}
              className="text-[#15803D] dark:text-emerald-400"
            />
          </div>
          <p className="mt-2 text-[22px] font-semibold tabular-nums leading-7 text-[#15803D] dark:text-emerald-400">
            {formatInr(unlock.netUnlockRevenueMinor)}
          </p>
        </div>

        <div className="rounded-[8px] bg-white p-4 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-medium text-[#475467] dark:text-slate-400">
              Connection status
            </p>
            <MessageSquare
              size={17}
              strokeWidth={1.65}
              className="text-[#0891B2] dark:text-cyan-400"
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <AdminStatusPill status={unlock.connectionStatus} />
            <span className="text-[12px] text-[#64748B]">
              {unlock.connectionStatus === 'connected' ? 'Chat active' : 'No chat yet'}
            </span>
          </div>
        </div>
      </div>

      {/* Two-Column Customer & Provider Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[8px] bg-white p-4 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <p className="mb-3 text-[12.5px] font-semibold text-[#475467] dark:text-slate-400">
            Customer
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <AdminAvatar
                src={customerProfile.avatarUrl}
                name={customerProfile.name}
                size="md"
              />
              <div className="min-w-0">
                <Link
                  to={`/admin/customers/${customerProfile.id}`}
                  className="block truncate text-[15px] font-semibold text-[#0F172A] hover:text-[#1E3A8A] hover:underline dark:text-slate-100"
                >
                  {customerProfile.name}
                </Link>
                {(hasCustomerPhone || hasCustomerEmail) && (
                  <p className="truncate text-[13px] text-[#64748B]">
                    {[
                      hasCustomerPhone ? customerProfile.displayPhone : null,
                      hasCustomerEmail ? customerProfile.displayEmail : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                to={`/admin/customers/${customerProfile.id}`}
                className="inline-flex h-[36px] items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <User size={14} strokeWidth={1.6} />
                <span>View profile</span>
              </Link>
              <AdminContactMenu
                recipientName={customerProfile.name}
                rawPhone={customerProfile.rawPhone}
                rawEmail={customerProfile.rawEmail}
                canRevealContact={detail.canRevealContact}
                canSupportMessage={detail.canSupportMessage}
                showUnavailableMethods
                onAction={(ch, msg) => {
                  adminPortalService.logCustomerContactAction(
                    session,
                    customerProfile.id,
                    ch,
                    msg,
                  );
                  notify(`Contacted ${customerProfile.name}.`);
                }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-[8px] bg-white p-4 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <p className="mb-3 text-[12.5px] font-semibold text-[#475467] dark:text-slate-400">
            Service provider
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <AdminAvatar
                src={providerProfile.avatarUrl}
                name={providerProfile.name}
                size="md"
              />
              <div className="min-w-0">
                <Link
                  to={`/admin/providers/${providerProfile.id}`}
                  className="block truncate text-[15px] font-semibold text-[#0F172A] hover:text-[#1E3A8A] hover:underline dark:text-slate-100"
                >
                  {providerProfile.name}
                </Link>
                {(hasProviderPhone || hasProviderEmail) && (
                  <p className="truncate text-[13px] text-[#64748B]">
                    {[
                      hasProviderPhone ? providerProfile.displayPhone : null,
                      hasProviderEmail ? providerProfile.displayEmail : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                to={`/admin/providers/${providerProfile.id}`}
                className="inline-flex h-[36px] items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <Store size={14} strokeWidth={1.6} />
                <span>View profile</span>
              </Link>
              <AdminContactMenu
                recipientName={providerProfile.name}
                rawPhone={providerProfile.rawPhone}
                rawEmail={providerProfile.rawEmail}
                canRevealContact={detail.canRevealContact}
                canSupportMessage={detail.canSupportMessage}
                showUnavailableMethods
                onAction={(ch, msg) => {
                  if (providerProfile.id) {
                    adminPortalService.logProviderContactAction(
                      session,
                      providerProfile.id,
                      ch,
                      msg,
                    );
                  }
                  notify(`Contacted ${providerProfile.name}.`);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Revenue / Connection Clarification Strip */}
      <div className="flex items-center gap-2 rounded-[8px] bg-[#F8FAFC] px-3.5 py-2.5 text-[12.5px] text-[#475567] dark:bg-slate-900/70 dark:text-slate-300">
        <Info size={14} strokeWidth={1.7} className="shrink-0 text-[#1E3A8A] dark:text-blue-400" />
        <span>
          Raahi collects {formatInr(unlock.unlockFeeMinor)} platform commission on this booking while the base service amount is settled with the provider after verification.
        </span>
      </div>

      {/* Activity Timeline & Internal Notes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[8px] bg-white p-5 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <AdminAccountActivityTimeline
            events={detail.activityTimeline}
            title="Activity timeline"
          />
        </div>

        <div className="rounded-[8px] bg-white p-5 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="adm-section-title text-[#101828] dark:text-slate-100">Internal notes</h2>
            <span className="text-[12px] text-[#64748B]">Private to admins</span>
          </div>

          {noteError && (
            <div className="mb-3 rounded-[6px] bg-[#FEF2F2] px-3 py-2 text-[12.5px] text-[#DC2626] dark:bg-rose-950/40 dark:text-rose-300">
              {noteError}
            </div>
          )}

          {detail.canEdit && (
            <div className="mb-4 space-y-2">
              <textarea
                rows={3}
                value={noteInput}
                onChange={(e) => {
                  setNoteInput(e.target.value);
                  if (noteError) setNoteError(null);
                }}
                placeholder="Add internal note about this unlock…"
                className="w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[13px] text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <Button
                variant="secondary"
                size="sm"
                className="h-[36px] min-h-0 rounded-[6px]"
                loading={savingNote}
                disabled={!noteInput.trim() || savingNote}
                onClick={() => {
                  setNoteError(null);
                  setSavingNote(true);
                  try {
                    adminPortalService.addUnlockInternalNote(session, unlock.id, noteInput);
                    setNoteInput('');
                    setTick((t) => t + 1);
                    notify('Internal note saved.');
                  } catch (err) {
                    setNoteError(
                      err instanceof Error ? err.message : 'Unable to save internal note.',
                    );
                  } finally {
                    setSavingNote(false);
                  }
                }}
              >
                Save note
              </Button>
            </div>
          )}

          {detail.internalNotes.length === 0 ? (
            <p className="rounded-[6px] border border-dashed border-[#E2E8F0] px-3 py-5 text-center text-[13px] text-[#64748B] dark:border-slate-800">
              No internal notes recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9] rounded-[6px] border border-[#E2E8F0] dark:divide-slate-800 dark:border-slate-800">
              {detail.internalNotes.map((n) => (
                <div key={n.id} className="px-3.5 py-2.5 text-[13px]">
                  <p className="text-[#0F172A] dark:text-slate-100">{n.text}</p>
                  <p className="mt-1 text-[12px] text-[#64748B]">
                    {n.author} · {formatDateTime(n.at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AdminModerationDialog
        open={refundOpen}
        onOpenChange={setRefundOpen}
        title="Confirm unlock fee refund"
        description="Issues a full refund for this booking payment, updates net commission revenue, reverses pending settlement, and records an audit entry."
        summaryRows={[
          { label: 'Receipt ID', value: unlock.receiptNumber },
          { label: 'Paid amount', value: formatInr(unlock.unlockFeeMinor) },
          { label: 'Refundable balance', value: formatInr(refundableBalanceMinor) },
          { label: 'Refund amount', value: formatInr(refundableBalanceMinor) },
        ]}
        confirmLabel="Confirm refund"
        tone="destructive"
        requireReason
        reasonLabel="Refund reason (required)"
        reasonPlaceholder="e.g. Duplicate payment or unreachable provider details…"
        onConfirm={async ({ reason }) => {
          if (!refundEligible) {
            throw new Error('This unlock has already been refunded or is not eligible.');
          }
          adminPortalService.processUnlockRefund(session, unlock.id, reason);
          setTick((t) => t + 1);
          notify('Unlock fee refund processed.');
        }}
      />
    </div>
  );
}

export function AdminDisputeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAdminAuthStore((s) => s.session);
  const [tick, setTick] = useState(0);
  const [messageInput, setMessageInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const state = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing dispute ID.' };
    try {
      return { data: adminPortalService.getDisputeDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Dispute not found.' };
    }
  }, [session, id, tick]);

  if (state.error || !state.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/unlocks"
          backLabel="Unlocks & Connections"
          items={[
            { label: 'Unlocks & Connections', to: '/admin-portal/unlocks' },
            { label: 'Dispute Not Found' },
          ]}
        />
        <AdminErrorState message={state.error ?? 'Dispute record could not be loaded.'} />
      </div>
    );
  }

  const { dispute, canEdit } = state.data;

  return (
    <div className="space-y-5">
      <AdminBreadcrumb
        backTo="/admin-portal/unlocks"
        backLabel="Unlocks & Connections"
        items={[
          { label: 'Unlocks & Connections', to: '/admin-portal/unlocks' },
          { label: dispute.id },
        ]}
      />

      <AdminSectionCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[24px] font-semibold text-[#0F172A] dark:text-slate-100">
                {dispute.id}
              </h1>
              <AdminStatusPill status={dispute.status} />
              <AdminCategoryIndicator category={dispute.category} />
            </div>
            <p className="mt-1 text-[14px] font-medium text-[#0F172A] dark:text-slate-200">
              {dispute.reason}
            </p>
            <p className="mt-1 text-[13.5px] text-[#475569] dark:text-slate-300">
              {dispute.details}
            </p>
            <p className="mt-2 text-[12.5px] text-[#64748B]">
              Customer:{' '}
              <Link to={`/admin/customers/${dispute.customerId}`} className="text-[#1E3A8A] hover:underline">
                {dispute.customerName}
              </Link>{' '}
              · Provider:{' '}
              <Link to={`/admin/providers/${dispute.providerId}`} className="text-[#1E3A8A] hover:underline">
                {dispute.providerName}
              </Link>{' '}
              {dispute.unlockId && (
                <>
                  ·{' '}
                  <Link to={`/admin/unlocks/${dispute.unlockId}`} className="text-[#1E3A8A] hover:underline">
                    View unlock {dispute.unlockId}
                  </Link>
                </>
              )}
            </p>
          </div>

          {canEdit && (
            <div className="flex flex-wrap gap-2">
              {dispute.status === 'open' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    adminPortalService.updateDispute(session, dispute.id, {
                      status: 'under_review',
                    });
                    setTick((t) => t + 1);
                  }}
                >
                  Mark under review
                </Button>
              )}
              {(dispute.status === 'open' || dispute.status === 'under_review') && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    adminPortalService.updateDispute(session, dispute.id, {
                      status: 'resolved',
                      resolutionNote: 'Resolved by Raahi Operations',
                    });
                    setTick((t) => t + 1);
                  }}
                >
                  Resolve dispute
                </Button>
              )}
              {dispute.status !== 'closed' && (
                <Button
                  variant="tertiary"
                  size="sm"
                  onClick={() => {
                    adminPortalService.updateDispute(session, dispute.id, { status: 'closed' });
                    setTick((t) => t + 1);
                  }}
                >
                  Close
                </Button>
              )}
            </div>
          )}
        </div>
      </AdminSectionCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminSectionCard title="Communication history">
          {dispute.communications.length === 0 ? (
            <AdminEmptyState
              title="No messages yet"
              description="Dispute coordination notes appear here."
            />
          ) : (
            <div className="space-y-3">
              {dispute.communications.map((c) => (
                <div
                  key={c.id}
                  className="rounded-[8px] bg-[#F8FAFC] p-3 text-[13.5px] dark:bg-slate-800/70"
                >
                  <p className="font-medium text-[#0F172A] dark:text-slate-100">{c.actor}</p>
                  <p className="mt-0.5 text-[#334155] dark:text-slate-300">{c.message}</p>
                  <p className="mt-1 text-[11.5px] text-[#64748B]">{formatDateTime(c.at)}</p>
                </div>
              ))}
            </div>
          )}
          {canEdit && (
            <div className="mt-4 space-y-2 border-t border-[#F1F5F9] pt-3 dark:border-slate-800">
              <textarea
                rows={2}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Log outreach or reply message…"
                className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-800"
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={messageInput.trim().length < 3}
                onClick={() => {
                  adminPortalService.updateDispute(session, dispute.id, {
                    message: messageInput,
                  });
                  setMessageInput('');
                  setTick((t) => t + 1);
                }}
              >
                Add message
              </Button>
            </div>
          )}
        </AdminSectionCard>

        <AdminSectionCard title="Supporting evidence & internal notes">
          <div className="mb-4 space-y-2">
            <p className="text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
              Evidence attached
            </p>
            <ul className="list-disc pl-5 text-[13px] text-[#475569] dark:text-slate-300">
              {dispute.evidence.map((ev) => (
                <li key={ev}>{ev}</li>
              ))}
            </ul>
          </div>
          {canEdit && (
            <div className="mb-4 space-y-2 border-t border-[#F1F5F9] pt-3 dark:border-slate-800">
              <textarea
                rows={2}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add internal compliance note…"
                className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-800"
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={noteInput.trim().length < 3}
                onClick={() => {
                  adminPortalService.updateDispute(session, dispute.id, { note: noteInput });
                  setNoteInput('');
                  setTick((t) => t + 1);
                }}
              >
                Save note
              </Button>
            </div>
          )}
          <div className="space-y-2.5">
            {dispute.internalNotes.map((n) => (
              <div
                key={n.id}
                className="rounded-[8px] bg-[#F8FAFC] p-3 text-[13px] dark:bg-slate-800/70"
              >
                <p>{n.text}</p>
                <p className="mt-1 text-[11.5px] text-[#64748B]">
                  {n.author} · {formatDateTime(n.at)}
                </p>
              </div>
            ))}
          </div>
        </AdminSectionCard>
      </div>
    </div>
  );
}
