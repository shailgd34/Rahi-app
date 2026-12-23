import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Activity,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleMinus,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  IndianRupee,
  KeyRound,
  Layers,
  MapPin,
  Maximize2,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Star,
  Store,
  UserPlus,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ServiceCategory } from '@/types/domain';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore } from './useAdminAuthStore';
import { adminPortalService } from './adminPortalService';
import {
  AdminAnimatedNumber,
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

function ListingThumbnail({ src, title }: { src?: string; title: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={title}
        onError={() => setFailed(true)}
        className="h-10 w-10 shrink-0 rounded-[8px] bg-slate-100 object-cover dark:bg-slate-800"
      />
    );
  }
  return (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#F6F7FA] text-[#64748B] dark:bg-slate-800">
      <Layers size={16} strokeWidth={1.5} />
    </span>
  );
}

export function AdminListingsPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canApprove = hasAdminPermission(role, 'listings', 'approve');
  const canSuspend = hasAdminPermission(role, 'listings', 'suspend');
  const canEdit = hasAdminPermission(role, 'listings', 'edit');
  const canExport = hasAdminPermission(role, 'listings', 'export');

  const [tick, setTick] = useState(0);
  const [categoryTab, setCategoryTab] = useState<'all' | ServiceCategory>('all');
  const [filters, setFilters, resetFilters] = usePersistedFilters('listings', {
    status: 'all',
    price: 'all',
    location: 'all',
    date: 'all',
    providerKyc: 'all',
  });

  const [modModal, setModModal] = useState<{
    listingId: string;
    title: string;
    decision:
      | 'active'
      | 'rejected'
      | 'changes_requested'
      | 'paused'
      | 'unpublished'
      | 'archived';
  } | null>(null);
  const [noteModal, setNoteModal] = useState<{ listingId: string; title: string } | null>(null);

  const allListings = useMemo(() => {
    void tick;
    return adminPortalService.listListings(session);
  }, [session, tick]);

  const locationOptions = useMemo(() => {
    const cities = new Set(allListings.map((l) => l.publicLocation.city || 'Indore'));
    return ['all', ...Array.from(cities)];
  }, [allListings]);

  const filteredListings = useMemo(() => {
    const now = Date.now();
    return allListings.filter((l) => {
      if (categoryTab !== 'all' && l.category !== categoryTab) return false;
      if (filters.status !== 'all' && l.effectiveStatus !== filters.status) return false;
      if (filters.location !== 'all' && (l.publicLocation.city || 'Indore') !== filters.location) {
        return false;
      }
      if (filters.providerKyc === 'approved' && l.providerVerificationStatus !== 'approved') {
        return false;
      }
      if (filters.providerKyc === 'pending' && l.providerVerificationStatus === 'approved') {
        return false;
      }
      if (filters.price === 'under_150' && l.priceMinor >= 15000) return false;
      if (filters.price === '150_1000' && (l.priceMinor < 15000 || l.priceMinor > 100000)) {
        return false;
      }
      if (filters.price === 'above_1000' && l.priceMinor <= 100000) return false;
      if (filters.date !== 'all') {
        const ageDays = (now - new Date(l.createdAt).getTime()) / 86400000;
        if (filters.date === '7d' && ageDays > 7) return false;
        if (filters.date === '30d' && ageDays > 30) return false;
      }
      return true;
    });
  }, [allListings, categoryTab, filters]);

  const restrictedStatuses = new Set(['paused', 'rejected', 'unpublished', 'archived']);

  const summaryItems = [
    {
      id: 'total',
      label: 'Total listings',
      value: allListings.length,
      icon: Layers,
      iconColorClass: 'text-[#1E3A8A] dark:text-blue-400',
      active: filters.status === 'all',
      onClick: () => setFilters({ ...filters, status: 'all' }),
    },
    {
      id: 'published',
      label: 'Published listings',
      value: allListings.filter((l) => l.effectiveStatus === 'active').length,
      icon: CheckCircle2,
      iconColorClass: 'text-[#15803D] dark:text-emerald-400',
      active: filters.status === 'active',
      onClick: () => setFilters({ ...filters, status: 'active' }),
    },
    {
      id: 'pending',
      label: 'Pending review',
      value: allListings.filter(
        (l) => l.effectiveStatus === 'pending_review' || l.effectiveStatus === 'changes_requested',
      ).length,
      icon: Clock,
      iconColorClass: 'text-[#D97706] dark:text-amber-300',
      active: filters.status === 'pending_review',
      onClick: () => setFilters({ ...filters, status: 'pending_review' }),
    },
    {
      id: 'restricted',
      label: 'Restricted listings',
      value: allListings.filter((l) => restrictedStatuses.has(l.effectiveStatus)).length,
      icon: CircleMinus,
      iconColorClass: 'text-[#DC2626] dark:text-rose-400',
      active: filters.status === 'paused',
      onClick: () =>
        setFilters({ ...filters, status: filters.status === 'paused' ? 'all' : 'paused' }),
    },
  ];

  type Row = (typeof filteredListings)[number];

  const columns: AdminColumn<Row>[] = [
    {
      id: 'service',
      header: 'Service',
      sortValue: (l) => l.title,
      csvValue: (l) => `${l.title} (${l.id})`,
      cell: (l) => (
        <Link
          to={`/admin/listings/${l.id}`}
          onClick={(e) => e.stopPropagation()}
          className="group flex items-center gap-3 py-1"
        >
          <ListingThumbnail src={l.images[0]} title={l.title} />
          <div className="min-w-0">
            <p
              title={l.title}
              className="truncate max-w-[180px] text-[14px] font-medium text-[#0F172A] transition-colors group-hover:text-[#1E3A8A] dark:text-slate-100 dark:group-hover:text-blue-300"
            >
              {l.title}
            </p>
            <p className="truncate font-mono text-[12px] text-[#64748B]">{l.id}</p>
          </div>
        </Link>
      ),
    },
    {
      id: 'provider',
      header: 'Provider',
      sortValue: (l) => l.providerName,
      cell: (l) => (
        <Link
          to={`/admin/providers/${l.providerId}`}
          onClick={(e) => e.stopPropagation()}
          className="block max-w-[140px] truncate text-[14px] text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-200 dark:hover:text-blue-300"
        >
          {l.providerName}
        </Link>
      ),
    },
    {
      id: 'category',
      header: 'Services',
      sortValue: (l) => l.category,
      cell: (l) => <AdminCategoryIndicator category={l.category} />,
    },
    {
      id: 'location',
      header: 'Location',
      sortValue: (l) => l.locationLabel,
      cell: (l) => (
        <span className="text-[14px] text-[#475569] dark:text-slate-300">{l.locationLabel}</span>
      ),
    },
    {
      id: 'price',
      header: 'Price',
      align: 'right',
      sortValue: (l) => l.priceMinor,
      csvValue: (l) => Math.round(l.priceMinor / 100),
      cell: (l) => <span className="tabular-nums text-[14px]">{formatInr(l.priceMinor)}</span>,
    },
    {
      id: 'unlocks',
      header: 'Unlocks',
      align: 'right',
      sortValue: (l) => l.paidDetailUnlocksCount,
      cell: (l) => <span className="tabular-nums text-[14px]">{l.paidDetailUnlocksCount}</span>,
    },
    {
      id: 'connections',
      header: 'Connections',
      align: 'right',
      sortValue: (l) => l.customerConnectionsCount,
      cell: (l) => <span className="tabular-nums text-[14px]">{l.customerConnectionsCount}</span>,
    },
    {
      id: 'createdAt',
      header: 'Published',
      sortValue: (l) => new Date(l.createdAt).getTime(),
      csvValue: (l) => formatDateShort(l.createdAt),
      cell: (l) => (
        <span className="whitespace-nowrap text-[14px] text-[#64748B]">
          {formatDateShort(l.createdAt)}
        </span>
      ),
    },
    {
      id: 'expiresAt',
      header: 'Expires',
      sortValue: (l) => new Date(l.expiresAt).getTime(),
      csvValue: (l) => formatDateShort(l.expiresAt),
      cell: (l) => (
        <span className="whitespace-nowrap text-[14px] text-[#64748B]">
          {formatDateShort(l.expiresAt)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Moderation',
      sortValue: (l) => l.effectiveStatus,
      cell: (l) => (
        <AdminStatusPill
          variant="listing"
          status={l.effectiveStatus === 'active' ? 'published' : l.effectiveStatus}
        />
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (l) => {
        const items: ThreeDotMenuItem[] = [
          {
            id: 'details',
            label: 'View details',
            icon: Eye,
            onSelect: () => navigate(`/admin/listings/${l.id}`),
          },
          {
            id: 'preview',
            label: 'Preview customer-facing listing',
            icon: Smartphone,
            onSelect: () => navigate(`/admin/listings/${l.id}?preview=1`),
          },
          {
            id: 'provider',
            label: 'View provider profile',
            icon: Store,
            onSelect: () => navigate(`/admin/providers/${l.providerId}`),
          },
          ...(canEdit
            ? [
                {
                  id: 'note',
                  label: 'Add internal note',
                  icon: FileText,
                  onSelect: () => setNoteModal({ listingId: l.id, title: l.title }),
                },
              ]
            : []),
          ...(canApprove && l.effectiveStatus !== 'active'
            ? [
                {
                  id: 'approve',
                  label:
                    l.effectiveStatus === 'paused' || l.effectiveStatus === 'unpublished'
                      ? 'Resume listing'
                      : 'Approve listing',
                  icon: Play,
                  dividerBefore: true,
                  onSelect: () =>
                    setModModal({ listingId: l.id, title: l.title, decision: 'active' }),
                },
              ]
            : []),
          ...(canApprove
            ? [
                {
                  id: 'changes',
                  label: 'Request changes',
                  icon: Clock,
                  onSelect: () =>
                    setModModal({
                      listingId: l.id,
                      title: l.title,
                      decision: 'changes_requested',
                    }),
                },
                {
                  id: 'reject',
                  label: 'Reject listing',
                  icon: CircleMinus,
                  destructive: true,
                  onSelect: () =>
                    setModModal({ listingId: l.id, title: l.title, decision: 'rejected' }),
                },
              ]
            : []),
          ...(canSuspend && l.effectiveStatus === 'active'
            ? [
                {
                  id: 'pause',
                  label: 'Pause listing',
                  icon: Pause,
                  dividerBefore: true,
                  onSelect: () =>
                    setModModal({ listingId: l.id, title: l.title, decision: 'paused' }),
                },
                {
                  id: 'unpublish',
                  label: 'Unpublish listing',
                  icon: CircleMinus,
                  onSelect: () =>
                    setModModal({ listingId: l.id, title: l.title, decision: 'unpublished' }),
                },
                {
                  id: 'archive',
                  label: 'Archive listing',
                  icon: Archive,
                  destructive: true,
                  onSelect: () =>
                    setModModal({ listingId: l.id, title: l.title, decision: 'archived' }),
                },
              ]
            : []),
        ];
        return <AdminThreeDotMenu items={items} label={`Actions for ${l.title}`} />;
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
          Service listings
        </h1>
        <p className="mt-0.5 text-[14px] font-normal text-[#64748B] dark:text-slate-400">
          Manage and monitor marketplace services.
        </p>
      </div>

      <AdminSummaryStrip items={summaryItems} />

      <AdminAnimatedTabs
        activeTab={categoryTab}
        onChange={(next) => setCategoryTab(next as 'all' | ServiceCategory)}
        tabs={[
          { id: 'all', label: 'All services', count: allListings.length },
          {
            id: 'food',
            label: 'Food',
            count: allListings.filter((l) => l.category === 'food').length,
          },
          {
            id: 'ride',
            label: 'Ride',
            count: allListings.filter((l) => l.category === 'ride').length,
          },
          {
            id: 'stay',
            label: 'Stay',
            count: allListings.filter((l) => l.category === 'stay').length,
          },
        ]}
      />

      <AdminDataTable
        rows={filteredListings}
        columns={columns}
        searchPlaceholder="Search listings..."
        searchFilter={(l, q) =>
          l.title.toLowerCase().includes(q) ||
          l.providerName.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q) ||
          l.locationLabel.toLowerCase().includes(q)
        }
        filterFields={[
          {
            id: 'status',
            label: 'Listing status',
            value: filters.status,
            options: [
              { value: 'all', label: 'All statuses' },
              { value: 'active', label: 'Published' },
              { value: 'pending_review', label: 'Pending review' },
              { value: 'paused', label: 'Paused' },
              { value: 'rejected', label: 'Rejected' },
              { value: 'expired', label: 'Expired' },
              { value: 'unpublished', label: 'Unpublished' },
              { value: 'archived', label: 'Archived' },
            ],
          },
          {
            id: 'price',
            label: 'Price range',
            value: filters.price,
            options: [
              { value: 'all', label: 'All prices' },
              { value: 'under_150', label: 'Under ₹150' },
              { value: '150_1000', label: '₹150 – ₹1,000' },
              { value: 'above_1000', label: 'Above ₹1,000' },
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
            label: 'Published',
            value: filters.date,
            options: [
              { value: 'all', label: 'Any time' },
              { value: '7d', label: 'Last 7 days' },
              { value: '30d', label: 'Last 30 days' },
            ],
          },
          {
            id: 'providerKyc',
            label: 'Provider KYC',
            value: filters.providerKyc,
            options: [
              { value: 'all', label: 'All providers' },
              { value: 'approved', label: 'Verified provider' },
              { value: 'pending', label: 'Pending KYC' },
            ],
          },
        ]}
        onApplyFilters={(next) =>
          setFilters({
            status: next.status ?? 'all',
            price: next.price ?? 'all',
            location: next.location ?? 'all',
            date: next.date ?? 'all',
            providerKyc: next.providerKyc ?? 'all',
          })
        }
        onRemoveFilter={(id) => setFilters({ ...filters, [id]: 'all' })}
        onResetFilters={resetFilters}
        defaultHiddenColumns={['location', 'connections', 'createdAt', 'expiresAt']}
        defaultSortColId="unlocks"
        defaultSortDir="desc"
        exportFilename="rahi-service-listings.csv"
        canExport={canExport}
        emptyTitle="No service listings match your criteria"
        emptyDescription="Clear category tabs or status/price filters to view all marketplace services."
        onRowClick={(l) => navigate(`/admin/listings/${l.id}`)}
      />

      {modModal && (
        <AdminModerationDialog
          open={Boolean(modModal)}
          onOpenChange={(o) => !o && setModModal(null)}
          title={`${modModal.decision.replace(/_/g, ' ')} — ${modModal.title}`}
          description="Moderation decisions notify the provider and preserve existing unlock transactions and connections."
          impactNotice="Existing unlock history, payment receipts, and customer connections remain untouched. Live push/SMS notification requires external messaging integration."
          confirmLabel="Confirm decision"
          destructive={modModal.decision === 'rejected' || modModal.decision === 'archived'}
          requireReason={modModal.decision !== 'active'}
          onConfirm={async ({ reason }) => {
            adminPortalService.moderateProviderListing(
              session,
              modModal.listingId,
              modModal.decision,
              reason || 'Approved for marketplace publication',
            );
            setTick((t) => t + 1);
          }}
        />
      )}

      {noteModal && (
        <AdminModerationDialog
          open={Boolean(noteModal)}
          onOpenChange={(o) => !o && setNoteModal(null)}
          title={`Internal note for ${noteModal.title}`}
          description="Notes are visible only to Rahi moderation staff."
          confirmLabel="Save Note"
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.addListingInternalNote(session, noteModal.listingId, reason);
            setTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}

type ListingTabId =
  | 'overview'
  | 'unlocks'
  | 'connections'
  | 'reviews'
  | 'moderation'
  | 'activity';

export function AdminListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);

  const initialPreview = useMemo(() => {
    const s = new URLSearchParams(window.location.search);
    return s.get('preview') === '1';
  }, []);

  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState<ListingTabId>('overview');
  const [loadingSkeleton, setLoadingSkeleton] = useState(true);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(100);
  const [previewOpen, setPreviewOpen] = useState(initialPreview);
  const [noteInput, setNoteInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [modDecision, setModDecision] = useState<
    'active' | 'rejected' | 'changes_requested' | 'paused' | 'unpublished' | 'archived' | null
  >(null);
  const [reviewMod, setReviewMod] = useState<{
    id: string;
    action: 'remove' | 'dismiss';
  } | null>(null);

  useEffect(() => {
    setLoadingSkeleton(true);
    setGalleryIndex(0);
    const t = setTimeout(() => setLoadingSkeleton(false), 140);
    return () => clearTimeout(t);
  }, [id]);

  const detailState = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing listing identifier.' };
    try {
      return { data: adminPortalService.getListingDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unable to load listing details.' };
    }
  }, [session, id, tick]);

  if (loadingSkeleton) {
    return (
      <div className="space-y-5">
        <AdminSkeletonBlock className="h-8 w-64" />
        <AdminSkeletonBlock className="h-64 w-full rounded-[12px]" />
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
          backTo="/admin-portal/listings"
          backLabel="Service listings"
          items={[
            { label: 'Service listings', to: '/admin-portal/listings' },
            { label: 'Not Found' },
          ]}
        />
        <AdminErrorState message={detailState.error ?? 'Service listing not found.'} />
      </div>
    );
  }

  const detail = detailState.data;
  const { listing, provider } = detail;
  const images = listing.images.length > 0 ? listing.images : ['/assets/2148821544.jpg'];
  const mainImage = images[Math.min(galleryIndex, images.length - 1)];

  const notify = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 2600);
  };

  const managementMenu: ThreeDotMenuItem[] = [
    {
      id: 'preview',
      label: 'Preview customer-facing listing',
      icon: Smartphone,
      onSelect: () => setPreviewOpen(true),
    },
    {
      id: 'provider',
      label: 'View provider profile',
      icon: Store,
      onSelect: () => navigate(`/admin/providers/${provider.id}`),
    },
    ...(detail.canApprove && listing.effectiveStatus !== 'active'
      ? [
          {
            id: 'approve',
            label:
              listing.effectiveStatus === 'paused' || listing.effectiveStatus === 'unpublished'
                ? 'Resume listing'
                : 'Approve listing',
            icon: Play,
            dividerBefore: true,
            onSelect: () => setModDecision('active'),
          },
        ]
      : []),
    ...(detail.canApprove
      ? [
          {
            id: 'changes',
            label: 'Request changes',
            icon: Clock,
            onSelect: () => setModDecision('changes_requested'),
          },
          {
            id: 'reject',
            label: 'Reject listing',
            icon: CircleMinus,
            destructive: true,
            onSelect: () => setModDecision('rejected'),
          },
        ]
      : []),
    ...(detail.canSuspend && listing.effectiveStatus === 'active'
      ? [
          {
            id: 'pause',
            label: 'Pause listing',
            icon: Pause,
            dividerBefore: true,
            onSelect: () => setModDecision('paused'),
          },
          {
            id: 'unpublish',
            label: 'Unpublish listing',
            icon: CircleMinus,
            onSelect: () => setModDecision('unpublished'),
          },
          {
            id: 'archive',
            label: 'Archive listing',
            icon: Archive,
            destructive: true,
            onSelect: () => setModDecision('archived'),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <AdminBreadcrumb
        backTo="/admin-portal/listings"
        backLabel="Service listings"
        items={[
          { label: 'Service listings', to: '/admin-portal/listings' },
          { label: listing.title },
        ]}
      />

      {feedbackMsg && (
        <div className="rounded-[10px] bg-[#F0FDF4] px-4 py-2.5 text-[13px] text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-300">
          {feedbackMsg}
        </div>
      )}

      {/* Main Gallery & Service Overview Card */}
      <AdminSectionCard>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Image Gallery */}
          <div className="space-y-3 lg:col-span-5">
            <div className="group relative overflow-hidden rounded-[12px] bg-slate-100 dark:bg-slate-800">
              <img
                src={mainImage}
                alt={listing.title}
                onClick={() => {
                  setLightboxZoom(100);
                  setLightboxOpen(true);
                }}
                className="h-64 w-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <button
                type="button"
                aria-label="Open fullscreen gallery"
                onClick={() => {
                  setLightboxZoom(100);
                  setLightboxOpen(true);
                }}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-[8px] bg-slate-950/75 px-2.5 py-1.5 text-[12px] text-white backdrop-blur-xs cursor-pointer"
              >
                <Maximize2 size={13} />
                <span>Inspect ({images.length})</span>
              </button>
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setGalleryIndex(i)}
                    className={`h-14 w-16 shrink-0 overflow-hidden rounded-[8px] cursor-pointer transition-all ${
                      galleryIndex === i
                        ? 'ring-2 ring-[#1E3A8A] dark:ring-blue-400'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`${listing.title} ${i + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Service Info & Actions */}
          <div className="flex flex-col justify-between space-y-5 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
                      {listing.title}
                    </h1>
                    <AdminStatusPill
                      variant="listing"
                      status={listing.effectiveStatus === 'active' ? 'published' : listing.effectiveStatus}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-[13.5px] text-[#475569] dark:text-slate-300">
                    <AdminCategoryIndicator category={listing.category} />
                    <span className="font-mono text-[12.5px] text-[#64748B]">{listing.id}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={14} strokeWidth={1.6} className="text-[#64748B]" />
                      {listing.locationLabel}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[24px] font-medium tabular-nums text-[#0F172A] dark:text-slate-100">
                    {formatInr(listing.priceMinor)}
                    {listing.category === 'ride' && (
                      <span className="text-[13px] font-normal text-[#64748B]"> / seat</span>
                    )}
                    {listing.category === 'stay' && (
                      <span className="text-[13px] font-normal text-[#64748B]">
                        {' '}
                        / {listing.billingPeriod}
                      </span>
                    )}
                  </p>
                  <p className="text-[12px] text-[#64748B]">
                    Get Details fee: {formatInr(detail.metrics.getDetailsFeeMinor)} (Raahi revenue)
                  </p>
                </div>
              </div>

              <p className="mt-4 text-[14px] leading-relaxed text-[#334155] dark:text-slate-300">
                {listing.description}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-[10px] bg-[#F8FAFC] p-3.5 text-[13px] sm:grid-cols-3 dark:bg-slate-800/60">
                <div>
                  <p className="text-[#64748B]">Availability</p>
                  <p className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-100">
                    {listing.category === 'food'
                      ? `${listing.availableServings} servings (${listing.availableFrom}–${listing.availableUntil})`
                      : listing.category === 'ride'
                        ? `${listing.availableSeats} of ${listing.totalSeats} seats left`
                        : `From ${formatDateShort(listing.availableFrom)}`}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Published date</p>
                  <p className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-100">
                    {formatDateShort(listing.createdAt)}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Expiry date</p>
                  <p className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-100">
                    {formatDateShort(listing.expiresAt)}
                  </p>
                </div>
              </div>

              {listing.moderationNote && (
                <div className="mt-3 flex items-center gap-2 rounded-[8px] bg-[#FEF2F2] px-3 py-2 text-[12.5px] text-[#B91C1C] dark:bg-rose-950/30 dark:text-rose-300">
                  <ShieldAlert size={14} />
                  <span>Moderation note: {listing.moderationNote}</span>
                </div>
              )}
            </div>

            {/* Provider Card & Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F1F5F9] pt-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <AdminAvatar src={provider.avatarUrl} name={provider.name} size="md" />
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/admin/providers/${provider.id}`}
                      className="text-[14px] font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100"
                    >
                      {provider.name}
                    </Link>
                    <AdminStatusPill status={provider.verificationStatus} />
                  </div>
                  <p className="text-[12.5px] text-[#64748B]">{provider.displayPhone}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="tertiary" size="sm" onClick={() => setPreviewOpen(true)}>
                  <Smartphone size={14} className="mr-1.5" />
                  Customer preview
                </Button>
                <AdminContactMenu
                  recipientName={provider.name}
                  rawPhone={provider.rawPhone}
                  rawEmail={provider.rawEmail}
                  whatsappSupported={provider.whatsappSupported}
                  canRevealContact={detail.canRevealContact}
                  canSupportMessage={detail.canSupportMessage}
                  onAction={(ch, msg) => {
                    adminPortalService.logProviderContactAction(session, provider.id, ch, msg);
                    setTick((t) => t + 1);
                    notify(`Contacted ${provider.name} via ${ch.replace('_', ' ')}.`);
                  }}
                />
                <AdminThreeDotMenu items={managementMenu} label="Listing management actions" />
              </div>
            </div>
          </div>
        </div>
      </AdminSectionCard>

      {/* 4 Animated Performance Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Service views',
            val: detail.metrics.serviceViews,
            prefix: '',
            icon: Eye,
            color: 'text-[#1E3A8A] dark:text-blue-400',
            sub: 'Public discovery impressions',
          },
          {
            label: 'Paid detail unlocks',
            val: detail.metrics.paidDetailUnlocks,
            prefix: '',
            icon: KeyRound,
            color: 'text-[#7C3AED] dark:text-violet-400',
            sub: `${formatInr(detail.metrics.getDetailsFeeMinor)} per contact unlock`,
          },
          {
            label: 'Customer connections',
            val: detail.metrics.customerConnections,
            prefix: '',
            icon: UserPlus,
            color: 'text-[#DB2777] dark:text-pink-400',
            sub: 'Tracked separately from unlocks',
          },
          {
            label: 'Platform earnings',
            val: Math.round(detail.metrics.platformEarningsMinor / 100),
            prefix: '₹',
            icon: IndianRupee,
            color: 'text-[#15803D] dark:text-emerald-400',
            sub: 'Get Details & plan fees (net of refunds)',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-[12px] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] text-[#64748B] dark:text-slate-400">{kpi.label}</span>
                <Icon size={20} strokeWidth={1.5} className={kpi.color} />
              </div>
              <p className="mt-2 text-[28px] font-medium leading-[36px] tabular-nums text-[#0F172A] dark:text-slate-100">
                <AdminAnimatedNumber value={kpi.val} prefix={kpi.prefix} />
              </p>
              <p className="mt-1 text-[12px] text-[#64748B]">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* 6 Tabs */}
      <AdminAnimatedTabs
        activeTab={tab}
        onChange={(next) => setTab(next as ListingTabId)}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'unlocks', label: 'Unlock history', count: detail.unlockHistory.length },
          { id: 'connections', label: 'Connections', count: detail.connections.length },
          { id: 'reviews', label: 'Reviews', count: detail.reviews.length },
          { id: 'moderation', label: 'Moderation', count: detail.internalNotes.length },
          { id: 'activity', label: 'Activity', count: detail.activityTimeline.length },
        ]}
      />

      {tab === 'overview' && (
        <AdminSectionCard
          title="Category-specific service specifications"
          subtitle="Fields rendered directly from the active Raahi service schema."
        >
          {listing.category === 'food' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-[14px]">
              <div>
                <p className="text-[12.5px] text-[#64748B]">Cuisine & meal type</p>
                <p className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-100">
                  {listing.cuisine} · {listing.mealType}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Dietary preferences</p>
                <p className="mt-0.5 capitalize text-[#0F172A] dark:text-slate-200">
                  {listing.dietary.join(', ')}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Allergens</p>
                <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                  {listing.allergens.length > 0 ? listing.allergens.join(', ') : 'None declared'}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Portion size & quantity</p>
                <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                  {listing.portionSize} · {listing.availableServings} available
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Preparation & serving window</p>
                <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                  Prep ~{listing.prepTimeMinutes} mins · {listing.availableFrom} –{' '}
                  {listing.availableUntil}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Fulfillment</p>
                <p className="mt-0.5 capitalize text-[#0F172A] dark:text-slate-200">
                  {listing.fulfillmentOptions.map((o) => o.replace('_', ' ')).join(', ')}
                </p>
              </div>
            </div>
          )}

          {listing.category === 'ride' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-[14px]">
              <div>
                <p className="text-[12.5px] text-[#64748B]">Origin & destination</p>
                <p className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-100">
                  {listing.origin.area}, {listing.origin.city} → {listing.destination.area},{' '}
                  {listing.destination.city}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Departure date & time</p>
                <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                  {formatDateTime(listing.departureAt)} ({listing.estimatedDurationMinutes} mins est.)
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Seat capacity & price</p>
                <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                  {listing.availableSeats} / {listing.totalSeats} seats ·{' '}
                  {formatInr(listing.priceMinor)} / seat
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Vehicle details</p>
                <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                  {listing.vehicle.makeModel} ({listing.vehicle.color}) · Plate ••••{' '}
                  {listing.vehicle.plateLastFour} · {listing.vehicle.acAvailable ? 'AC' : 'Non-AC'}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Driver verification</p>
                <p className="mt-0.5">
                  <AdminStatusPill status={provider.verificationStatus} />
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Luggage policy</p>
                <p className="mt-0.5 capitalize text-[#0F172A] dark:text-slate-200">
                  {listing.luggagePolicy.replace(/_/g, ' ')}
                </p>
              </div>
            </div>
          )}

          {listing.category === 'stay' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-[14px]">
              <div>
                <p className="text-[12.5px] text-[#64748B]">Property & furnishing</p>
                <p className="mt-0.5 font-medium capitalize text-[#0F172A] dark:text-slate-100">
                  {listing.propertyType.replace('_', ' ')} · {listing.furnishing.replace('_', ' ')}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Rooms & security deposit</p>
                <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                  {listing.bedrooms} bed · {listing.bathrooms} bath · Deposit{' '}
                  {formatInr(listing.depositMinor)}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Availability & minimum stay</p>
                <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                  From {formatDateShort(listing.availableFrom)} · {listing.minStayLabel}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Preferred tenants</p>
                <p className="mt-0.5 capitalize text-[#0F172A] dark:text-slate-200">
                  {listing.preferredTenants.replace(/_/g, ' ')}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[12.5px] text-[#64748B]">Amenities</p>
                <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                  {listing.amenities.join(' · ')}
                </p>
              </div>
              {listing.houseRules.length > 0 && (
                <div className="sm:col-span-3">
                  <p className="text-[12.5px] text-[#64748B]">House rules & check-in</p>
                  <p className="mt-0.5 text-[#0F172A] dark:text-slate-200">
                    {listing.houseRules.join(' · ')}
                    {listing.checkInNote ? ` · ${listing.checkInNote}` : ''}
                  </p>
                </div>
              )}
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'unlocks' && (
        <AdminSectionCard
          title="Paid detail unlock history"
          subtitle="Customers who successfully unlocked contact details for this listing."
        >
          {detail.unlockHistory.length === 0 ? (
            <AdminEmptyState
              title="No detail unlocks yet"
              description="Customer contact unlocks for this listing will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#F1F5F9] text-[12px] font-medium uppercase tracking-wide text-[#64748B] dark:border-slate-800">
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 px-4">Unlock date</th>
                    <th className="py-3 px-4 text-right">Fee</th>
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
                          className="flex items-center gap-2.5 font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100"
                        >
                          <AdminAvatar src={u.customerAvatar} name={u.customerName} size="sm" />
                          <span>{u.customerName}</span>
                        </Link>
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
          title="Recorded customer connections"
          subtitle="Direct customer coordination messages on this service listing."
        >
          {detail.connections.length === 0 ? (
            <AdminEmptyState
              title="No direct customer connections"
              description="Direct customer messages and coordination threads will appear here."
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
              {detail.connections.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-4 py-4">
                  <div className="flex items-center gap-3">
                    <AdminAvatar src={c.customerAvatar} name={c.customerName} size="md" />
                    <div>
                      <Link
                        to={`/admin/customers/${c.customerId}`}
                        className="text-[14px] font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100"
                      >
                        {c.customerName}
                      </Link>
                      <p className="text-[13px] text-[#64748B]">“{c.lastMessage}”</p>
                    </div>
                  </div>
                  <span className="text-[12.5px] text-[#64748B]">
                    {formatDateShort(c.connectedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'reviews' && (
        <AdminSectionCard title="Listing & category feedback">
          {detail.reviews.length === 0 ? (
            <AdminEmptyState
              title="No reviews recorded"
              description="Customer reviews associated with this service appear here."
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
              {detail.reviews.map((r) => (
                <div key={r.id} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                      {r.customerName} ·{' '}
                      <span className="text-[#D97706]">
                        <Star size={13} className="mb-0.5 inline" /> {r.rating.toFixed(1)}
                      </span>
                    </p>
                    <p className="mt-1 text-[13.5px] text-[#334155] dark:text-slate-300">
                      {r.comment}
                    </p>
                    <p className="mt-1 text-[12px] text-[#64748B]">
                      {formatDateShort(r.createdAt)}
                      {r.reportedReason ? ` · Flagged: ${r.reportedReason}` : ''}
                    </p>
                  </div>
                  {detail.canModerateReviews && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setReviewMod({ id: r.id, action: 'remove' })}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'moderation' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <AdminSectionCard
            title="Moderation controls & provider notices"
            subtitle={detail.notificationNotice}
          >
            <div className="flex flex-wrap gap-2">
              {detail.canApprove && (
                <>
                  <Button variant="primary" size="sm" onClick={() => setModDecision('active')}>
                    Approve / Publish
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setModDecision('changes_requested')}
                  >
                    Request changes
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => setModDecision('rejected')}>
                    Reject listing
                  </Button>
                </>
              )}
              {detail.canSuspend && (
                <>
                  <Button variant="secondary" size="sm" onClick={() => setModDecision('paused')}>
                    Pause
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setModDecision('unpublished')}
                  >
                    Unpublish
                  </Button>
                  <Button variant="tertiary" size="sm" onClick={() => setModDecision('archived')}>
                    Archive
                  </Button>
                </>
              )}
            </div>
          </AdminSectionCard>

          <AdminSectionCard title="Internal admin notes">
            {detail.canEdit && (
              <div className="mb-4 space-y-2">
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add internal moderation note…"
                  className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] p-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-800"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={noteInput.trim().length < 3}
                  onClick={() => {
                    adminPortalService.addListingInternalNote(session, listing.id, noteInput);
                    setNoteInput('');
                    setTick((t) => t + 1);
                  }}
                >
                  Save internal note
                </Button>
              </div>
            )}
            {detail.internalNotes.length === 0 ? (
              <p className="text-[13px] text-[#64748B]">No internal notes recorded.</p>
            ) : (
              <div className="space-y-2.5">
                {detail.internalNotes.map((n) => (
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
            )}
          </AdminSectionCard>
        </div>
      )}

      {tab === 'activity' && (
        <AdminSectionCard title="Listing activity timeline">
          <div className="space-y-4">
            {detail.activityTimeline.map((ev) => (
              <div key={ev.id} className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F6F7FA] text-[#475569] dark:bg-slate-800">
                    <Activity size={14} strokeWidth={1.6} />
                  </span>
                  <div>
                    <p className="text-[14px] font-medium capitalize text-[#0F172A] dark:text-slate-100">
                      {ev.title}
                    </p>
                    <p className="text-[13px] text-[#64748B]">
                      {ev.detail} · {ev.actor}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[12px] text-[#64748B]">
                  {formatDateTime(ev.at)}
                </span>
              </div>
            ))}
          </div>
        </AdminSectionCard>
      )}

      {/* Fullscreen Image Lightbox */}
      <DialogPrimitive.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[85] bg-slate-950/80 backdrop-blur-xs" />
          <DialogPrimitive.Content className="fixed inset-4 z-[86] flex flex-col overflow-hidden rounded-[12px] bg-slate-950 text-white focus:outline-none">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
              <DialogPrimitive.Title className="text-[15px] font-medium">
                {listing.title} — Image {galleryIndex + 1} of {images.length}
              </DialogPrimitive.Title>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setLightboxZoom((z) => Math.max(75, z - 25))}
                  className="rounded-md p-1.5 hover:bg-slate-800 cursor-pointer"
                >
                  <ZoomOut size={17} />
                </button>
                <span className="w-12 text-center text-[13px] tabular-nums">{lightboxZoom}%</span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setLightboxZoom((z) => Math.min(200, z + 25))}
                  className="rounded-md p-1.5 hover:bg-slate-800 cursor-pointer"
                >
                  <ZoomIn size={17} />
                </button>
                <DialogPrimitive.Close asChild>
                  <button
                    type="button"
                    aria-label="Close gallery"
                    className="rounded-md p-1.5 hover:bg-slate-800 cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </DialogPrimitive.Close>
              </div>
            </div>
            <div className="relative flex flex-1 items-center justify-center overflow-auto p-6">
              {images.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => setGalleryIndex((i) => (i - 1 + images.length) % images.length)}
                  className="absolute left-4 rounded-full bg-slate-900/80 p-2 hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft size={20} />
                </button>
              )}
              <img
                src={mainImage}
                alt={listing.title}
                style={{ transform: `scale(${lightboxZoom / 100})` }}
                className="max-h-[75vh] max-w-full rounded-[8px] object-contain transition-transform duration-200"
              />
              {images.length > 1 && (
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => setGalleryIndex((i) => (i + 1) % images.length)}
                  className="absolute right-4 rounded-full bg-slate-900/80 p-2 hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronRight size={20} />
                </button>
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Customer-Facing Listing Preview Modal */}
      <DialogPrimitive.Root open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[82] bg-slate-950/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[83] w-[92vw] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[20px] bg-white shadow-2xl focus:outline-none dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <DialogPrimitive.Title className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                Customer app preview
              </DialogPrimitive.Title>
              <DialogPrimitive.Close asChild>
                <button
                  type="button"
                  aria-label="Close preview"
                  className="rounded-full p-1 text-[#64748B] hover:bg-slate-100 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </DialogPrimitive.Close>
            </div>
            <div className="p-4">
              <img
                src={mainImage}
                alt={listing.title}
                className="h-44 w-full rounded-[14px] object-cover"
              />
              <div className="mt-3 flex items-center justify-between">
                <AdminCategoryIndicator category={listing.category} />
                <span className="text-[16px] font-semibold text-[#0F172A] dark:text-slate-100">
                  {formatInr(listing.priceMinor)}
                </span>
              </div>
              <h3 className="mt-1.5 text-[18px] font-semibold text-[#0F172A] dark:text-slate-100">
                {listing.title}
              </h3>
              <p className="mt-1 text-[13px] text-[#64748B]">
                Approx. area: {listing.publicLocation.area}, {listing.publicLocation.city}
              </p>
              <p className="mt-2 line-clamp-3 text-[13px] text-[#334155] dark:text-slate-300">
                {listing.description}
              </p>
              <div className="mt-4 flex items-center justify-between rounded-[12px] bg-[#F8FAFC] p-3 dark:bg-slate-800">
                <div className="flex items-center gap-2.5">
                  <AdminAvatar src={provider.avatarUrl} name={provider.name} size="sm" />
                  <div>
                    <p className="text-[13px] font-medium text-[#0F172A] dark:text-slate-100">
                      {provider.name}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11.5px] text-[#15803D]">
                      <ShieldCheck size={12} /> Verified partner
                    </p>
                  </div>
                </div>
                <span className="rounded-[10px] bg-[#1E3A8A] px-3 py-1.5 text-[12px] font-medium text-white">
                  Get Details · {formatInr(detail.metrics.getDetailsFeeMinor)}
                </span>
              </div>
              <div className="mt-3 text-center">
                <Link
                  to={`/listing/${listing.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#1E3A8A] hover:underline"
                >
                  Open live customer route <ExternalLink size={12} />
                </Link>
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {modDecision && (
        <AdminModerationDialog
          open={Boolean(modDecision)}
          onOpenChange={(o) => !o && setModDecision(null)}
          title={`${modDecision.replace(/_/g, ' ')} — ${listing.title}`}
          description="Updates marketplace visibility, records an audit log, and preserves unlock & connection history."
          confirmLabel="Confirm decision"
          destructive={modDecision === 'rejected' || modDecision === 'archived'}
          requireReason={modDecision !== 'active'}
          onConfirm={async ({ reason }) => {
            adminPortalService.moderateProviderListing(
              session,
              listing.id,
              modDecision,
              reason || 'Approved for marketplace publication',
            );
            setTick((t) => t + 1);
            notify('Listing moderation status updated.');
          }}
        />
      )}

      {reviewMod && (
        <AdminModerationDialog
          open={Boolean(reviewMod)}
          onOpenChange={(o) => !o && setReviewMod(null)}
          title="Remove flagged review?"
          description="This action removes the review from public visibility and logs an audit entry."
          confirmLabel="Remove review"
          destructive
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.moderateReview(session, reviewMod.id, reviewMod.action, reason);
            setTick((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}
