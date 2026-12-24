import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleMinus,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  History,
  Info,
  Lock,
  Maximize2,
  RefreshCw,
  RotateCw,
  ShieldAlert,
  UserCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore, usePersistedAdminTab } from './useAdminAuthStore';
import { adminPortalService } from './adminPortalService';
import {
  AdminDataTable,
  AdminErrorState,
  AdminSkeletonBlock,
  AdminStatusPill,
  usePersistedFilters,
  type AdminColumn,
} from './AdminPrimitives';
import {
  AdminAvatar,
  AdminBreadcrumb,
  AdminCategoryIndicator,
  AdminContactMenu,
  AdminModerationDialog,
  AdminSummaryStrip,
  AdminTabPanelContainer,
  AdminThreeDotMenu,
  formatDateShort,
  formatDateTime,
  useAdminRole,
  type ThreeDotMenuItem,
} from './AdminSharedComponents';

export function AdminVerificationsPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canExport = hasAdminPermission(role, 'verifications', 'export');

  const [tick, setTick] = useState(0);
  const [filters, setFilters, resetFilters] = usePersistedFilters('verifications', {
    status: 'all',
    accountType: 'all',
    category: 'all',
  });

  const allRequests = useMemo(() => {
    void tick;
    return adminPortalService.listVerifications(session);
  }, [session, tick]);

  const filteredRequests = useMemo(() => {
    return allRequests.filter((r) => {
      if (filters.status !== 'all' && r.status !== filters.status) return false;
      if (filters.accountType !== 'all' && r.accountType !== filters.accountType) return false;
      if (filters.category !== 'all' && r.category !== filters.category) return false;
      return true;
    });
  }, [allRequests, filters]);

  const summaryItems = [
    {
      id: 'pending',
      label: 'Pending review',
      value: allRequests.filter((r) => r.status === 'pending').length,
      icon: Clock,
      iconColorClass: 'text-[#D97706] dark:text-amber-300',
      active: filters.status === 'pending',
      onClick: () => setFilters({ ...filters, status: 'pending' }),
    },
    {
      id: 'verified',
      label: 'Verified',
      value: allRequests.filter((r) => r.status === 'approved').length,
      icon: CheckCircle2,
      iconColorClass: 'text-[#15803D] dark:text-emerald-400',
      active: filters.status === 'approved',
      onClick: () => setFilters({ ...filters, status: 'approved' }),
    },
    {
      id: 'resubmission',
      label: 'Resubmission required',
      value: allRequests.filter((r) => r.status === 'info_required').length,
      icon: RefreshCw,
      iconColorClass: 'text-[#475569] dark:text-slate-300',
      active: filters.status === 'info_required',
      onClick: () => setFilters({ ...filters, status: 'info_required' }),
    },
    {
      id: 'rejected',
      label: 'Rejected',
      value: allRequests.filter((r) => r.status === 'rejected').length,
      icon: CircleMinus,
      iconColorClass: 'text-[#DC2626] dark:text-rose-400',
      active: filters.status === 'rejected',
      onClick: () => setFilters({ ...filters, status: 'rejected' }),
    },
  ];

  type Row = (typeof filteredRequests)[number];

  const columns: AdminColumn<Row>[] = [
    {
      id: 'applicant',
      header: 'Applicant',
      sortValue: (r) => r.applicantName,
      csvValue: (r) => `${r.applicantName} (${r.displayPhone})`,
      cell: (r) => (
        <Link
          to={`/admin/verifications/${r.id}`}
          onClick={(e) => e.stopPropagation()}
          className="group flex items-center gap-3 py-1"
        >
          <AdminAvatar src={r.applicantAvatar} name={r.applicantName} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-[#0F172A] transition-colors group-hover:text-[#1E3A8A] dark:text-slate-100 dark:group-hover:text-blue-300">
              {r.applicantName}
            </p>
            <p className="truncate text-[12.5px] font-normal text-[#64748B] dark:text-slate-400">
              {r.displayPhone}
            </p>
          </div>
        </Link>
      ),
    },
    {
      id: 'accountType',
      header: 'Type',
      sortValue: (r) => r.accountType,
      cell: (r) => (
        <span className="capitalize text-[14px] text-[#334155] dark:text-slate-300">
          {r.accountType === 'provider' ? 'Provider' : 'Customer'}
        </span>
      ),
    },
    {
      id: 'category',
      header: 'Services',
      sortValue: (r) => r.category,
      cell: (r) =>
        r.accountType === 'provider' ? (
          <AdminCategoryIndicator category={r.category} />
        ) : (
          <span className="text-[13px] text-[#64748B]">Guest ID</span>
        ),
    },
    {
      id: 'docs',
      header: 'Docs',
      sortValue: (r) => r.verifiedCount,
      csvValue: (r) => `${r.verifiedCount}/${r.requiredCount}`,
      cell: (r) => (
        <span className="tabular-nums text-[14px] text-[#0F172A] dark:text-slate-200">
          {r.verifiedCount} / {r.requiredCount}
        </span>
      ),
    },
    {
      id: 'completion',
      header: 'Progress',
      sortValue: (r) => r.completionPct,
      csvValue: (r) => `${r.completionPct}%`,
      cell: (r) => (
        <div className="flex w-24 items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                r.completionPct === 100
                  ? 'bg-[#15803D] dark:bg-emerald-400'
                  : 'bg-[#1E3A8A] dark:bg-blue-400'
              }`}
              style={{ width: `${r.completionPct}%` }}
            />
          </div>
          <span className="w-8 text-right text-[12px] tabular-nums text-[#64748B]">
            {r.completionPct}%
          </span>
        </div>
      ),
    },
    {
      id: 'submittedAt',
      header: 'Submitted',
      sortValue: (r) => new Date(r.submittedAt).getTime(),
      csvValue: (r) => formatDateShort(r.submittedAt),
      cell: (r) => (
        <span className="whitespace-nowrap text-[14px] text-[#64748B]">
          {formatDateShort(r.submittedAt)}
        </span>
      ),
    },
    {
      id: 'reviewedAt',
      header: 'Reviewed',
      sortValue: (r) => (r.reviewedAt ? new Date(r.reviewedAt).getTime() : 0),
      csvValue: (r) => formatDateShort(r.reviewedAt),
      cell: (r) => (
        <span className="whitespace-nowrap text-[14px] text-[#64748B]">
          {formatDateShort(r.reviewedAt)}
        </span>
      ),
    },
    {
      id: 'reviewer',
      header: 'Reviewer',
      sortValue: (r) => r.assignedReviewer,
      cell: (r) => (
        <span className="text-[13.5px] text-[#475569] dark:text-slate-300">
          {r.assignedReviewer}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      cell: (r) => <AdminStatusPill status={r.status} variant="kyc" />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (r) => {
        const items: ThreeDotMenuItem[] = [
          {
            id: 'open',
            label: 'Open KYC workspace',
            icon: FileCheck2,
            onSelect: () => navigate(`/admin/verifications/${r.id}`),
          },
          {
            id: 'profile',
            label: r.accountType === 'provider' ? 'View provider profile' : 'View customer profile',
            icon: UserCheck,
            onSelect: () =>
              navigate(
                r.accountType === 'provider' && r.providerId
                  ? `/admin/providers/${r.providerId}`
                  : `/admin/customers/${r.userId}`,
              ),
          },
        ];
        return <AdminThreeDotMenu items={items} label={`Actions for ${r.applicantName}`} />;
      },
    },
  ];

  void setTick;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
          Identity & KYC Verifications
        </h1>
        <p className="mt-0.5 text-[14px] font-normal text-[#64748B] dark:text-slate-400">
          Review identity documents and manage verification requests.
        </p>
      </div>

      <AdminSummaryStrip items={summaryItems} />

      <AdminTabPanelContainer
        activeTab={filters.status}
        onChange={(next) => setFilters({ ...filters, status: next })}
        tabs={[
          { id: 'all', label: 'All requests' },
          { id: 'pending', label: 'Pending' },
          { id: 'approved', label: 'Verified' },
          { id: 'info_required', label: 'Resubmission' },
          { id: 'rejected', label: 'Rejected' },
        ]}
      >

      <AdminDataTable
        rows={filteredRequests}
        columns={columns}
        searchPlaceholder="Search verifications..."
        searchFilter={(r, q) =>
          r.applicantName.toLowerCase().includes(q) ||
          (r.businessName ?? '').toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q) ||
          r.maskedGovtIdNumber.toLowerCase().includes(q) ||
          r.assignedReviewer.toLowerCase().includes(q)
        }
        filterFields={[
          {
            id: 'accountType',
            label: 'Account type',
            value: filters.accountType,
            options: [
              { value: 'all', label: 'All account types' },
              { value: 'provider', label: 'Service Provider' },
              { value: 'customer', label: 'Customer' },
            ],
          },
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
        ]}
        onApplyFilters={(next) =>
          setFilters({
            ...filters,
            accountType: next.accountType ?? 'all',
            category: next.category ?? 'all',
          })
        }
        onRemoveFilter={(id) => setFilters({ ...filters, [id]: 'all' })}
        onResetFilters={resetFilters}
        defaultHiddenColumns={['reviewedAt', 'reviewer', 'completion']}
        defaultSortColId="submittedAt"
        defaultSortDir="desc"
        exportFilename="rahi-kyc-verifications-masked.csv"
        canExport={canExport}
        emptyTitle="No verification applications found"
        emptyDescription="Switch tabs or reset filters to review pending and historical verification records."
        onRowClick={(r) => navigate(`/admin/verifications/${r.id}`)}
      />
      </AdminTabPanelContainer>
    </div>
  );
}

export function AdminVerificationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAdminAuthStore((s) => s.session);
  const [tick, setTick] = useState(0);
  const [loadingSkeleton, setLoadingSkeleton] = useState(true);
  const [activeTab, setActiveTab] = usePersistedAdminTab<'documents' | 'applicant' | 'history'>(
    `kyc-detail-${id ?? 'unknown'}`,
    'documents',
  );
  const [noteInput, setNoteInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Inline split-screen document review workspace state
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [zoomPct, setZoomPct] = useState(100);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [docPage, setDocPage] = useState(1);
  const [fullscreenViewer, setFullscreenViewer] = useState(false);

  // Confirm dialogs for doc or application review
  const [docActionModal, setDocActionModal] = useState<{
    docId: string;
    docLabel: string;
    status: 'verified' | 'rejected' | 'resubmission_required';
  } | null>(null);
  const [finalApproveOpen, setFinalApproveOpen] = useState(false);
  const [appDecisionModal, setAppDecisionModal] = useState<
    'rejected' | 'info_required' | 'escalate' | 'reverification' | null
  >(null);

  useEffect(() => {
    setLoadingSkeleton(true);
    setSelectedDocId(null);
    setFullscreenViewer(false);
    const t = setTimeout(() => setLoadingSkeleton(false), 140);
    return () => clearTimeout(t);
  }, [id]);

  const detailState = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing verification identifier.' };
    try {
      return { data: adminPortalService.getVerificationDetail(session, id) };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : 'Unable to load verification record.',
      };
    }
  }, [session, id, tick]);

  const prioritizedDocs = useMemo(() => {
    const docs = detailState.data?.request.enrichedDocs ?? [];
    const priorityScore = (status: string) => {
      if (status === 'rejected') return 0;
      if (status === 'resubmission_required') return 1;
      if (status === 'submitted' || status === 'under_review') return 2;
      return 3;
    };
    return [...docs].sort((a, b) => priorityScore(a.effectiveStatus) - priorityScore(b.effectiveStatus));
  }, [detailState.data]);

  const activeDoc =
    prioritizedDocs.find((d) => d.id === selectedDocId) ?? prioritizedDocs[0] ?? null;

  useEffect(() => {
    if (!activeDoc || !detailState.data || activeTab !== 'documents') return;
    setZoomPct(100);
    setRotationDeg(0);
    setDocPage(1);
    try {
      adminPortalService.logVerificationDocumentView(
        session,
        detailState.data.request.id,
        activeDoc.id,
      );
    } catch {
      // Ignore logging error on read-only preview
    }
  }, [activeDoc?.id, activeTab]);

  if (loadingSkeleton) {
    return (
      <div className="space-y-4">
        <AdminSkeletonBlock className="h-7 w-56 rounded-[6px]" />
        <AdminSkeletonBlock className="h-32 w-full rounded-[8px]" />
        <AdminSkeletonBlock className="h-96 w-full rounded-[8px]" />
      </div>
    );
  }

  if (detailState.error || !detailState.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/verifications"
          backLabel="Verifications"
          items={[{ label: 'Not Found' }]}
        />
        <AdminErrorState message={detailState.error ?? 'Verification record not found.'} />
      </div>
    );
  }

  const detail = detailState.data;
  const req = detail.request;

  const profileRoute =
    req.accountType === 'provider' && req.providerId
      ? `/admin/providers/${req.providerId}`
      : `/admin/customers/${req.userId}`;

  const notify = (msg: string) => {
    setActionError(null);
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 2800);
  };

  const hasRejectedDoc = req.enrichedDocs.some((d) => d.effectiveStatus === 'rejected');
  const categoryDocsStatus: 'verified' | 'rejected' | 'pending' = detail.allMandatoryVerified
    ? 'verified'
    : hasRejectedDoc
      ? 'rejected'
      : 'pending';
  const identityStatus: 'verified' | 'rejected' | 'pending' = req.enrichedDocs.some(
    (d) => d.documentType === 'identity_card' && d.effectiveStatus === 'rejected',
  )
    ? 'rejected'
    : detail.checklist.identityVerified
      ? 'verified'
      : 'pending';
  const checklistItems: Array<{
    label: string;
    status: 'verified' | 'rejected' | 'pending';
  }> = [
    { label: 'Identity verification', status: identityStatus },
    {
      label: 'Contact verification',
      status: detail.checklist.contactVerified ? 'verified' : 'pending',
    },
    {
      label: 'Address verification',
      status: detail.checklist.addressVerified ? 'verified' : 'pending',
    },
    {
      label: 'Category-specific document verification',
      status: categoryDocsStatus,
    },
  ];

  // Combine chronological history & reviewer communication notes cleanly
  const chronologicalHistory = [
    ...detail.history.map((h) => ({
      id: h.id,
      kind: 'decision' as const,
      action: h.action.replace(/_/g, ' ').toLowerCase(),
      actor: h.actor,
      detail: h.note,
      audience: 'applicant_or_system' as const,
      at: h.at,
    })),
    ...detail.communications.map((c) => ({
      id: c.id,
      kind: 'communication' as const,
      action: `Applicant outreach (${c.channel.replace(/_/g, ' ')})`,
      actor: c.actor,
      detail: c.summary,
      audience: 'applicant_or_system' as const,
      at: c.at,
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  const documentPreviewCanvas = (doc: NonNullable<typeof activeDoc>, inFullscreen: boolean) => (
    <div className="flex flex-1 items-center justify-center overflow-auto bg-[#F8FAFC] p-5 dark:bg-slate-950">
      <div
        className="relative flex flex-col items-center justify-center rounded-[8px] bg-white p-4 shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition-transform duration-200 dark:bg-slate-900"
        style={{
          transform: `scale(${zoomPct / 100}) rotate(${rotationDeg}deg)`,
        }}
      >
        {doc.previewImageUrl ? (
          <img
            src={doc.previewImageUrl}
            alt={doc.label}
            className={`${inFullscreen ? 'max-h-[62vh]' : 'max-h-[290px]'} max-w-full rounded-[6px] object-contain`}
          />
        ) : (
          <div
            className={`flex ${inFullscreen ? 'h-80 w-[440px]' : 'h-56 w-full min-w-[260px] max-w-md'} flex-col items-center justify-center rounded-[6px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center dark:border-slate-700 dark:bg-slate-800/40`}
          >
            <FileText size={32} strokeWidth={1.5} className="text-[#64748B]" />
            <p className="mt-2.5 text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
              Document preview unavailable
            </p>
            <p className="mt-1 max-w-xs text-[12.5px] text-[#64748B] dark:text-slate-400">
              Uploaded regulatory document image is not stored in Demo mode (Masked ID{' '}
              <span className="font-mono">{doc.maskedDocNumber}</span>).
            </p>
          </div>
        )}
        <p className="mt-2.5 text-[12px] text-[#64748B]">
          {doc.fileName} · Page {docPage} · {doc.maskedDocNumber}
        </p>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <AdminBreadcrumb
        backTo="/admin-portal/verifications"
        backLabel="Verifications"
        items={[{ label: req.applicantName }]}
      />

      {feedbackMsg && (
        <div className="rounded-[8px] bg-[#F0FDF4] px-4 py-2.5 text-[13px] font-medium text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-300">
          {feedbackMsg}
        </div>
      )}

      {actionError && <AdminErrorState message={actionError} />}

      {/* Compact Applicant Header */}
      <div className="rounded-[8px] bg-white p-5 shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5">
            <AdminAvatar src={req.applicantAvatar} name={req.applicantName} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[20px] font-semibold text-[#0F172A] dark:text-slate-100">
                  {req.applicantName}
                </h1>
                <AdminStatusPill status={req.status} variant="kyc" />
                {req.accountType === 'provider' && (
                  <AdminCategoryIndicator category={req.category} />
                )}
                <span
                  title={detail.integrationNotice}
                  className="inline-flex items-center gap-1 rounded-[6px] bg-[#F8FAFC] px-2 py-0.5 text-[11.5px] font-medium text-[#475567] ring-1 ring-[#E2E8F0] dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                >
                  <Lock size={11.5} className="text-[#1E3A8A] dark:text-blue-400" />
                  <span>Demo mode</span>
                </span>
                {req.escalated && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#B45309]">
                    <ShieldAlert size={13.5} />
                    <span>Escalated</span>
                  </span>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#475467] dark:text-slate-300">
                <span>{req.accountType === 'provider' ? 'Service Provider' : 'Customer'}</span>
                <span>· {req.addressSummary}</span>
                <span className="text-[#64748B] dark:text-slate-400">
                  · Reviewer: {req.assignedReviewer}
                </span>
                <span className="text-[#64748B] tabular-nums dark:text-slate-400">
                  · Submitted {formatDateShort(req.submittedAt)}
                </span>
                {req.reviewedAt && (
                  <span className="text-[#64748B] tabular-nums dark:text-slate-400">
                    · Reviewed {formatDateTime(req.reviewedAt)}
                  </span>
                )}
              </div>

              {/* Thin Document Verification Progress */}
              <div className="mt-3 flex max-w-md items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-[#F1F5F9] dark:bg-slate-800">
                  <div
                    className={`h-full rounded-[3px] transition-all duration-300 ${
                      req.completionPct === 100
                        ? 'bg-[#15803D] dark:bg-emerald-400'
                        : 'bg-[#1E3A8A] dark:bg-blue-400'
                    }`}
                    style={{ width: `${req.completionPct}%` }}
                  />
                </div>
                <span className="text-[12.5px] font-medium tabular-nums text-[#0F172A] dark:text-slate-200">
                  {req.verifiedCount} / {req.requiredCount} verified ({req.completionPct}%)
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              to={profileRoute}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <span>View profile</span>
              <ExternalLink size={13.5} />
            </Link>

            <AdminContactMenu
              recipientName={req.applicantName}
              rawPhone={req.rawPhone}
              rawEmail={req.rawEmail}
              canRevealContact={req.canRevealContact}
              canSupportMessage={detail.canSupportMessage}
              extraActions={
                detail.canEdit
                  ? [
                      {
                        id: 'request_docs',
                        label: 'Request missing documents',
                        icon: FileText,
                        onTrigger: (msg) => {
                          adminPortalService.logVerificationContact(
                            session,
                            req.id,
                            'request_docs',
                            msg,
                          );
                          setTick((t) => t + 1);
                          notify('Missing document request logged.');
                        },
                      },
                      {
                        id: 'notify',
                        label: 'Notify verification result',
                        icon: Bell,
                        onTrigger: (msg) => {
                          adminPortalService.logVerificationContact(
                            session,
                            req.id,
                            'notify',
                            msg,
                          );
                          setTick((t) => t + 1);
                          notify('Applicant verification notification logged.');
                        },
                      },
                    ]
                  : undefined
              }
              onAction={(channel, msg) => {
                const mapped =
                  channel === 'support' ? 'support' : channel === 'email' ? 'email' : 'call';
                adminPortalService.logVerificationContact(
                  session,
                  req.id,
                  mapped,
                  msg || `Initiated ${channel} with applicant`,
                );
                setTick((t) => t + 1);
                notify(`Logged ${channel.replace('_', ' ')} outreach.`);
              }}
            />
          </div>
        </div>
      </div>

      {/* Unified Verification Workspace */}
      <AdminTabPanelContainer
        activeTab={activeTab}
        onChange={(next) => setActiveTab(next as 'documents' | 'applicant' | 'history')}
        tabs={[
          { id: 'documents', label: 'Documents', icon: FileCheck2 },
          { id: 'applicant', label: 'Applicant details', icon: UserCheck },
          { id: 'history', label: 'Review history', icon: History },
        ]}
      >
        {/* 1. Documents Split-Panel Workspace */}
        {activeTab === 'documents' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 rounded-[6px] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#475567] dark:bg-slate-800/60 dark:text-slate-300">
              <Info size={13.5} className="shrink-0 text-[#1E3A8A] dark:text-blue-400" />
              <span>{detail.integrationNotice}</span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left Panel: Mandatory Documents + Checklist */}
              <div className="space-y-5 lg:col-span-5">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                      Mandatory documents
                    </h2>
                    <span className="text-[12px] text-[#64748B]">
                      Attention first
                    </span>
                  </div>

                  <div className="divide-y divide-[#F1F5F9] overflow-hidden rounded-[8px] border border-[#E2E8F0] dark:divide-slate-800 dark:border-slate-800">
                    {prioritizedDocs.map((doc) => {
                      const isSelected = activeDoc?.id === doc.id;
                      const DocIcon =
                        doc.effectiveStatus === 'verified'
                          ? FileCheck2
                          : doc.effectiveStatus === 'rejected' ||
                              doc.effectiveStatus === 'resubmission_required'
                            ? ShieldAlert
                            : FileText;
                      const iconColor =
                        doc.effectiveStatus === 'verified'
                          ? 'text-[#15803D]'
                          : doc.effectiveStatus === 'rejected'
                            ? 'text-[#DC2626]'
                            : doc.effectiveStatus === 'resubmission_required'
                              ? 'text-[#B45309]'
                              : 'text-[#1E3A8A]';

                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setSelectedDocId(doc.id)}
                          className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#EFF6FF] dark:bg-blue-950/40'
                              : 'bg-white hover:bg-[#F8FAFC] dark:bg-slate-900 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <DocIcon size={16} strokeWidth={1.8} className={`shrink-0 ${iconColor}`} />
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-medium text-[#0F172A] dark:text-slate-100">
                                {doc.label}
                              </p>
                              <p className="truncate font-mono text-[12px] text-[#64748B]">
                                {doc.maskedDocNumber}
                              </p>
                            </div>
                          </div>
                          <AdminStatusPill status={doc.effectiveStatus} variant="kyc" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Compact Verification Checklist */}
                <div className="border-t border-[#F1F5F9] pt-4 dark:border-slate-800">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                      Verification checklist
                    </h3>
                    <span className="text-[12px] tabular-nums text-[#64748B]">
                      {req.verifiedCount}/{req.requiredCount} docs
                    </span>
                  </div>
                  <div className="divide-y divide-[#F1F5F9] rounded-[8px] border border-[#E2E8F0] dark:divide-slate-800 dark:border-slate-800">
                    {checklistItems.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-2 px-3.5 py-2 text-[13px]"
                      >
                        <span className="text-[#0F172A] dark:text-slate-200">{item.label}</span>
                        {item.status === 'verified' ? (
                          <CheckCircle2
                            size={15}
                            className="shrink-0 text-[#15803D] dark:text-emerald-400"
                          />
                        ) : item.status === 'rejected' ? (
                          <CircleMinus
                            size={15}
                            className="shrink-0 text-[#DC2626] dark:text-rose-400"
                          />
                        ) : (
                          <Clock
                            size={15}
                            className="shrink-0 text-[#B45309] dark:text-amber-300"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Panel: Selected Document Preview + Metadata + Doc Actions */}
              <div className="flex flex-col overflow-hidden rounded-[8px] border border-[#E2E8F0] bg-white lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
                {activeDoc ? (
                  <>
                    {/* Preview Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-2.5 dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                          {activeDoc.label}
                        </span>
                        <AdminStatusPill status={activeDoc.effectiveStatus} variant="kyc" />
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          aria-label="Zoom out"
                          onClick={() => setZoomPct((z) => Math.max(50, z - 25))}
                          className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <ZoomOut size={15} />
                        </button>
                        <span className="w-11 text-center text-[12px] tabular-nums text-[#0F172A] dark:text-slate-200">
                          {zoomPct}%
                        </span>
                        <button
                          type="button"
                          aria-label="Zoom in"
                          onClick={() => setZoomPct((z) => Math.min(200, z + 25))}
                          className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <ZoomIn size={15} />
                        </button>
                        <button
                          type="button"
                          aria-label="Rotate document"
                          onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                          className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <RotateCw size={15} />
                        </button>
                        <span className="mx-1 h-4 w-px bg-[#E2E8F0] dark:bg-slate-700" />
                        <button
                          type="button"
                          aria-label="Previous document page"
                          disabled={docPage <= 1}
                          onClick={() => setDocPage((p) => Math.max(1, p - 1))}
                          className="rounded-[6px] p-1 text-[#475569] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <span className="text-[12px] tabular-nums text-[#64748B]">
                          {docPage}/2
                        </span>
                        <button
                          type="button"
                          aria-label="Next document page"
                          disabled={docPage >= 2}
                          onClick={() => setDocPage((p) => Math.min(2, p + 1))}
                          className="rounded-[6px] p-1 text-[#475569] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight size={14} />
                        </button>
                        {detail.canDownloadDocument && activeDoc.previewImageUrl && (
                          <a
                            href={activeDoc.previewImageUrl}
                            download={activeDoc.fileName}
                            aria-label="Download document"
                            className="ml-1 rounded-[6px] p-1.5 text-[#1E3A8A] hover:bg-[#EFF6FF]"
                          >
                            <Download size={15} />
                          </a>
                        )}
                        <button
                          type="button"
                          aria-label="Fullscreen preview"
                          onClick={() => setFullscreenViewer(true)}
                          className="ml-0.5 rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Maximize2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Preview Canvas */}
                    {documentPreviewCanvas(activeDoc, false)}

                    {/* Document Metadata & Contextual Review Actions */}
                    <div className="space-y-3 border-t border-[#E2E8F0] p-4 dark:border-slate-800">
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px] sm:grid-cols-3">
                        <div>
                          <p className="text-[#64748B]">Submitted</p>
                          <p className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-200">
                            {formatDateShort(activeDoc.uploadedAt)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#64748B]">Reviewer</p>
                          <p className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-200">
                            {activeDoc.verifiedBy ?? 'Pending assignment'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#64748B]">Method</p>
                          <p className="mt-0.5 font-medium text-[#0F172A] dark:text-slate-200">
                            {activeDoc.verificationMethod}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-[6px] bg-[#F8FAFC] px-3 py-2 text-[12.5px] dark:bg-slate-800/60">
                        <span className="font-medium text-[#0F172A] dark:text-slate-100">
                          Extracted summary:{' '}
                        </span>
                        <span className="text-[#475569] dark:text-slate-300">
                          {activeDoc.extractedSummary}
                        </span>
                      </div>

                      {activeDoc.rejectionReason && (
                        <div className="rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[12.5px] text-[#92400E] dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                          <span className="font-medium">Previous review reason: </span>
                          {activeDoc.rejectionReason}
                        </div>
                      )}

                      {detail.canApprove && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {activeDoc.effectiveStatus !== 'verified' && (
                            <Button
                              variant="primary"
                              size="sm"
                              className="h-[36px] min-h-0 gap-1.5 rounded-[6px]"
                              onClick={() => {
                                adminPortalService.reviewVerificationDocument(session, {
                                  requestId: req.id,
                                  documentId: activeDoc.id,
                                  status: 'verified',
                                });
                                setTick((t) => t + 1);
                                notify(`${activeDoc.label} marked verified.`);
                              }}
                            >
                              <Check size={14} />
                              <span>Verify</span>
                            </Button>
                          )}
                          {activeDoc.effectiveStatus !== 'resubmission_required' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              className="h-[36px] min-h-0 rounded-[6px]"
                              onClick={() =>
                                setDocActionModal({
                                  docId: activeDoc.id,
                                  docLabel: activeDoc.label,
                                  status: 'resubmission_required',
                                })
                              }
                            >
                              Request resubmission
                            </Button>
                          )}
                          {activeDoc.effectiveStatus !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() =>
                                setDocActionModal({
                                  docId: activeDoc.id,
                                  docLabel: activeDoc.label,
                                  status: 'rejected',
                                })
                              }
                              className="inline-flex h-[36px] items-center rounded-[6px] border border-[#FECACA] bg-white px-3 text-[13px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex h-64 items-center justify-center p-6 text-[13px] text-[#64748B]">
                    No mandatory documents configured for this verification request.
                  </div>
                )}
              </div>
            </div>

            {/* Final KYC Decision Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EAECF0] pt-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[13px] font-medium text-[#475467] dark:text-slate-300">
                  Overall KYC status:
                </span>
                <AdminStatusPill status={req.status} variant="kyc" />
                {!detail.allMandatoryVerified && req.status !== 'approved' && (
                  <span className="text-[12.5px] text-[#B45309] dark:text-amber-300">
                    Verify all {req.requiredCount} mandatory documents to enable approval.
                  </span>
                )}
              </div>

              {detail.canApprove && (
                <div className="flex flex-wrap items-center gap-2">
                  {req.status === 'approved' ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-[36px] min-h-0 rounded-[6px]"
                      onClick={() => setAppDecisionModal('reverification')}
                    >
                      Request re-verification
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        className="h-[36px] min-h-0 rounded-[6px]"
                        disabled={!detail.allMandatoryVerified}
                        onClick={() => setFinalApproveOpen(true)}
                      >
                        Approve KYC
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-[36px] min-h-0 rounded-[6px]"
                        onClick={() => setAppDecisionModal('info_required')}
                      >
                        Request resubmission
                      </Button>
                      <button
                        type="button"
                        onClick={() => setAppDecisionModal('rejected')}
                        className="inline-flex h-[36px] items-center rounded-[6px] border border-[#FECACA] bg-white px-3 text-[13px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-400"
                      >
                        Reject application
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. Applicant Details Key-Value Grid */}
        {activeTab === 'applicant' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-[12.5px] text-[#64748B]">Full name</p>
                <p className="mt-1 text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                  {req.applicantName}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Mobile verification</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                  <span>{req.displayPhone}</span>
                  {req.displayPhone !== 'Not provided' && (
                    <CheckCircle2 size={14} className="text-[#15803D]" />
                  )}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Email address</p>
                <p className="mt-1 text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                  {req.displayEmail}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Masked government ID</p>
                <p className="mt-1 font-mono text-[13.5px] font-medium text-[#0F172A] dark:text-slate-100">
                  {(req.govtIdType ?? 'aadhaar').toUpperCase()} · {req.maskedGovtIdNumber}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Address</p>
                <p className="mt-1 text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                  {req.addressSummary}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-[#64748B]">Verification method</p>
                <p className="mt-1 text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                  {req.verificationMethod}
                </p>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <p className="text-[12.5px] text-[#64748B]">
                  Category-specific requirements ({req.accountType === 'provider' ? req.category : 'customer'})
                </p>
                <p className="mt-1 text-[14px] font-medium capitalize text-[#0F172A] dark:text-slate-100">
                  {req.requiredDocTypes.map((d) => d.replace(/_/g, ' ')).join(', ')}
                </p>
              </div>
            </div>

            {!req.canRevealContact && (
              <div className="flex items-center gap-2 rounded-[6px] bg-[#F8FAFC] px-3 py-2 text-[12.5px] text-[#64748B] dark:bg-slate-800/60">
                <Lock size={13.5} />
                <span>Full contact details and document exports are restricted by role permissions.</span>
              </div>
            )}
          </div>
        )}

        {/* 3. Chronological Review History & Internal Notes */}
        {activeTab === 'history' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:divide-x lg:divide-[#F1F5F9] dark:lg:divide-slate-800">
            <div className="lg:pr-4">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                  Review activity &amp; applicant feedback
                </h2>
                <span className="text-[12px] text-[#64748B]">Chronological log</span>
              </div>
              {chronologicalHistory.length === 0 ? (
                <p className="text-[13px] text-[#64748B]">No verification events recorded yet.</p>
              ) : (
                <ol className="relative ml-3.5 space-y-3.5 border-l border-[#E2E8F0] pl-5 dark:border-slate-800">
                  {chronologicalHistory.map((ev) => (
                    <li key={ev.id} className="relative flex items-start justify-between gap-4">
                      <span className="absolute -left-[33px] top-0 flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[#475569] ring-2 ring-white dark:bg-slate-800 dark:ring-slate-900">
                        <History size={12.5} strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-medium capitalize text-[#0F172A] dark:text-slate-100">
                          {ev.action}
                        </p>
                        <p className="text-[12.5px] text-[#64748B]">
                          {ev.detail} · {ev.actor}
                        </p>
                      </div>
                      <span className="shrink-0 text-[12px] tabular-nums text-[#64748B]">
                        {formatDateTime(ev.at)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="space-y-4 lg:pl-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                  Internal reviewer notes
                </h2>
                <span className="text-[12px] text-[#64748B]">Hidden from applicant</span>
              </div>

              {detail.canEdit && (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add private reviewer note for internal compliance…"
                    className="w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[13px] text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-[36px] min-h-0 rounded-[6px]"
                    disabled={!noteInput.trim()}
                    onClick={() => {
                      adminPortalService.addVerificationNote(session, req.id, noteInput);
                      setNoteInput('');
                      setTick((t) => t + 1);
                      notify('Internal reviewer note saved.');
                    }}
                  >
                    Save note
                  </Button>
                </div>
              )}

              {detail.internalNotes.length === 0 ? (
                <p className="rounded-[6px] border border-dashed border-[#E2E8F0] px-3 py-5 text-center text-[13px] text-[#64748B] dark:border-slate-800">
                  No internal reviewer notes recorded yet.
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
        )}
      </AdminTabPanelContainer>

      {/* Optional Fullscreen Document Viewer Modal */}
      <DialogPrimitive.Root open={fullscreenViewer} onOpenChange={setFullscreenViewer}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="admin-portal-root fixed left-1/2 top-1/2 z-[81] flex h-[92vh] w-[94vw] max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[8px] bg-white shadow-2xl focus:outline-none dark:bg-slate-900">
            {activeDoc && (
              <>
                <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <DialogPrimitive.Title className="text-[15px] font-semibold text-[#0F172A] dark:text-slate-100">
                      {activeDoc.label}
                    </DialogPrimitive.Title>
                    <AdminStatusPill status={activeDoc.effectiveStatus} variant="kyc" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Zoom out fullscreen"
                      onClick={() => setZoomPct((z) => Math.max(50, z - 25))}
                      className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer"
                    >
                      <ZoomOut size={15} />
                    </button>
                    <span className="w-11 text-center text-[12px] tabular-nums">{zoomPct}%</span>
                    <button
                      type="button"
                      aria-label="Zoom in fullscreen"
                      onClick={() => setZoomPct((z) => Math.min(200, z + 25))}
                      className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer"
                    >
                      <ZoomIn size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label="Rotate fullscreen document"
                      onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                      className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer"
                    >
                      <RotateCw size={15} />
                    </button>
                    <DialogPrimitive.Close asChild>
                      <button
                        type="button"
                        aria-label="Close document workspace"
                        className="ml-2 rounded-[6px] p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
                      >
                        <X size={17} />
                      </button>
                    </DialogPrimitive.Close>
                  </div>
                </div>
                {documentPreviewCanvas(activeDoc, true)}
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Confirm Individual Doc Reject / Resubmission */}
      {docActionModal && (
        <AdminModerationDialog
          open={Boolean(docActionModal)}
          onOpenChange={(o) => !o && setDocActionModal(null)}
          title={
            docActionModal.status === 'rejected'
              ? `Reject ${docActionModal.docLabel}?`
              : `Request resubmission for ${docActionModal.docLabel}?`
          }
          description="A clear reason is recorded and shared with the applicant."
          confirmLabel={
            docActionModal.status === 'rejected' ? 'Reject document' : 'Request resubmission'
          }
          destructive={docActionModal.status === 'rejected'}
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.reviewVerificationDocument(session, {
              requestId: req.id,
              documentId: docActionModal.docId,
              status: docActionModal.status,
              reason,
            });
            setTick((t) => t + 1);
          }}
        />
      )}

      {/* Final KYC Approval Confirmation */}
      <AdminModerationDialog
        open={finalApproveOpen}
        onOpenChange={setFinalApproveOpen}
        title={`Confirm final KYC approval for ${req.applicantName}?`}
        description="All mandatory documents are verified. Final approval unlocks verified provider status."
        confirmLabel="Approve KYC"
        requireReason={false}
        onConfirm={async ({ reason }) => {
          adminPortalService.decideVerification(session, req.id, 'approved', reason);
          setTick((t) => t + 1);
          notify('Overall KYC verification approved.');
        }}
      />

      {/* Application Reject / Resubmit / Escalate / Reverify */}
      {appDecisionModal && (
        <AdminModerationDialog
          open={Boolean(appDecisionModal)}
          onOpenChange={(o) => !o && setAppDecisionModal(null)}
          title={
            appDecisionModal === 'rejected'
              ? `Reject KYC for ${req.applicantName}?`
              : appDecisionModal === 'info_required'
                ? 'Request KYC resubmission?'
                : appDecisionModal === 'escalate'
                  ? 'Escalate for manual compliance review?'
                  : 'Request re-verification?'
          }
          description="Previous verification records remain preserved in history."
          confirmLabel="Confirm"
          destructive={appDecisionModal === 'rejected'}
          requireReason
          onConfirm={async ({ reason }) => {
            if (appDecisionModal === 'escalate') {
              adminPortalService.escalateVerification(session, req.id, reason);
            } else if (appDecisionModal === 'reverification') {
              adminPortalService.requestReverification(session, req.id, reason);
            } else {
              adminPortalService.decideVerification(session, req.id, appDecisionModal, reason);
            }
            setTick((t) => t + 1);
            notify('Verification record updated.');
          }}
        />
      )}
    </div>
  );
}
