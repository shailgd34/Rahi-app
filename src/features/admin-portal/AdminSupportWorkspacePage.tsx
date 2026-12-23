import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  History,
  IndianRupee,
  KeyRound,
  Layers,
  Link2,
  Lock,
  Mail,
  Maximize2,
  MessageSquare,
  MoreHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Phone,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import type { Report } from '@/types/domain';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore } from './useAdminAuthStore';
import {
  RAAHI_REPORT_CATEGORIES,
  RAAHI_SUPPORT_CATEGORIES,
  adminPortalService,
  type RaahiReportCategory,
  type RaahiSupportCategory,
  type SupportPriority,
  type SupportTicketStatus,
} from './adminPortalService';
import { AdminEmptyState, AdminErrorState, AdminStatusPill } from './AdminPrimitives';
import {
  AdminAvatar,
  AdminBreadcrumb,
  AdminSectionCard,
  formatDateShort,
  formatDateTime,
  formatInr,
  useAdminRole,
} from './AdminSharedComponents';

type InboxScope = 'all' | 'mine' | 'unassigned' | 'open' | 'resolved';

const SAVED_REPLIES = [
  {
    id: 'sr-unlock',
    label: '₹9 Get Details unlock policy',
    text: 'Your ₹9 Get Details unlock grants permanent contact access to that listing inside Raahi. You will not be charged again for the same listing.',
  },
  {
    id: 'sr-unreachable',
    label: 'Provider contact follow-up',
    text: 'We are reaching out to the service provider directly and verifying their contact availability. We will update you shortly.',
  },
  {
    id: 'sr-refund',
    label: 'UPI unlock refund review',
    text: 'We have logged your Get Details transaction reference and initiated an eligibility check for refund to your original UPI / Raahi Wallet.',
  },
  {
    id: 'sr-kyc',
    label: 'KYC verification update',
    text: 'Our verification team is reviewing your submitted documents. Clear scans are processed within 24 hours.',
  },
];

function formatInboxTime(iso: string): string {
  const diffMin = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'Now';
  if (diffMin < 60) return `${diffMin}m`;
  const hrs = Math.round(diffMin / 60);
  if (hrs < 24) return `${hrs}h`;
  return formatDateShort(iso);
}

export function AdminSupportPage() {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const sysReduced = useReducedMotion();
  const canEdit = hasAdminPermission(role, 'support', 'edit');
  const canModerate = hasAdminPermission(role, 'reports', 'edit');

  const [tick, setTick] = useState(0);
  const [scope, setScope] = useState<InboxScope>('all');
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [secondaryStatus, setSecondaryStatus] = useState<'all' | 'in_progress' | 'waiting'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | SupportPriority>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RaahiSupportCategory>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [infoPanelOpen, setInfoPanelOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1440 : true,
  );
  const [composerMode, setComposerMode] = useState<'reply' | 'note'>('reply');
  const [composerText, setComposerText] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | undefined>(undefined);
  const [savedReplyOpen, setSavedReplyOpen] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);
  const [linkTxModalOpen, setLinkTxModalOpen] = useState(false);
  const [selectedTxToLink, setSelectedTxToLink] = useState('');
  const [escalateModalOpen, setEscalateModalOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState<RaahiReportCategory>('Safety concern' as RaahiReportCategory);
  const [reportReason, setReportReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Sync default right panel visibility on viewport resize around 1440px breakpoint
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1380) setInfoPanelOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 3200);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const tickets = useMemo(() => {
    void tick;
    return adminPortalService.listSupportTickets(session);
  }, [session, tick]);

  const detailMeta = useMemo(() => {
    void tick;
    const first = tickets[0]?.id;
    const id = selectedId && tickets.some((t) => t.id === selectedId) ? selectedId : first;
    if (!id) return null;
    try {
      return adminPortalService.getSupportTicketDetail(session, id);
    } catch {
      return null;
    }
  }, [session, tickets, selectedId, tick]);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (scope === 'mine' && t.meta.assignedTo !== session?.name) return false;
      if (scope === 'unassigned' && t.meta.assignedTo && t.meta.assignedTo !== 'Unassigned') return false;
      if (scope === 'open' && t.meta.status === 'resolved') return false;
      if (scope === 'resolved' && t.meta.status !== 'resolved') return false;
      if (secondaryStatus !== 'all' && t.meta.status !== secondaryStatus) return false;
      if (priorityFilter !== 'all' && t.meta.priority !== priorityFilter) return false;
      if (categoryFilter !== 'all' && t.issueCategory !== categoryFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          t.subject.toLowerCase().includes(q) ||
          t.userName.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.issueCategory.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tickets, scope, session?.name, secondaryStatus, priorityFilter, categoryFilter, query]);

  const activeTicket =
    filtered.find((t) => t.id === (selectedId ?? '')) ?? filtered[0] ?? null;

  const activeFilterCount =
    (secondaryStatus !== 'all' ? 1 : 0) +
    (priorityFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0);

  const agents = detailMeta?.agents ?? [];

  const selectConversation = (id: string) => {
    setSelectedId(id);
    setActionsMenuOpen(false);
    setSavedReplyOpen(false);
    const target = tickets.find((t) => t.id === id);
    if (canEdit && target?.meta.unread) {
      adminPortalService.updateSupportTicket(session, id, { unread: false });
      setTick((k) => k + 1);
    }
  };

  const handleComposerSubmit = () => {
    if (!activeTicket || composerText.trim().length < 2) return;
    if (composerMode === 'reply') {
      adminPortalService.sendSupportReply(session, activeTicket.id, composerText, attachmentName);
      setFeedback('Reply sent to conversation.');
    } else {
      adminPortalService.updateSupportTicket(session, activeTicket.id, {
        note: composerText,
      });
      setFeedback('Private internal note saved.');
    }
    setComposerText('');
    setAttachmentName(undefined);
    setTick((k) => k + 1);
  };

  return (
    <div className="w-full space-y-4">
      {/* Compact Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold leading-[30px] tracking-[-0.02em] text-[#0F172A] dark:text-slate-50">
            Support &amp; Disputes
          </h1>
          <p className="mt-0.5 text-[13px] text-[#64748B] dark:text-slate-400">
            Manage Food, Ride, Stay &amp; ₹9 unlock inquiries across customer and partner accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {feedback && (
            <span className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#ECFDF5] px-2.5 text-[12px] font-medium text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 size={14} />
              {feedback}
            </span>
          )}
          <button
            type="button"
            onClick={() => setInfoPanelOpen((o) => !o)}
            className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {infoPanelOpen ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
            <span>{infoPanelOpen ? 'Hide info' : 'Customer info'}</span>
          </button>
        </div>
      </div>

      {/* Three-panel Intercom / Linear inbox layout fitting viewport height */}
      <div className="flex min-h-[600px] flex-col overflow-hidden rounded-[12px] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.05)] lg:h-[calc(100dvh-168px)] lg:flex-row dark:bg-slate-900">
        {/* 1. LEFT PANEL: Ticket Inbox (280–310px) */}
        <aside className="flex w-full shrink-0 flex-col border-b border-[#E2E8F0] lg:w-[296px] xl:w-[308px] lg:border-b-0 lg:border-r dark:border-slate-800">
          <div className="space-y-2.5 border-b border-[#E2E8F0] p-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tickets..."
                  className="h-[36px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] pl-8 pr-7 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear ticket search"
                    onClick={() => setQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Secondary status, priority & category dropdown filter */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Filter tickets"
                  onClick={() => setFiltersOpen((o) => !o)}
                  className={cn(
                    'inline-flex h-[36px] items-center gap-1 rounded-[8px] border px-2.5 text-[12.5px] font-medium transition-colors cursor-pointer',
                    activeFilterCount > 0 || filtersOpen
                      ? 'border-[#1E3A8A]/40 bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F6F7FA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
                  )}
                >
                  <SlidersHorizontal size={14} />
                  {activeFilterCount > 0 && (
                    <span className="tabular-nums text-[11px]">{activeFilterCount}</span>
                  )}
                </button>

                {filtersOpen && (
                  <div className="absolute right-0 z-40 mt-1.5 w-64 space-y-3 rounded-[10px] border border-[#E2E8F0] bg-white p-3.5 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:border-slate-700 dark:bg-slate-900">
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-[#64748B]">
                        Workflow status
                      </label>
                      <select
                        value={secondaryStatus}
                        onChange={(e) => setSecondaryStatus(e.target.value as typeof secondaryStatus)}
                        className="h-[34px] w-full rounded-[7px] border border-[#E2E8F0] bg-[#F6F7FA] px-2 text-[12.5px] dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="all">All workflow states</option>
                        <option value="in_progress">In progress</option>
                        <option value="waiting">Waiting on member</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-[#64748B]">
                        Priority
                      </label>
                      <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
                        className="h-[34px] w-full rounded-[7px] border border-[#E2E8F0] bg-[#F6F7FA] px-2 text-[12.5px] dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="all">All priorities</option>
                        <option value="urgent">Urgent</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-[#64748B]">
                        Raahi issue category
                      </label>
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
                        className="h-[34px] w-full rounded-[7px] border border-[#E2E8F0] bg-[#F6F7FA] px-2 text-[12.5px] dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="all">All categories</option>
                        {RAAHI_SUPPORT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSecondaryStatus('all');
                          setPriorityFilter('all');
                          setCategoryFilter('all');
                        }}
                        className="text-[12px] font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setFiltersOpen(false)}
                        className="text-[12px] font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Scope tabs */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-[12px]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'mine', label: 'Mine' },
                  { id: 'unassigned', label: 'Unassigned' },
                  { id: 'open', label: 'Open' },
                  { id: 'resolved', label: 'Resolved' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScope(tab.id)}
                  className={cn(
                    'shrink-0 rounded-[6px] px-2 py-1 font-medium transition-colors cursor-pointer',
                    scope === tab.id
                      ? 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-[#64748B] hover:bg-[#F6F7FA] hover:text-[#0F172A] dark:text-slate-400',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ticket list */}
          <div className="flex-1 divide-y divide-[#F1F5F9] overflow-y-auto dark:divide-slate-800">
            {filtered.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-[13px] font-medium text-[#0F172A] dark:text-slate-100">
                  No tickets match this view
                </p>
                <p className="mt-1 text-[12px] text-[#64748B]">
                  Adjust scope tabs or clear search filters.
                </p>
              </div>
            ) : (
              filtered.map((t) => {
                const isSelected = activeTicket?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selectConversation(t.id)}
                    className={cn(
                      'w-full px-3.5 py-3 text-left transition-colors duration-150 cursor-pointer',
                      isSelected
                        ? 'bg-[#EFF6FF]/75 dark:bg-blue-950/35'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40',
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="relative shrink-0 pt-0.5">
                        <AdminAvatar
                          src={t.accountSnapshot.avatarUrl}
                          name={t.userName}
                          size="sm"
                        />
                        {t.meta.unread && (
                          <span
                            aria-label="Unread message"
                            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#2563EB] dark:border-slate-900"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-[13px] font-medium text-[#0F172A] dark:text-slate-100">
                            {t.userName}
                          </p>
                          <span className="shrink-0 text-[11px] text-[#64748B] tabular-nums">
                            {formatInboxTime(t.lastMessageAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[12.5px] font-medium text-[#1E293B] dark:text-slate-200">
                          {t.subject}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-[12px] text-[#64748B] dark:text-slate-400">
                          {t.lastMessagePreview}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                          <AdminStatusPill status={t.meta.status} />
                          <span className="truncate text-[#94A3B8]">{t.issueCategory}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* 2. CENTRE PANEL: Conversation Workspace */}
        <section className="flex min-w-0 flex-1 flex-col bg-[#F8FAFC]/60 dark:bg-slate-950/30">
          {!activeTicket ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <AdminEmptyState
                title="Select a conversation"
                description="Pick a support ticket from the left inbox to respond or inspect account history."
              />
            </div>
          ) : (
            <>
              {/* Conversation Header Bar */}
              <div className="space-y-2.5 border-b border-[#E2E8F0] bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-medium text-[#667085]">
                      {activeTicket.id}
                    </span>
                    <AdminStatusPill status={activeTicket.meta.status} />
                    {activeTicket.meta.escalated && (
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#DC2626]">
                        <AlertTriangle size={12} /> Escalated
                      </span>
                    )}
                    {activeTicket.isPrototypeSample && (
                      <span className="rounded-[5px] bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-medium text-[#667085] dark:bg-slate-800">
                        Preview sample
                      </span>
                    )}
                  </div>
                  <h2 className="adm-section-title mt-1 truncate text-[#101828] dark:text-slate-100">
                    {activeTicket.subject}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Inline Assignee & Priority selectors */}
                  {canEdit && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Assign ticket"
                        value={activeTicket.meta.assignedTo}
                        onChange={(e) => {
                          adminPortalService.updateSupportTicket(session, activeTicket.id, {
                            assignedTo: e.target.value,
                          });
                          setFeedback(`Assigned to ${e.target.value}`);
                          setTick((k) => k + 1);
                        }}
                        className="h-[34px] min-w-[155px] rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] font-medium text-[#101828] focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="Unassigned">Unassigned</option>
                        {agents.map((ag) => (
                          <option key={ag.id} value={ag.name}>
                            {ag.name}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Ticket priority"
                        value={activeTicket.meta.priority}
                        onChange={(e) => {
                          adminPortalService.updateSupportTicket(session, activeTicket.id, {
                            priority: e.target.value as SupportPriority,
                          });
                          setTick((k) => k + 1);
                        }}
                        className="h-[34px] rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] font-medium capitalize text-[#101828] focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                  )}

                  <div className="flex items-center gap-2">

                  {canEdit &&
                    (activeTicket.meta.status === 'resolved' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-[34px]"
                        onClick={() => {
                          adminPortalService.updateSupportTicket(session, activeTicket.id, {
                            status: 'open',
                          });
                          setFeedback('Ticket reopened.');
                          setTick((k) => k + 1);
                        }}
                      >
                        <RotateCcw size={13} className="mr-1" /> Reopen
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        className="h-[34px]"
                        onClick={() => {
                          adminPortalService.updateSupportTicket(session, activeTicket.id, {
                            status: 'resolved',
                          });
                          setFeedback('Ticket marked resolved.');
                          setTick((k) => k + 1);
                        }}
                      >
                        <CheckCircle2 size={13} className="mr-1" /> Resolve
                      </Button>
                    ))}

                  {/* Compact Ticket Management Dropdown */}
                  <div className="relative">
                    <button
                      type="button"
                      aria-label="More ticket actions"
                      onClick={() => setActionsMenuOpen((o) => !o)}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F6F7FA] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <MoreHorizontal size={16} />
                    </button>

                    {actionsMenuOpen && (
                      <div className="absolute right-0 z-40 mt-1.5 w-60 rounded-[10px] border border-[#E2E8F0] bg-white p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:border-slate-700 dark:bg-slate-900">
                        <button
                          type="button"
                          onClick={() => {
                            setActionsMenuOpen(false);
                            navigate(`/admin/support/${activeTicket.id}`);
                          }}
                          className="flex w-full items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Maximize2 size={14} className="text-[#64748B]" /> Open full ticket view
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActionsMenuOpen(false);
                            setShowActivityDrawer((s) => !s);
                          }}
                          className="flex w-full items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <History size={14} className="text-[#64748B]" /> Toggle activity timeline
                        </button>
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setActionsMenuOpen(false);
                                adminPortalService.updateSupportTicket(session, activeTicket.id, {
                                  status: 'waiting',
                                });
                                setFeedback('Marked waiting on member.');
                                setTick((k) => k + 1);
                              }}
                              className="flex w-full items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Clock size={14} className="text-[#64748B]" /> Mark waiting on member
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActionsMenuOpen(false);
                                adminPortalService.updateSupportTicket(session, activeTicket.id, {
                                  escalated: !activeTicket.meta.escalated,
                                  priority: 'urgent',
                                });
                                setFeedback('Escalation flag updated.');
                                setTick((k) => k + 1);
                              }}
                              className="flex w-full items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <AlertTriangle size={14} className="text-[#D97706]" />
                              {activeTicket.meta.escalated ? 'Clear escalation' : 'Escalate issue'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActionsMenuOpen(false);
                                setSelectedTxToLink(
                                  detailMeta?.availableTransactions[0]?.id ?? '',
                                );
                                setLinkTxModalOpen(true);
                              }}
                              className="flex w-full items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <Link2 size={14} className="text-[#64748B]" /> Link transaction record
                            </button>
                          </>
                        )}
                        {canModerate && !activeTicket.meta.linkedReportId && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionsMenuOpen(false);
                              setReportCategory('Unsafe behaviour');
                              setReportReason(
                                `Safety / policy escalation from support ticket ${activeTicket.id}: ${activeTicket.subject}`,
                              );
                              setEscalateModalOpen(true);
                            }}
                            className="mt-1 flex w-full items-center gap-2 rounded-[7px] border-t border-[#F1F5F9] px-2.5 py-2 pt-2.5 text-left text-[13px] text-[#DC2626] hover:bg-rose-50 cursor-pointer dark:border-slate-800 dark:text-rose-400"
                          >
                            <ShieldAlert size={14} /> Refer to moderation report
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              </div>

              {/* Resolved State Banner */}
              {activeTicket.meta.status === 'resolved' && (
                <div className="flex items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50/70 px-4 py-2 text-[12.5px] text-[#15803D] dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 size={14} /> This ticket is resolved. Customer conversation is closed.
                  </span>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        adminPortalService.updateSupportTicket(session, activeTicket.id, {
                          status: 'open',
                        });
                        setTick((k) => k + 1);
                      }}
                      className="font-medium underline cursor-pointer"
                    >
                      Reopen ticket
                    </button>
                  )}
                </div>
              )}

              {/* Activity Timeline Strip (toggleable) */}
              {showActivityDrawer && (
                <div className="border-b border-[#E2E8F0] bg-white px-4 py-3 text-[12.5px] dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-medium text-[#0F172A] dark:text-slate-100">
                      Ticket activity history
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowActivityDrawer(false)}
                      className="text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-32 space-y-1.5 overflow-y-auto">
                    {activeTicket.meta.activityLog.length === 0 ? (
                      <p className="text-[#64748B]">No ticket events recorded yet.</p>
                    ) : (
                      activeTicket.meta.activityLog.map((ev) => (
                        <div key={ev.id} className="flex items-center justify-between gap-2 text-[#475569] dark:text-slate-300">
                          <span className="truncate">
                            <span className="font-medium text-[#0F172A] dark:text-white">{ev.actor}</span>{' '}
                            · {ev.note}
                          </span>
                          <span className="shrink-0 text-[11px] text-[#94A3B8]">{formatDateTime(ev.at)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Independently scrollable conversation timeline */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {activeTicket.thread.map((msg) => {
                  if (msg.senderRole === 'system') {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[11.5px] text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
                          {msg.message} · {formatDateTime(msg.at)}
                        </span>
                      </div>
                    );
                  }

                  const isAgent = msg.senderRole === 'agent';
                  return (
                    <motion.div
                      key={msg.id}
                      initial={sysReduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className={cn('flex flex-col', isAgent ? 'items-end' : 'items-start')}
                    >
                      <div
                        className={cn(
                          'max-w-[82%] rounded-[12px] px-3.5 py-2.5 text-[13.5px] leading-[20px] shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
                          isAgent
                            ? 'bg-[#EFF6FF] text-[#0F172A] dark:bg-blue-950/60 dark:text-slate-100'
                            : 'bg-white text-[#0F172A] dark:bg-slate-900 dark:text-slate-100',
                        )}
                      >
                        <div className="mb-1 flex items-center justify-between gap-4 text-[11.5px] text-[#64748B] dark:text-slate-400">
                          <span className="font-medium text-[#1E293B] dark:text-slate-200">
                            {msg.actor}
                          </span>
                          <span>{formatDateTime(msg.at)}</span>
                        </div>
                        <p className="whitespace-pre-wrap">{msg.message}</p>
                        {msg.attachmentName && (
                          <div className="mt-2 inline-flex items-center gap-1.5 rounded-[7px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[12px] text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            <Paperclip size={12} />
                            <span>{msg.attachmentName}</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {/* Private Internal Notes (strictly separated, never visible to customer) */}
                {activeTicket.meta.internalNotes.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#92400E] dark:text-amber-300">
                      <Lock size={12} />
                      <span>Internal administrator notes (hidden from customer)</span>
                    </div>
                    {activeTicket.meta.internalNotes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-[10px] border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 text-[13px] text-[#78350F] dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
                      >
                        <div className="mb-0.5 flex items-center justify-between text-[11.5px] opacity-80">
                          <span className="font-medium">{n.author}</span>
                          <span>{formatDateTime(n.at)}</span>
                        </div>
                        <p>{n.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sticky Unified Message Composer (Reply / Internal note toggle inside single composer) */}
              {canEdit && (
                <div className="border-t border-[#E2E8F0] bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div
                      role="tablist"
                      aria-label="Composer mode"
                      className="inline-flex rounded-[8px] bg-[#F1F5F9] p-0.5 dark:bg-slate-800"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={composerMode === 'reply'}
                        onClick={() => setComposerMode('reply')}
                        className={cn(
                          'inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium transition-colors cursor-pointer',
                          composerMode === 'reply'
                            ? 'bg-white text-[#1E3A8A] shadow-xs dark:bg-slate-900 dark:text-blue-300'
                            : 'text-[#64748B] hover:text-[#0F172A]',
                        )}
                      >
                        <MessageSquare size={12} /> Reply to user
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={composerMode === 'note'}
                        onClick={() => setComposerMode('note')}
                        className={cn(
                          'inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium transition-colors cursor-pointer',
                          composerMode === 'note'
                            ? 'bg-amber-100 text-[#92400E] shadow-xs dark:bg-amber-950/70 dark:text-amber-300'
                            : 'text-[#64748B] hover:text-[#0F172A]',
                        )}
                      >
                        <Lock size={12} /> Internal note
                      </button>
                    </div>

                    <div className="relative flex items-center gap-1.5">
                      {composerMode === 'reply' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setSavedReplyOpen((o) => !o)}
                            className="inline-flex h-7 items-center gap-1 rounded-[7px] border border-[#E2E8F0] px-2 text-[12px] font-medium text-[#475569] hover:bg-[#F6F7FA] cursor-pointer dark:border-slate-700 dark:text-slate-300"
                          >
                            <Sparkles size={12} /> Saved replies
                            <ChevronDown size={12} />
                          </button>
                          {savedReplyOpen && (
                            <div className="absolute bottom-8 right-0 z-40 w-64 rounded-[10px] border border-[#E2E8F0] bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:border-slate-700 dark:bg-slate-900">
                              {SAVED_REPLIES.map((sr) => (
                                <button
                                  key={sr.id}
                                  type="button"
                                  onClick={() => {
                                    setComposerText(sr.text);
                                    setSavedReplyOpen(false);
                                  }}
                                  className="block w-full rounded-[7px] px-2.5 py-2 text-left text-[12.5px] text-[#0F172A] hover:bg-[#EFF6FF] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                  {sr.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}

                      <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[7px] border border-[#E2E8F0] px-2 text-[12px] font-medium text-[#475569] hover:bg-[#F6F7FA] dark:border-slate-700 dark:text-slate-300">
                        <Paperclip size={12} />
                        <span>Attach</span>
                        <input
                          type="file"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setAttachmentName(f.name);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {attachmentName && (
                    <div className="mb-2 inline-flex items-center gap-2 rounded-[7px] bg-[#F1F5F9] px-2.5 py-1 text-[12px] text-[#334155]">
                      <Paperclip size={12} />
                      <span>{attachmentName}</span>
                      <button
                        type="button"
                        onClick={() => setAttachmentName(undefined)}
                        className="text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}

                  <div className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      value={composerText}
                      onChange={(e) => setComposerText(e.target.value)}
                      placeholder={
                        composerMode === 'reply'
                          ? `Reply to ${activeTicket.userName}...`
                          : 'Write a private internal note (never visible to the customer)...'
                      }
                      className={cn(
                        'min-h-[60px] flex-1 resize-none rounded-[10px] border p-2.5 text-[13.5px] focus:outline-none',
                        composerMode === 'note'
                          ? 'border-amber-200 bg-amber-50/40 focus:border-amber-400 dark:border-amber-900/60 dark:bg-amber-950/20'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] focus:border-[#1E3A8A] focus:bg-white dark:border-slate-700 dark:bg-slate-800',
                      )}
                    />
                    <Button
                      variant={composerMode === 'note' ? 'secondary' : 'primary'}
                      size="sm"
                      disabled={composerText.trim().length < 2}
                      onClick={handleComposerSubmit}
                      className="h-[36px] shrink-0 px-3.5 text-[13px] font-medium"
                    >
                      {composerMode === 'note' ? (
                        <>
                          <Lock size={13} className="mr-1.5" /> Save note
                        </>
                      ) : (
                        <>
                          <Send size={13} className="mr-1.5" /> Send reply
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* 3. RIGHT PANEL: Collapsible Customer & Ticket Information (280px) */}
        {infoPanelOpen && activeTicket && (
          <motion.aside
            initial={sysReduced ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.18 }}
            className="w-full shrink-0 overflow-y-auto border-t border-[#E2E8F0] bg-white p-4 lg:w-[280px] lg:border-l lg:border-t-0 dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Account Summary */}
            <div className="flex items-start gap-3 border-b border-[#F1F5F9] pb-3.5 dark:border-slate-800">
              <AdminAvatar
                src={activeTicket.accountSnapshot.avatarUrl}
                name={activeTicket.userName}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <Link
                  to={activeTicket.accountSnapshot.profileRoute}
                  className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#0F172A] hover:text-[#1E3A8A] dark:text-slate-100"
                >
                  <span className="truncate">{activeTicket.userName}</span>
                  <ExternalLink size={12} className="shrink-0 text-[#94A3B8]" />
                </Link>
                <p className="font-mono text-[11.5px] text-[#64748B]">
                  {activeTicket.accountSnapshot.accountId} ·{' '}
                  <span className="capitalize">{activeTicket.accountSnapshot.role}</span>
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <AdminStatusPill status={activeTicket.accountSnapshot.accountStatus} />
                  <AdminStatusPill status={activeTicket.accountSnapshot.verificationStatus} variant="kyc" />
                </div>
              </div>
            </div>

            {/* Direct Contact Info (RBAC Masked/Revealed) */}
            <div className="space-y-2 border-b border-[#F1F5F9] py-3 text-[12.5px] dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 text-[#475569] dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                  <Phone size={13} /> Mobile
                </span>
                <span className="font-medium tabular-nums">
                  {activeTicket.accountSnapshot.displayPhone}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#475569] dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                  <Mail size={13} /> Email
                </span>
                <span className="truncate font-medium">{activeTicket.accountSnapshot.displayEmail}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#475569] dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                  <Wallet size={13} /> Wallet
                </span>
                <span className="font-medium text-[#0F172A] tabular-nums dark:text-white">
                  {formatInr(activeTicket.accountSnapshot.walletBalanceMinor)}
                </span>
              </div>
            </div>

            {/* Raahi Issue Category Selector */}
            <div className="border-b border-[#F1F5F9] py-3 dark:border-slate-800">
              <label className="mb-1.5 block text-[11.5px] font-medium uppercase tracking-wider text-[#64748B]">
                Issue category
              </label>
              <select
                disabled={!canEdit}
                value={activeTicket.issueCategory}
                onChange={(e) => {
                  adminPortalService.updateSupportTicket(session, activeTicket.id, {
                    issueCategory: e.target.value as RaahiSupportCategory,
                  });
                  setTick((k) => k + 1);
                }}
                className="h-[34px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-2 text-[12.5px] font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {RAAHI_SUPPORT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Linked Moderation Report */}
            {activeTicket.linkedReport && (
              <div className="border-b border-[#F1F5F9] py-3 dark:border-slate-800">
                <p className="mb-1.5 text-[11.5px] font-medium uppercase tracking-wider text-[#64748B]">
                  Linked moderation case
                </p>
                <Link
                  to={`/admin/reports/${activeTicket.linkedReport.id}`}
                  className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[12.5px] hover:border-[#1E3A8A]/40 dark:border-slate-700 dark:bg-slate-800"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#0F172A] dark:text-slate-100">
                      {activeTicket.linkedReport.id}
                    </p>
                    <p className="truncate text-[11.5px] text-[#64748B]">
                      {activeTicket.linkedReport.reason}
                    </p>
                  </div>
                  <AdminStatusPill status={activeTicket.linkedReport.status} />
                </Link>
              </div>
            )}

            {/* Recent Paid Unlocks */}
            <div className="border-b border-[#F1F5F9] py-3 dark:border-slate-800">
              <p className="mb-2 text-[11.5px] font-medium uppercase tracking-wider text-[#64748B]">
                Recent paid unlocks ({activeTicket.recentUnlocks.length})
              </p>
              {activeTicket.recentUnlocks.length === 0 ? (
                <p className="text-[12px] text-[#94A3B8]">No unlock records.</p>
              ) : (
                <div className="space-y-1.5">
                  {activeTicket.recentUnlocks.map((u) => (
                    <Link
                      key={u.id}
                      to={`/admin/unlocks/${u.id}`}
                      className="flex items-center justify-between rounded-[7px] px-2 py-1.5 text-[12px] hover:bg-[#F6F7FA] dark:hover:bg-slate-800"
                    >
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium text-[#0F172A] dark:text-slate-200">
                        <KeyRound size={12} className="shrink-0 text-[#1E3A8A]" />
                        <span className="truncate">{u.listingTitle}</span>
                      </span>
                      <span className="shrink-0 text-[#64748B]">{formatDateShort(u.grantedAt)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Related Listings */}
            <div className="border-b border-[#F1F5F9] py-3 dark:border-slate-800">
              <p className="mb-2 text-[11.5px] font-medium uppercase tracking-wider text-[#64748B]">
                Related listings ({activeTicket.relatedListings.length})
              </p>
              {activeTicket.relatedListings.length === 0 ? (
                <p className="text-[12px] text-[#94A3B8]">No linked listings.</p>
              ) : (
                <div className="space-y-1.5">
                  {activeTicket.relatedListings.map((l) => (
                    <Link
                      key={l.id}
                      to={`/admin/listings/${l.id}`}
                      className="flex items-center justify-between gap-2 rounded-[7px] px-2 py-1.5 text-[12px] hover:bg-[#F6F7FA] dark:hover:bg-slate-800"
                    >
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[#0F172A] dark:text-slate-200">
                        <Layers size={12} className="shrink-0 text-[#64748B]" />
                        <span className="truncate">{l.title}</span>
                      </span>
                      <ExternalLink size={11} className="shrink-0 text-[#94A3B8]" />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Related Transactions */}
            <div className="border-b border-[#F1F5F9] py-3 dark:border-slate-800">
              <p className="mb-2 text-[11.5px] font-medium uppercase tracking-wider text-[#64748B]">
                Related transactions ({activeTicket.relatedTransactions.length})
              </p>
              {activeTicket.relatedTransactions.length === 0 ? (
                <p className="text-[12px] text-[#94A3B8]">No linked transactions.</p>
              ) : (
                <div className="space-y-1.5">
                  {activeTicket.relatedTransactions.map((tx) => (
                    <Link
                      key={tx.id}
                      to={`/admin/transactions/${tx.id}`}
                      className="flex items-center justify-between gap-2 rounded-[7px] px-2 py-1.5 text-[12px] hover:bg-[#F6F7FA] dark:hover:bg-slate-800"
                    >
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[#0F172A] dark:text-slate-200">
                        <IndianRupee size={12} className="shrink-0 text-[#15803D]" />
                        <span className="truncate font-mono">{tx.id}</span>
                      </span>
                      <span className="shrink-0 font-medium tabular-nums">
                        {formatInr(tx.amountMinor)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Previous Support Tickets */}
            <div className="pt-3">
              <p className="mb-2 text-[11.5px] font-medium uppercase tracking-wider text-[#64748B]">
                Previous tickets ({activeTicket.previousTickets.length})
              </p>
              {activeTicket.previousTickets.length === 0 ? (
                <p className="text-[12px] text-[#94A3B8]">First support inquiry.</p>
              ) : (
                <div className="space-y-1.5">
                  {activeTicket.previousTickets.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => selectConversation(pt.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-[7px] px-2 py-1.5 text-left text-[12px] hover:bg-[#F6F7FA] cursor-pointer dark:hover:bg-slate-800"
                    >
                      <span className="truncate text-[#1E3A8A] hover:underline dark:text-blue-400">
                        {pt.subject}
                      </span>
                      <AdminStatusPill status={pt.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </div>

      {/* Link Transaction Dialog */}
      {linkTxModalOpen && activeTicket && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[12px] bg-white p-5 shadow-xl dark:bg-slate-900">
            <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-slate-100">
              Link transaction to {activeTicket.id}
            </h3>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Attach an unlock fee, wallet recharge, or referral payout record to this ticket.
            </p>
            <select
              value={selectedTxToLink}
              onChange={(e) => setSelectedTxToLink(e.target.value)}
              className="mt-4 h-[36px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-800"
            >
              {(detailMeta?.availableTransactions ?? []).map((tx) => (
                <option key={tx.id} value={tx.id}>
                  {tx.id} · {tx.purpose.replace(/_/g, ' ')} · {formatInr(tx.amountMinor)}
                </option>
              ))}
            </select>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="tertiary" size="sm" onClick={() => setLinkTxModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={!selectedTxToLink}
                onClick={() => {
                  adminPortalService.updateSupportTicket(session, activeTicket.id, {
                    linkedTransactionId: selectedTxToLink,
                  });
                  setLinkTxModalOpen(false);
                  setFeedback(`Linked transaction ${selectedTxToLink}.`);
                  setTick((k) => k + 1);
                }}
              >
                Link record
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Refer Safety / Policy Issue to Moderation Report */}
      {escalateModalOpen && activeTicket && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[12px] bg-white p-5 shadow-xl dark:bg-slate-900">
            <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-slate-100">
              Refer issue to Reports &amp; Moderation
            </h3>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Creates a linked investigation report without duplicating records. Support resolution
              remains independent.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[12.5px] font-medium">Report category</label>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value as RaahiReportCategory)}
                  className="h-[36px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] px-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-800"
                >
                  {RAAHI_REPORT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12.5px] font-medium">Investigation summary</label>
                <textarea
                  rows={3}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F6F7FA] p-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="tertiary" size="sm" onClick={() => setEscalateModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={reportReason.trim().length < 5}
                onClick={() => {
                  const targetType: Report['targetType'] = activeTicket.meta.linkedListingId
                    ? 'listing'
                    : 'user';
                  const repId = adminPortalService.escalateSupportTicketToModeration(
                    session,
                    activeTicket.id,
                    {
                      targetType,
                      targetId:
                        activeTicket.meta.linkedListingId ??
                        activeTicket.meta.linkedProviderId ??
                        activeTicket.userId,
                      targetLabel: activeTicket.subject,
                      reportCategory,
                      reason: reportReason,
                      priority: 'high',
                    },
                  );
                  setEscalateModalOpen(false);
                  setFeedback(`Created linked report ${repId}.`);
                  setTick((k) => k + 1);
                }}
              >
                Create moderation case
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminSupportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const [tick, setTick] = useState(0);
  const [reply, setReply] = useState('');

  const detail = useMemo(() => {
    void tick;
    if (!id) return { error: 'Missing ticket ID.' };
    try {
      return { data: adminPortalService.getSupportTicketDetail(session, id) };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Ticket not found.' };
    }
  }, [session, id, tick]);

  if (detail.error || !detail.data) {
    return (
      <div className="space-y-4">
        <AdminBreadcrumb
          backTo="/admin-portal/support"
          backLabel="Support & Disputes"
          items={[{ label: 'Support & Disputes', to: '/admin-portal/support' }, { label: 'Ticket' }]}
        />
        <AdminErrorState message={detail.error ?? 'Ticket could not be loaded.'} />
      </div>
    );
  }

  const { ticket, canEdit } = detail.data;

  return (
    <div className="space-y-5">
      <AdminBreadcrumb
        backTo="/admin-portal/support"
        backLabel="Support & Disputes"
        items={[
          { label: 'Support & Disputes', to: '/admin-portal/support' },
          { label: ticket.id },
        ]}
      />

      <AdminSectionCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AdminAvatar src={ticket.accountSnapshot.avatarUrl} name={ticket.userName} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[22px] font-semibold text-[#0F172A] dark:text-slate-100">
                  {ticket.subject}
                </h1>
                <AdminStatusPill status={ticket.meta.status} />
                <AdminStatusPill status={ticket.meta.priority} />
              </div>
              <p className="mt-1 text-[13px] text-[#64748B]">
                <Link to={ticket.accountSnapshot.profileRoute} className="text-[#1E3A8A] hover:underline">
                  {ticket.userName}
                </Link>{' '}
                · {ticket.id} · {ticket.issueCategory} · {formatDateTime(ticket.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {ticket.linkedReport && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/admin/reports/${ticket.linkedReport!.id}`)}
              >
                View linked report ({ticket.linkedReport.id})
              </Button>
            )}
            {canEdit && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  adminPortalService.updateSupportTicket(session, ticket.id, {
                    status: ticket.meta.status === 'resolved' ? 'open' : 'resolved',
                  });
                  setTick((k) => k + 1);
                }}
              >
                {ticket.meta.status === 'resolved' ? 'Reopen' : 'Resolve'}
              </Button>
            )}
          </div>
        </div>
      </AdminSectionCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <AdminSectionCard className="lg:col-span-8" title="Conversation thread">
          <div className="space-y-3">
            {ticket.thread.map((m) => (
              <div
                key={m.id}
                className={cn(
                  'rounded-[10px] p-3.5 text-[13.5px]',
                  m.senderRole === 'agent'
                    ? 'bg-[#EFF6FF] dark:bg-blue-950/40'
                    : m.senderRole === 'system'
                      ? 'bg-[#F1F5F9] text-[#64748B] dark:bg-slate-800'
                      : 'bg-[#F6F7FA] dark:bg-slate-800/70',
                )}
              >
                <div className="mb-1 flex justify-between text-[12px] text-[#64748B]">
                  <span className="font-medium text-[#0F172A] dark:text-slate-100">{m.actor}</span>
                  <span>{formatDateTime(m.at)}</span>
                </div>
                <p>{m.message}</p>
              </div>
            ))}
          </div>
          {canEdit && (
            <div className="mt-4 flex gap-2 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Write reply…"
                className="h-[36px] flex-1 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
              />
              <Button
                variant="primary"
                size="sm"
                className="h-[36px]"
                disabled={reply.trim().length < 2}
                onClick={() => {
                  adminPortalService.sendSupportReply(session, ticket.id, reply);
                  setReply('');
                  setTick((k) => k + 1);
                }}
              >
                Send reply
              </Button>
            </div>
          )}
        </AdminSectionCard>

        <AdminSectionCard className="lg:col-span-4" title="Ticket timeline">
          <div className="space-y-2.5 text-[13px]">
            {ticket.meta.activityLog.length === 0 ? (
              <p className="text-[#64748B]">No events logged yet.</p>
            ) : (
              ticket.meta.activityLog.map((ev) => (
                <div key={ev.id} className="border-b border-[#F1F5F9] pb-2 last:border-b-0 dark:border-slate-800">
                  <p className="font-medium text-[#0F172A] dark:text-slate-100">{ev.note}</p>
                  <p className="text-[11.5px] text-[#64748B]">
                    {ev.actor} · {formatDateTime(ev.at)}
                  </p>
                </div>
              ))
            )}
          </div>
        </AdminSectionCard>
      </div>
    </div>
  );
}

// Keep unused icon reference check clean if needed
export type SupportWorkspaceExportTypes = SupportTicketStatus;
