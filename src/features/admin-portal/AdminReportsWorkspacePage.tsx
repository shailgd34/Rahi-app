import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  CircleMinus,
  ExternalLink,
  Eye,
  FileText,
  History,
  Image as ImageIcon,
  IndianRupee,
  Layers,
  MessageSquare,
  Pause,
  Receipt,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import type { Report } from '@/types/domain';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore, usePersistedAdminTab } from './useAdminAuthStore';
import {
  RAAHI_REPORT_CATEGORIES,
  adminPortalService,
  type AdminReportEvidenceItem,
  type SupportPriority,
} from './adminPortalService';
import {
  AdminDataTable,
  AdminEmptyState,
  AdminErrorState,
  AdminStatusPill,
  usePersistedFilters,
  type AdminColumn,
} from './AdminPrimitives';
import {
  AdminAvatar,
  AdminBreadcrumb,
  AdminModerationDialog,
  AdminSectionCard,
  AdminTabPanelContainer,
  AdminThreeDotMenu,
  formatDateShort,
  formatDateTime,
  formatInr,
  useAdminRole,
} from './AdminSharedComponents';

type ReportsTab = 'queue' | 'resolved' | 'history';

type EnrichedReportRow = ReturnType<typeof adminPortalService.listReportsEnriched>[number];

type ModerationActionId =
  | 'request_info'
  | 'issue_warning'
  | 'hide_review'
  | 'pause_listing'
  | 'request_reverification'
  | 'restrict_account'
  | 'suspend_account'
  | 'block_account';

export function AdminReportsPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const canResolve = hasAdminPermission(role, 'reports', 'approve');
  const canExport = hasAdminPermission(role, 'reports', 'export');

  const [tick, setTick] = useState(0);
  const [tab, setTab] = usePersistedAdminTab<ReportsTab>('reports', 'queue');
  const [filters, setFilters, resetFilters] = usePersistedFilters('reports-v2', {
    category: 'all',
    targetType: 'all',
    priority: 'all',
  });
  const [actionModal, setActionModal] = useState<{
    id: string;
    status: 'resolved' | 'dismissed';
  } | null>(null);

  const reports = useMemo(() => {
    void tick;
    return adminPortalService.listReportsEnriched(session);
  }, [session, tick]);

  const moderationHistory = useMemo(() => {
    const items: Array<{
      id: string;
      reportId: string;
      targetLabel: string;
      action: string;
      actor: string;
      reason: string;
      at: string;
    }> = [];
    for (const r of reports) {
      try {
        const d = adminPortalService.getReportDetail(session, r.id);
        for (const m of d.meta.moderationActionsTaken) {
          items.push({
            id: m.id,
            reportId: r.id,
            targetLabel: r.targetLabel,
            action: m.action,
            actor: m.actor,
            reason: m.reason,
            at: m.at,
          });
        }
      } catch {
        // Ignore single entry errors
      }
    }
    return items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  }, [reports, session]);

  const queueReports = useMemo(
    () => reports.filter((r) => r.status === 'open' || r.status === 'reviewing'),
    [reports],
  );
  const resolvedReports = useMemo(
    () => reports.filter((r) => r.status === 'resolved' || r.status === 'dismissed'),
    [reports],
  );

  const activeRows = useMemo(() => {
    const base = tab === 'queue' ? queueReports : resolvedReports;
    return base.filter((r) => {
      if (filters.category !== 'all' && r.reportCategory !== filters.category) return false;
      if (filters.targetType !== 'all' && r.targetType !== filters.targetType) return false;
      if (filters.priority !== 'all' && r.priority !== filters.priority) return false;
      return true;
    });
  }, [tab, queueReports, resolvedReports, filters]);

  const columns: AdminColumn<EnrichedReportRow>[] = [
    {
      id: 'id',
      header: 'Report ID',
      sortValue: (r) => r.id,
      cell: (r) => (
        <Link
          to={`/admin/reports/${r.id}`}
          onClick={(e) => e.stopPropagation()}
          className="font-mono text-[13px] font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100"
        >
          {r.id}
        </Link>
      ),
    },
    {
      id: 'reason',
      header: 'Report reason',
      sortValue: (r) => r.reportCategory,
      cell: (r) => (
        <div className="max-w-[220px]">
          <p className="truncate text-[13.5px] font-medium text-[#0F172A] dark:text-slate-100">
            {r.reportCategory}
          </p>
          <p className="truncate text-[12px] text-[#64748B]">{r.reason}</p>
        </div>
      ),
    },
    {
      id: 'entity',
      header: 'Reported entity',
      sortValue: (r) => r.targetLabel,
      cell: (r) => (
        <div className="max-w-[220px]">
          <p className="truncate text-[13.5px] font-medium text-[#0F172A] dark:text-slate-100">
            {r.targetLabel}
          </p>
          <p className="truncate text-[12px] text-[#64748B]">
            By {r.reporterName} · {r.evidenceCount} evidence item{r.evidenceCount === 1 ? '' : 's'}
          </p>
        </div>
      ),
    },
    {
      id: 'type',
      header: 'Report type',
      sortValue: (r) => r.targetType,
      cell: (r) => (
        <span className="capitalize text-[13px] text-[#475569] dark:text-slate-300">
          {r.targetType}
        </span>
      ),
    },
    {
      id: 'priority',
      header: 'Priority',
      sortValue: (r) => r.priority,
      cell: (r) => <AdminStatusPill status={r.priority} />,
    },
    {
      id: 'date',
      header: 'Date',
      sortValue: (r) => new Date(r.createdAt).getTime(),
      cell: (r) => (
        <span className="text-[13px] text-[#64748B] tabular-nums">
          {formatDateShort(r.createdAt)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      cell: (r) => <AdminStatusPill status={r.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (r) => (
        <AdminThreeDotMenu
          label={`Actions for report ${r.id}`}
          items={[
            {
              id: 'inspect',
              label: 'Open investigation',
              icon: Eye,
              onSelect: () => navigate(`/admin/reports/${r.id}`),
            },
            ...(canResolve && (r.status === 'open' || r.status === 'reviewing')
              ? [
                  {
                    id: 'resolve',
                    label: 'Mark resolved',
                    icon: CheckCircle2,
                    dividerBefore: true,
                    onSelect: () => setActionModal({ id: r.id, status: 'resolved' }),
                  },
                  {
                    id: 'dismiss',
                    label: 'Dismiss report',
                    icon: CircleMinus,
                    onSelect: () => setActionModal({ id: r.id, status: 'dismissed' }),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <div className="w-full space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold leading-[30px] tracking-[-0.02em] text-[#0F172A] dark:text-slate-50">
          Reports &amp; Moderation
        </h1>
        <p className="mt-0.5 text-[13.5px] text-[#64748B] dark:text-slate-400">
          Review reported Food, Ride &amp; Stay entities with verified evidence before taking moderation action.
        </p>
      </div>

      <AdminTabPanelContainer
        activeTab={tab}
        onChange={(next) => setTab(next as ReportsTab)}
        tabs={[
          { id: 'queue', label: 'Review queue', icon: ShieldAlert },
          { id: 'resolved', label: 'Resolved reports', icon: ShieldCheck },
          { id: 'history', label: 'Moderation history', icon: History },
        ]}
      >

      {tab === 'history' ? (
        <AdminSectionCard
          title="Moderation action log"
          subtitle="Permanent record of moderation actions. Evidence and financial records remain preserved."
        >
          {moderationHistory.length === 0 ? (
            <AdminEmptyState
              title="No moderation actions recorded yet"
              description="Actions taken inside an investigation workspace appear here chronologically."
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
              {moderationHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/admin/reports/${item.reportId}`}
                        className="font-mono text-[12.5px] font-medium text-[#1E3A8A] hover:underline"
                      >
                        {item.reportId}
                      </Link>
                      <span className="text-[13.5px] font-medium text-[#0F172A] dark:text-slate-100">
                        {item.action}
                      </span>
                      <span className="text-[12.5px] text-[#64748B]">· {item.targetLabel}</span>
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-[#475569] dark:text-slate-300">
                      {item.reason}
                    </p>
                  </div>
                  <div className="text-right text-[12px] text-[#64748B]">
                    <p className="font-medium text-[#0F172A] dark:text-slate-200">{item.actor}</p>
                    <p>{formatDateTime(item.at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      ) : (
        <AdminDataTable
          rows={activeRows}
          columns={columns}
          searchPlaceholder="Search reports..."
          exportFilename="rahi-moderation-reports.csv"
          canExport={canExport}
          filterFields={[
            {
              id: 'category',
              label: 'Report category',
              value: filters.category,
              options: [
                { value: 'all', label: 'All categories' },
                ...RAAHI_REPORT_CATEGORIES.map((c) => ({ value: c, label: c })),
              ],
            },
            {
              id: 'targetType',
              label: 'Report type',
              value: filters.targetType,
              options: [
                { value: 'all', label: 'All entity types' },
                { value: 'listing', label: 'Listing' },
                { value: 'user', label: 'Account / User' },
                { value: 'conversation', label: 'Conversation / Ride conduct' },
              ],
            },
            {
              id: 'priority',
              label: 'Priority',
              value: filters.priority,
              options: [
                { value: 'all', label: 'All priorities' },
                { value: 'urgent', label: 'Urgent' },
                { value: 'high', label: 'High' },
                { value: 'medium', label: 'Medium' },
                { value: 'low', label: 'Low' },
              ],
            },
          ]}
          onApplyFilters={(vals) => setFilters({ ...filters, ...vals })}
          onResetFilters={resetFilters}
          onRowClick={(r) => navigate(`/admin/reports/${r.id}`)}
          emptyTitle={tab === 'queue' ? 'No reports awaiting review' : 'No resolved reports'}
          emptyDescription="Adjust filters or switch tabs to inspect moderation history."
        />
      )}
      </AdminTabPanelContainer>

      <AdminModerationDialog
        open={Boolean(actionModal)}
        onOpenChange={(o) => !o && setActionModal(null)}
        title={`Mark report as ${actionModal?.status}?`}
        description="Resolution decisions are logged permanently. Linked accounts are never suspended automatically."
        confirmLabel="Confirm decision"
        requireReason
        onConfirm={async ({ reason }) => {
          if (!actionModal) return;
          adminPortalService.resolveReport(session, actionModal.id, actionModal.status, reason);
          setTick((t) => t + 1);
        }}
      />
    </div>
  );
}

export function AdminReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAdminAuthStore((s) => s.session);
  const sysReduced = useReducedMotion();

  const [tick, setTick] = useState(0);
  const [note, setNote] = useState('');
  const [resolveMode, setResolveMode] = useState<'resolved' | 'dismissed' | null>(null);
  const [modAction, setModAction] = useState<ModerationActionId | null>(null);
  const [modReason, setModReason] = useState('');
  const [notifyReporter, setNotifyReporter] = useState(true);
  const [selectedEvidence, setSelectedEvidence] = useState<AdminReportEvidenceItem | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const state = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing report ID.' };
    try {
      return { data: adminPortalService.getReportDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Report not found.' };
    }
  }, [session, id, tick]);

  if (state.error || !state.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/reports"
          backLabel="Reports & Moderation"
          items={[
            { label: 'Reports & Moderation', to: '/admin-portal/reports' },
            { label: 'Not Found' },
          ]}
        />
        <AdminErrorState message={state.error ?? 'Report could not be loaded.'} />
      </div>
    );
  }

  const {
    report,
    meta,
    notes,
    reporter,
    reportedEntityAccount,
    associatedListing,
    relatedTransactions,
    previousIncidents,
    agents,
    canResolve,
    canEdit,
    canModerateUsers,
    canModerateListings,
  } = state.data;

  const isClosed = report.status === 'resolved' || report.status === 'dismissed';

  const moderationButtons: Array<{
    id: ModerationActionId;
    label: string;
    icon: typeof ShieldAlert;
    destructive?: boolean;
    enabled: boolean;
  }> = [
    { id: 'request_info', label: 'Request more info', icon: MessageSquare, enabled: canEdit },
    { id: 'issue_warning', label: 'Issue warning', icon: AlertTriangle, enabled: canEdit },
    { id: 'hide_review', label: 'Hide review', icon: Eye, enabled: canEdit },
    {
      id: 'pause_listing',
      label: 'Pause listing',
      icon: Pause,
      enabled: canModerateListings && Boolean(associatedListing),
    },
    {
      id: 'request_reverification',
      label: 'Request re-verification',
      icon: UserCheck,
      enabled: canEdit,
    },
    {
      id: 'restrict_account',
      label: 'Temporarily restrict account',
      icon: ShieldAlert,
      destructive: true,
      enabled: canModerateUsers && Boolean(reportedEntityAccount),
    },
    {
      id: 'suspend_account',
      label: 'Suspend account',
      icon: ShieldAlert,
      destructive: true,
      enabled: canModerateUsers && Boolean(reportedEntityAccount),
    },
    {
      id: 'block_account',
      label: 'Block account',
      icon: ShieldBan,
      destructive: true,
      enabled: canModerateUsers && Boolean(reportedEntityAccount),
    },
  ];

  const evidenceToView = selectedEvidence ?? meta.evidence[0] ?? null;

  return (
    <div className="w-full space-y-5">
      <AdminBreadcrumb
        backTo="/admin-portal/reports"
        backLabel="Reports & Moderation"
        items={[
          { label: 'Reports & Moderation', to: '/admin-portal/reports' },
          { label: report.id },
        ]}
      />

      {/* Investigation Overview Header */}
      <AdminSectionCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[12.5px] font-medium text-[#64748B]">
                {report.id}
              </span>
              <AdminStatusPill status={report.status} />
              <AdminStatusPill status={meta.priority} />
              <span className="rounded-[6px] bg-[#F1F5F9] px-2 py-0.5 text-[11.5px] font-medium text-[#475569] dark:bg-slate-800 dark:text-slate-300">
                {meta.reportCategory}
              </span>
            </div>
            <h1 className="mt-1.5 text-[24px] font-semibold leading-[30px] tracking-[-0.02em] text-[#0F172A] dark:text-slate-100">
              {report.targetLabel}
            </h1>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Submitted {formatDateTime(report.createdAt)} · Investigator:{' '}
              <span className="font-medium text-[#0F172A] dark:text-slate-200">
                {meta.assignedTo}
              </span>
            </p>
            <p className="mt-3 rounded-[10px] bg-[#F6F7FA] p-3.5 text-[14px] text-[#1E293B] dark:bg-slate-800/70 dark:text-slate-200">
              {report.details}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <>
                <select
                  aria-label="Assign investigator"
                  value={meta.assignedTo}
                  onChange={(e) => {
                    adminPortalService.updateReportInvestigation(session, report.id, {
                      assignedTo: e.target.value,
                    });
                    setFeedback(`Assigned to ${e.target.value}.`);
                    setTick((t) => t + 1);
                  }}
                  className="h-[36px] rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 text-[13px] font-medium dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Unassigned">Unassigned</option>
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.name}>
                      {ag.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Report priority"
                  value={meta.priority}
                  onChange={(e) => {
                    adminPortalService.updateReportInvestigation(session, report.id, {
                      priority: e.target.value as SupportPriority,
                    });
                    setTick((t) => t + 1);
                  }}
                  className="h-[36px] rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 text-[13px] font-medium capitalize dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </>
            )}

            {canResolve && !isClosed && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  className="h-[36px]"
                  onClick={() => setResolveMode('resolved')}
                >
                  <CheckCircle2 size={14} className="mr-1.5" /> Resolve report
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-[36px]"
                  onClick={() => setResolveMode('dismissed')}
                >
                  Dismiss
                </Button>
              </>
            )}
          </div>
        </div>

        {feedback && (
          <p className="mt-3 text-[12.5px] font-medium text-[#15803D]">{feedback}</p>
        )}
      </AdminSectionCard>

      {/* Main Investigation Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Evidence Viewer + Moderation Actions + Notes */}
        <div className="space-y-5 lg:col-span-8">
          {/* Clean Evidence Viewer */}
          <AdminSectionCard
            title="Evidence viewer"
            subtitle="Submitted screenshots, chat excerpts, and ₹9 unlock receipts remain preserved regardless of verdict."
          >
            {meta.evidence.length === 0 ? (
              <p className="text-[13.5px] text-[#64748B]">
                No attachments uploaded with this report. Request additional info below if needed.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="space-y-2 md:col-span-5">
                  {meta.evidence.map((ev) => {
                    const active = evidenceToView?.id === ev.id;
                    const Icon =
                      ev.kind === 'image'
                        ? ImageIcon
                        : ev.kind === 'chat'
                          ? MessageSquare
                          : ev.kind === 'receipt'
                            ? Receipt
                            : FileText;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvidence(ev)}
                        className={cn(
                          'flex w-full items-start gap-2.5 rounded-[10px] p-3 text-left transition-colors cursor-pointer',
                          active
                            ? 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/50 dark:text-blue-200'
                            : 'bg-[#F8FAFC] hover:bg-[#F1F5F9] dark:bg-slate-800/70',
                        )}
                      >
                        <Icon size={16} className="mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium">{ev.label}</p>
                          <p className="text-[11.5px] capitalize text-[#64748B]">{ev.kind}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {evidenceToView && (
                  <motion.div
                    key={evidenceToView.id}
                    initial={sysReduced ? false : { opacity: 0.5, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-[10px] bg-[#F6F7FA] p-4 md:col-span-7 dark:bg-slate-800"
                  >
                    <p className="text-[12.5px] font-medium text-[#0F172A] dark:text-slate-100">
                      {evidenceToView.label}
                    </p>
                    {evidenceToView.previewUrl && (
                      <img
                        src={evidenceToView.previewUrl}
                        alt={evidenceToView.label}
                        className="mt-2.5 max-h-56 w-full rounded-[8px] object-cover"
                      />
                    )}
                    {evidenceToView.excerpt && (
                      <p className="mt-2.5 whitespace-pre-wrap rounded-[8px] bg-white p-3 text-[13px] text-[#334155] dark:bg-slate-900 dark:text-slate-200">
                        {evidenceToView.excerpt}
                      </p>
                    )}
                  </motion.div>
                )}
              </div>
            )}
          </AdminSectionCard>

          {/* Authorised Moderation Actions */}
          <AdminSectionCard
            title="Moderation actions"
            subtitle="Restrictive account actions require explicit confirmation and a recorded audit reason. Never auto-triggered on unverified claims."
          >
            <div className="flex flex-wrap gap-2">
              {moderationButtons
                .filter((b) => b.enabled)
                .map((b) => {
                  const Icon = b.icon;
                  return (
                    <Button
                      key={b.id}
                      variant={b.destructive ? 'destructive' : 'secondary'}
                      size="sm"
                      className="h-[36px] text-[13px] font-medium"
                      onClick={() => {
                        setModAction(b.id);
                        setModReason('');
                      }}
                    >
                      <Icon size={14} className="mr-1.5" />
                      {b.label}
                    </Button>
                  );
                })}
            </div>
          </AdminSectionCard>

          {/* Investigation Notes */}
          <AdminSectionCard title="Administrator notes">
            {canEdit && (
              <div className="mb-4 space-y-2.5">
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Record verification checks, evidence assessment, or follow-up findings…"
                  className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[13.5px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-[36px]"
                  disabled={note.trim().length < 3}
                  onClick={() => {
                    adminPortalService.addReportNote(session, report.id, note);
                    setNote('');
                    setTick((t) => t + 1);
                  }}
                >
                  Save investigation note
                </Button>
              </div>
            )}

            {notes.length === 0 ? (
              <p className="text-[13px] text-[#64748B]">No administrator notes logged yet.</p>
            ) : (
              <div className="space-y-2.5">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-[10px] bg-[#F6F7FA] p-3 text-[13px] dark:bg-slate-800/70"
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

        {/* Right: Linked Parties, Service, Financial Records & Timeline */}
        <div className="space-y-5 lg:col-span-4">
          <AdminSectionCard title="Involved accounts & service">
            <div className="space-y-3.5 text-[13px]">
              {reporter && (
                <div className="flex items-center justify-between gap-2 rounded-[10px] bg-[#F8FAFC] p-3 dark:bg-slate-800/70">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <AdminAvatar src={reporter.avatarUrl} name={reporter.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                        Reporter
                      </p>
                      <Link
                        to={reporter.profileRoute}
                        className="block truncate font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100"
                      >
                        {reporter.name}
                      </Link>
                    </div>
                  </div>
                  <ExternalLink size={13} className="shrink-0 text-[#94A3B8]" />
                </div>
              )}

              {reportedEntityAccount && (
                <div className="flex items-center justify-between gap-2 rounded-[10px] bg-[#F8FAFC] p-3 dark:bg-slate-800/70">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <AdminAvatar
                      src={reportedEntityAccount.avatarUrl}
                      name={reportedEntityAccount.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                        Reported {reportedEntityAccount.kind}
                      </p>
                      <Link
                        to={reportedEntityAccount.profileRoute}
                        className="block truncate font-medium text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100"
                      >
                        {reportedEntityAccount.name}
                      </Link>
                    </div>
                  </div>
                  <AdminStatusPill status={reportedEntityAccount.status} />
                </div>
              )}

              {associatedListing && (
                <Link
                  to={`/admin/listings/${associatedListing.id}`}
                  className="flex items-center justify-between gap-2 rounded-[10px] bg-[#F8FAFC] p-3 hover:bg-[#F1F5F9] dark:bg-slate-800/70"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Layers size={16} className="shrink-0 text-[#1E3A8A]" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                        Associated service
                      </p>
                      <p className="truncate font-medium text-[#0F172A] dark:text-slate-100">
                        {associatedListing.title}
                      </p>
                    </div>
                  </div>
                  <AdminStatusPill status={associatedListing.effectiveStatus} variant="listing" />
                </Link>
              )}

              {meta.linkedTicketId && (
                <Link
                  to={`/admin/support/${meta.linkedTicketId}`}
                  className="flex items-center justify-between gap-2 rounded-[10px] bg-[#EFF6FF]/60 p-3 text-[#1E3A8A] hover:bg-[#EFF6FF] dark:bg-blue-950/30 dark:text-blue-300"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <MessageSquare size={14} /> Linked ticket {meta.linkedTicketId}
                  </span>
                  <ExternalLink size={13} />
                </Link>
              )}
            </div>
          </AdminSectionCard>

          <AdminSectionCard title="Related transactions">
            {relatedTransactions.length === 0 ? (
              <p className="text-[13px] text-[#64748B]">No linked Get Details transactions.</p>
            ) : (
              <div className="space-y-2 text-[13px]">
                {relatedTransactions.map((tx) => (
                  <Link
                    key={tx.id}
                    to={`/admin/transactions/${tx.id}`}
                    className="flex items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 hover:bg-[#F6F7FA] dark:hover:bg-slate-800"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono text-[12px]">
                      <IndianRupee size={13} className="text-[#15803D]" /> {tx.id}
                    </span>
                    <span className="font-medium tabular-nums">{formatInr(tx.amountMinor)}</span>
                  </Link>
                ))}
              </div>
            )}
          </AdminSectionCard>

          <AdminSectionCard title="Previous reported incidents">
            {previousIncidents.length === 0 ? (
              <p className="text-[13px] text-[#64748B]">No prior incidents for this entity.</p>
            ) : (
              <div className="space-y-2 text-[13px]">
                {previousIncidents.map((inc) => (
                  <Link
                    key={inc.id}
                    to={`/admin/reports/${inc.id}`}
                    className="flex items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 hover:bg-[#F6F7FA] dark:hover:bg-slate-800"
                  >
                    <span className="truncate font-medium text-[#1E3A8A]">{inc.reason}</span>
                    <AdminStatusPill status={inc.status} />
                  </Link>
                ))}
              </div>
            )}
          </AdminSectionCard>

          <AdminSectionCard title="Investigation timeline">
            <div className="space-y-3 text-[12.5px]">
              {meta.timeline.map((ev) => (
                <div
                  key={ev.id}
                  className="border-l-2 border-[#E2E8F0] pl-3 dark:border-slate-700"
                >
                  <p className="font-medium text-[#0F172A] dark:text-slate-100">{ev.note}</p>
                  <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                    {ev.actor} · {formatDateTime(ev.at)}
                  </p>
                </div>
              ))}
            </div>
          </AdminSectionCard>
        </div>
      </div>

      {/* Resolve / Dismiss Dialog */}
      {resolveMode && (
        <AdminModerationDialog
          open={Boolean(resolveMode)}
          onOpenChange={(o) => !o && setResolveMode(null)}
          title={resolveMode === 'resolved' ? 'Resolve safety report' : 'Dismiss safety report'}
          description="Final verdict is logged permanently. Moderation evidence and financial transactions remain preserved."
          confirmLabel="Confirm resolution"
          requireReason
          onConfirm={async ({ reason }) => {
            adminPortalService.resolveReport(session, report.id, resolveMode, reason);
            setResolveMode(null);
            setTick((t) => t + 1);
          }}
        />
      )}

      {/* Specific Moderation Action Confirmation Dialog (with Connected Notification Toggle) */}
      {modAction && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[12px] bg-white p-5 shadow-xl dark:bg-slate-900">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-slate-100">
                Confirm moderation action
              </h3>
              <button
                type="button"
                onClick={() => setModAction(null)}
                className="text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Action:{' '}
              <span className="font-medium text-[#0F172A] dark:text-slate-200">
                {modAction.replace(/_/g, ' ')}
              </span>
              . Mandatory reason is written permanently to the audit log.
            </p>
            <textarea
              rows={3}
              value={modReason}
              onChange={(e) => setModReason(e.target.value)}
              placeholder="Enter verified justification for this moderation action…"
              className="mt-3 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[13.5px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12.5px] text-[#475569] dark:text-slate-300">
              <input
                type="checkbox"
                checked={notifyReporter}
                onChange={(e) => setNotifyReporter(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#1E3A8A]"
              />
              <Bell size={13} className="text-[#1E3A8A]" />
              <span>Send in-app update notification via supported channel</span>
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="tertiary" size="sm" onClick={() => setModAction(null)}>
                Cancel
              </Button>
              <Button
                variant={
                  ['restrict_account', 'suspend_account', 'block_account'].includes(modAction)
                    ? 'destructive'
                    : 'primary'
                }
                size="sm"
                disabled={modReason.trim().length < 4}
                onClick={() => {
                  adminPortalService.updateReportInvestigation(session, report.id, {
                    moderationAction: modAction,
                    reason: modReason,
                    notifyAffectedUser: notifyReporter,
                  });
                  setModAction(null);
                  setFeedback('Moderation action applied & logged.');
                  setTick((t) => t + 1);
                }}
              >
                Apply &amp; log action
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Keep ShieldCheck / Report import cleanly referenced if needed
export type ModerationWorkspaceReportRef = Report;
export { ShieldCheck, History };
