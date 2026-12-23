import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleMinus,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  History,
  Lock,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore } from './useAdminAuthStore';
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

      <AdminAnimatedTabs
        activeTab={filters.status}
        onChange={(next) => setFilters({ ...filters, status: next })}
        tabs={[
          { id: 'all', label: 'All requests', count: allRequests.length },
          {
            id: 'pending',
            label: 'Pending',
            count: allRequests.filter((r) => r.status === 'pending').length,
          },
          {
            id: 'approved',
            label: 'Verified',
            count: allRequests.filter((r) => r.status === 'approved').length,
          },
          {
            id: 'info_required',
            label: 'Resubmission',
            count: allRequests.filter((r) => r.status === 'info_required').length,
          },
          {
            id: 'rejected',
            label: 'Rejected',
            count: allRequests.filter((r) => r.status === 'rejected').length,
          },
        ]}
      />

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
    </div>
  );
}

export function AdminVerificationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAdminAuthStore((s) => s.session);
  const [tick, setTick] = useState(0);
  const [loadingSkeleton, setLoadingSkeleton] = useState(true);
  const [noteInput, setNoteInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Split-screen document review workspace state
  const [activeDocIndex, setActiveDocIndex] = useState<number | null>(null);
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

  if (loadingSkeleton) {
    return (
      <div className="space-y-5">
        <AdminSkeletonBlock className="h-8 w-72" />
        <AdminSkeletonBlock className="h-44 w-full rounded-[12px]" />
        <AdminSkeletonBlock className="h-72 w-full rounded-[12px]" />
      </div>
    );
  }

  if (detailState.error || !detailState.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/verifications"
          backLabel="Verifications"
          items={[
            { label: 'Identity & KYC Verifications', to: '/admin-portal/verifications' },
            { label: 'Not Found' },
          ]}
        />
        <AdminErrorState message={detailState.error ?? 'Verification record not found.'} />
      </div>
    );
  }

  const detail = detailState.data;
  const req = detail.request;
  const activeDoc =
    activeDocIndex !== null ? req.enrichedDocs[activeDocIndex] ?? null : null;

  const profileRoute =
    req.accountType === 'provider' && req.providerId
      ? `/admin/providers/${req.providerId}`
      : `/admin/customers/${req.userId}`;

  const openDocumentWorkspace = (idx: number) => {
    const doc = req.enrichedDocs[idx];
    if (!doc) return;
    setActiveDocIndex(idx);
    setZoomPct(100);
    setRotationDeg(0);
    setDocPage(1);
    setFullscreenViewer(false);
    try {
      adminPortalService.logVerificationDocumentView(session, req.id, doc.id);
    } catch {
      // Ignore logging error for read-only view fallback
    }
  };

  const notify = (msg: string) => {
    setActionError(null);
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 2800);
  };

  return (
    <div className="space-y-6">
      <AdminBreadcrumb
        backTo="/admin-portal/verifications"
        backLabel="Verifications"
        items={[
          { label: 'Identity & KYC Verifications', to: '/admin-portal/verifications' },
          { label: req.applicantName },
        ]}
      />

      {feedbackMsg && (
        <div className="rounded-[10px] bg-[#F0FDF4] px-4 py-2.5 text-[13px] text-[#15803D] dark:bg-emerald-950/40 dark:text-emerald-300">
          {feedbackMsg}
        </div>
      )}

      {actionError && <AdminErrorState message={actionError} />}

      {/* Integration & Security Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] bg-white px-4 py-3 text-[13px] text-[#475569] shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:text-slate-300">
        <span className="inline-flex items-center gap-2">
          <Lock size={15} className="shrink-0 text-[#1E3A8A] dark:text-blue-400" />
          <span>{detail.integrationNotice}</span>
        </span>
        {req.escalated && (
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#D97706]">
            <ShieldAlert size={14} />
            Escalated for manual review
          </span>
        )}
      </div>

      {/* Header Card */}
      <AdminSectionCard>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex flex-wrap items-start gap-4">
            <AdminAvatar src={req.applicantAvatar} name={req.applicantName} size="lg" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] dark:text-slate-100">
                  {req.applicantName}
                </h1>
                <AdminStatusPill status={req.status} variant="kyc" />
                {req.accountType === 'provider' && (
                  <AdminCategoryIndicator category={req.category} />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#475569] dark:text-slate-300">
                <span>
                  {req.accountType === 'provider' ? 'Service Provider' : 'Customer'} ·{' '}
                  <span className="font-mono text-[12.5px]">
                    {req.providerId || req.userId}
                  </span>
                </span>
                <span>{req.displayPhone}</span>
                <span>{req.displayEmail}</span>
                <span>{req.addressSummary}</span>
              </div>

              <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">
                Submitted {formatDateShort(req.submittedAt)}
                {req.reviewedAt ? ` · Last reviewed ${formatDateTime(req.reviewedAt)}` : ''}
                {` · Assigned to ${req.assignedReviewer}`}
              </p>

              {/* Progress Bar */}
              <div className="mt-2 flex max-w-md items-center gap-3 pt-1">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      req.completionPct === 100
                        ? 'bg-[#15803D] dark:bg-emerald-400'
                        : 'bg-[#1E3A8A] dark:bg-blue-400'
                    }`}
                    style={{ width: `${req.completionPct}%` }}
                  />
                </div>
                <span className="text-[13px] tabular-nums text-[#0F172A] dark:text-slate-200">
                  {req.verifiedCount} of {req.requiredCount} required documents verified (
                  {req.completionPct}%)
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={profileRoute}
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F6F7FA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <span>View profile</span>
              <ExternalLink size={14} />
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
      </AdminSectionCard>

      {/* 1. Identity Information */}
      <AdminSectionCard
        title="1. Identity information"
        subtitle="Government ID digits are permanently masked across tables, logs, and notifications."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-[14px]">
          <div>
            <p className="text-[12.5px] text-[#64748B]">Identification type & masked number</p>
            <p className="mt-1 font-mono text-[13.5px] font-medium text-[#0F172A] dark:text-slate-100">
              {(req.govtIdType ?? 'aadhaar').toUpperCase()} · {req.maskedGovtIdNumber}
            </p>
          </div>
          <div>
            <p className="text-[12.5px] text-[#64748B]">Verification method</p>
            <p className="mt-1 text-[#0F172A] dark:text-slate-200">{req.verificationMethod}</p>
          </div>
          <div>
            <p className="text-[12.5px] text-[#64748B]">Configured mandatory docs</p>
            <p className="mt-1 text-[#0F172A] dark:text-slate-200">
              {req.requiredDocTypes.map((d) => d.replace(/_/g, ' ')).join(', ')}
            </p>
          </div>
        </div>
      </AdminSectionCard>

      {/* 2. Submitted Documents */}
      <AdminSectionCard
        title="2. Submitted documents"
        subtitle="Inspect each required document individually before marking overall KYC complete."
      >
        <div className="space-y-3">
          {req.enrichedDocs.map((doc, idx) => (
            <div
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] bg-[#F8FAFC] p-4 transition-colors hover:bg-[#F1F5F9]/70 dark:bg-slate-800/60 dark:hover:bg-slate-800"
            >
              <div className="flex items-start gap-3.5">
                {doc.previewImageUrl ? (
                  <img
                    src={doc.previewImageUrl}
                    alt={doc.label}
                    className="h-14 w-14 shrink-0 rounded-[8px] object-cover bg-white dark:bg-slate-900"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[8px] bg-white text-[#1E3A8A] dark:bg-slate-900">
                    <FileText size={22} strokeWidth={1.5} />
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                      {doc.label}
                    </p>
                    <AdminStatusPill status={doc.effectiveStatus} variant="kyc" />
                  </div>
                  <p className="mt-1 text-[12.5px] text-[#64748B] dark:text-slate-400">
                    ID: <span className="font-mono">{doc.maskedDocNumber}</span> · Method:{' '}
                    {doc.verificationMethod}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#64748B] dark:text-slate-400">
                    Submitted {formatDateShort(doc.uploadedAt)}
                    {doc.verifiedBy ? ` · Reviewed by ${doc.verifiedBy}` : ''}
                    {doc.reviewedAt ? ` on ${formatDateShort(doc.reviewedAt)}` : ''}
                    {doc.expiresAt ? ` · Expires ${formatDateShort(doc.expiresAt)}` : ''}
                  </p>
                  {doc.rejectionReason && (
                    <p className="mt-1.5 text-[12.5px] text-[#DC2626] dark:text-rose-400">
                      Reason: {doc.rejectionReason}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openDocumentWorkspace(idx)}
                  className="gap-1.5"
                >
                  <Eye size={14} />
                  <span>View document</span>
                </Button>
                {detail.canApprove && doc.effectiveStatus !== 'verified' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      adminPortalService.reviewVerificationDocument(session, {
                        requestId: req.id,
                        documentId: doc.id,
                        status: 'verified',
                      });
                      setTick((t) => t + 1);
                      notify(`${doc.label} marked verified.`);
                    }}
                  >
                    Approve doc
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </AdminSectionCard>

      {/* 3. Verification Checklist & Decision Bar */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminSectionCard
          title="3. Verification checklist & decision"
          subtitle={
            detail.allMandatoryVerified
              ? 'All mandatory requirements verified. Ready for final confirmation.'
              : 'All mandatory documents must be verified before approving the overall KYC application.'
          }
        >
          <div className="space-y-2.5 text-[14px]">
            {[
              { label: 'Identity check satisfied', ok: detail.checklist.identityVerified },
              { label: 'Contact channel verified', ok: detail.checklist.contactVerified },
              {
                label: 'Category-specific mandatory documents verified',
                ok: detail.allMandatoryVerified,
              },
              { label: 'Address / location details reviewed', ok: detail.checklist.addressVerified },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-[8px] bg-[#F8FAFC] px-3.5 py-2.5 dark:bg-slate-800/60"
              >
                <span className="text-[#0F172A] dark:text-slate-200">{item.label}</span>
                {item.ok ? (
                  <CheckCircle2 size={16} className="text-[#15803D] dark:text-emerald-400" />
                ) : (
                  <Clock size={16} className="text-[#D97706] dark:text-amber-300" />
                )}
              </div>
            ))}
          </div>

          {detail.canApprove && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#F1F5F9] pt-4 dark:border-slate-800">
              {req.status === 'approved' ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setAppDecisionModal('reverification')}
                >
                  Request re-verification
                </Button>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!detail.allMandatoryVerified}
                    onClick={() => setFinalApproveOpen(true)}
                  >
                    Approve KYC
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setAppDecisionModal('info_required')}
                  >
                    Request resubmission
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setAppDecisionModal('rejected')}
                  >
                    Reject KYC
                  </Button>
                  <Button
                    variant="tertiary"
                    size="sm"
                    onClick={() => setAppDecisionModal('escalate')}
                  >
                    Escalate review
                  </Button>
                </>
              )}
            </div>
          )}
        </AdminSectionCard>

        {/* 4. Reviewer Notes */}
        <AdminSectionCard
          title="4. Reviewer notes"
          subtitle="Internal compliance commentary for team handoff."
        >
          {detail.canEdit && (
            <div className="mb-4 space-y-2">
              <textarea
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add reviewer note…"
                className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] p-2.5 text-[13px] text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={noteInput.trim().length < 3}
                onClick={() => {
                  adminPortalService.addVerificationNote(session, req.id, noteInput);
                  setNoteInput('');
                  setTick((t) => t + 1);
                }}
              >
                Save reviewer note
              </Button>
            </div>
          )}

          {detail.internalNotes.length === 0 ? (
            <p className="text-[13px] text-[#64748B]">No reviewer notes added yet.</p>
          ) : (
            <div className="space-y-3">
              {detail.internalNotes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-[8px] bg-[#F8FAFC] p-3 text-[13px] dark:bg-slate-800/70"
                >
                  <p className="text-[#0F172A] dark:text-slate-100">{n.text}</p>
                  <p className="mt-1 text-[11.5px] text-[#64748B]">
                    {n.author} · {formatDateTime(n.at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      </div>

      {/* 5. Verification History & Communication Log */}
      <AdminSectionCard
        title="5. Verification history"
        subtitle="Immutable historical submissions, review outcomes, and applicant communications."
      >
        <div className="space-y-3.5">
          {detail.history.map((h) => (
            <div key={h.id} className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F6F7FA] text-[#475569] dark:bg-slate-800">
                  <History size={14} strokeWidth={1.6} />
                </span>
                <div>
                  <p className="text-[14px] font-medium capitalize text-[#0F172A] dark:text-slate-100">
                    {h.action.replace(/_/g, ' ').toLowerCase()}
                  </p>
                  <p className="text-[13px] text-[#64748B]">
                    {h.note} · {h.actor}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[12px] text-[#64748B]">{formatDateTime(h.at)}</span>
            </div>
          ))}
        </div>
      </AdminSectionCard>

      {/* Split-Screen Document Review Workspace */}
      <DialogPrimitive.Root
        open={activeDocIndex !== null}
        onOpenChange={(o) => !o && setActiveDocIndex(null)}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-[2px]" />
          <DialogPrimitive.Content
            className={`fixed left-1/2 top-1/2 z-[81] flex -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[12px] bg-white shadow-2xl focus:outline-none dark:bg-slate-900 ${
              fullscreenViewer ? 'h-[96vh] w-[96vw]' : 'h-[86vh] w-[94vw] max-w-6xl'
            }`}
          >
            {activeDoc && (
              <>
                {/* Top Viewer Bar */}
                <div className="flex items-center justify-between border-b border-[#F1F5F9] px-5 py-3.5 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <DialogPrimitive.Title className="text-[16px] font-medium text-[#0F172A] dark:text-slate-100">
                      {activeDoc.label}
                    </DialogPrimitive.Title>
                    <AdminStatusPill status={activeDoc.effectiveStatus} variant="kyc" />
                    {activeDoc.effectiveStatus === 'verified' && (
                      <span className="text-[12px] text-[#64748B]">
                        Read-only verified record
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] text-[#64748B]">
                      Doc {(activeDocIndex ?? 0) + 1} of {req.enrichedDocs.length}
                    </span>
                    <DialogPrimitive.Close asChild>
                      <button
                        type="button"
                        aria-label="Close document workspace"
                        className="rounded-full p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
                      >
                        <X size={18} />
                      </button>
                    </DialogPrimitive.Close>
                  </div>
                </div>

                {/* Split Panels */}
                <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
                  {/* Left Panel: Preview Canvas & Controls */}
                  <div className="flex flex-col bg-[#F6F7FA] lg:col-span-7 dark:bg-slate-950">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Zoom out"
                          onClick={() => setZoomPct((z) => Math.max(50, z - 25))}
                          className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <ZoomOut size={16} />
                        </button>
                        <span className="w-12 text-center text-[12.5px] tabular-nums text-[#0F172A] dark:text-slate-200">
                          {zoomPct}%
                        </span>
                        <button
                          type="button"
                          aria-label="Zoom in"
                          onClick={() => setZoomPct((z) => Math.min(200, z + 25))}
                          className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <ZoomIn size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label="Rotate document"
                          onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                          className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <RotateCw size={16} />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 text-[12.5px] text-[#64748B]">
                        <button
                          type="button"
                          disabled={docPage <= 1}
                          onClick={() => setDocPage((p) => Math.max(1, p - 1))}
                          className="rounded-[6px] p-1 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft size={15} />
                        </button>
                        <span className="tabular-nums">Page {docPage} / 2</span>
                        <button
                          type="button"
                          disabled={docPage >= 2}
                          onClick={() => setDocPage((p) => Math.min(2, p + 1))}
                          className="rounded-[6px] p-1 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {detail.canDownloadDocument && activeDoc.previewImageUrl && (
                          <a
                            href={activeDoc.previewImageUrl}
                            download={activeDoc.fileName}
                            className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[12px] font-medium text-[#1E3A8A] hover:bg-[#EFF6FF]"
                          >
                            <Download size={14} />
                            <span>Download</span>
                          </a>
                        )}
                        <button
                          type="button"
                          aria-label="Toggle fullscreen"
                          onClick={() => setFullscreenViewer((v) => !v)}
                          className="rounded-[6px] p-1.5 text-[#475569] hover:bg-slate-100 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          {fullscreenViewer ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-1 items-center justify-center overflow-auto p-6">
                      <div
                        className="relative flex flex-col items-center justify-center rounded-[10px] bg-white p-4 shadow-sm transition-transform duration-200 dark:bg-slate-900"
                        style={{
                          transform: `scale(${zoomPct / 100}) rotate(${rotationDeg}deg)`,
                        }}
                      >
                        {activeDoc.previewImageUrl ? (
                          <img
                            src={activeDoc.previewImageUrl}
                            alt={activeDoc.label}
                            className="max-h-[420px] max-w-full rounded-[6px] object-contain"
                          />
                        ) : (
                          <div className="flex h-72 w-96 flex-col items-center justify-center rounded-[8px] border border-dashed border-slate-300 p-6 text-center">
                            <FileText size={34} className="text-[#64748B]" />
                            <p className="mt-2 font-medium text-[#0F172A]">{activeDoc.fileName}</p>
                            <p className="mt-1 text-[12.5px] text-[#64748B]">
                              Prototype document preview · Masked ID {activeDoc.maskedDocNumber}
                            </p>
                          </div>
                        )}
                        <p className="mt-3 text-[12px] text-[#64748B]">
                          {activeDoc.fileName} · Page {docPage} · Masked ID {activeDoc.maskedDocNumber}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right Panel: Metadata, Checklist & Decision */}
                  <div className="flex flex-col justify-between overflow-y-auto border-l border-[#F1F5F9] p-5 lg:col-span-5 dark:border-slate-800">
                    <div className="space-y-5">
                      <div>
                        <h3 className="text-[15px] font-medium text-[#0F172A] dark:text-slate-100">
                          Document information
                        </h3>
                        <dl className="mt-2.5 space-y-2 text-[13.5px]">
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#64748B]">Masked identifier</dt>
                            <dd className="font-mono text-[#0F172A] dark:text-slate-100">
                              {activeDoc.maskedDocNumber}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#64748B]">Verification method</dt>
                            <dd className="text-right text-[#0F172A] dark:text-slate-200">
                              {activeDoc.verificationMethod}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#64748B]">Submitted</dt>
                            <dd className="text-[#0F172A] dark:text-slate-200">
                              {formatDateTime(activeDoc.uploadedAt)}
                            </dd>
                          </div>
                          {activeDoc.expiresAt && (
                            <div className="flex justify-between gap-2">
                              <dt className="text-[#64748B]">Expiry date</dt>
                              <dd className="text-[#0F172A] dark:text-slate-200">
                                {formatDateShort(activeDoc.expiresAt)}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      <div className="rounded-[10px] bg-[#F8FAFC] p-3.5 text-[13px] dark:bg-slate-800/70">
                        <p className="font-medium text-[#0F172A] dark:text-slate-100">
                          Extracted summary
                        </p>
                        <p className="mt-1 text-[#475569] dark:text-slate-300">
                          {activeDoc.extractedSummary}
                        </p>
                      </div>

                      <div>
                        <h3 className="text-[15px] font-medium text-[#0F172A] dark:text-slate-100">
                          Review checklist
                        </h3>
                        <ul className="mt-2 space-y-2 text-[13px] text-[#475569] dark:text-slate-300">
                          <li className="flex items-center gap-2">
                            <ShieldCheck size={15} className="text-[#15803D]" />
                            Applicant name matches KYC record ({req.applicantName})
                          </li>
                          <li className="flex items-center gap-2">
                            <ShieldCheck size={15} className="text-[#15803D]" />
                            Sensitive digits masked; original scan lawfully restricted
                          </li>
                        </ul>
                      </div>
                    </div>

                    {detail.canApprove && activeDoc.effectiveStatus !== 'verified' && (
                      <div className="mt-6 flex flex-wrap gap-2 border-t border-[#F1F5F9] pt-4 dark:border-slate-800">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            adminPortalService.reviewVerificationDocument(session, {
                              requestId: req.id,
                              documentId: activeDoc.id,
                              status: 'verified',
                            });
                            setTick((t) => t + 1);
                            notify(`${activeDoc.label} approved.`);
                          }}
                        >
                          Approve document
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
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
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() =>
                            setDocActionModal({
                              docId: activeDoc.id,
                              docLabel: activeDoc.label,
                              status: 'rejected',
                            })
                          }
                        >
                          Reject document
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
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
