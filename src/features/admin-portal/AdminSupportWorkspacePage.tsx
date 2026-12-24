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
  AdminModerationDialog,
  AdminSectionCard,
  formatDateShort,
  formatDateTime,
  formatInr,
  useAdminRole,
} from './AdminSharedComponents';

type OwnershipScope = 'all' | 'mine' | 'unassigned';
type StatusFilter = 'all' | 'open' | 'waiting' | 'in_progress' | 'resolved';

function formatMessageForDisplay(raw: string): string {
  return raw
    .replace(/^(\[(?:prototype|demo|mock|system|auto|internal)\]\s*)+/i, '')
    .replace(/^(?:prototype\s*note|mock\s*event|preview\s*ticket)\s*:\s*/i, '')
    .trim();
}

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
  const [ownershipScope, setOwnershipScope] = useState<OwnershipScope>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<'all' | SupportPriority>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | RaahiSupportCategory>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [infoPanelOpen, setInfoPanelOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1440 : true,
  );
  const [showMoreProfileHistory, setShowMoreProfileHistory] = useState(false);
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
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
      if (ownershipScope === 'mine' && t.meta.assignedTo !== session?.name) return false;
      if (
        ownershipScope === 'unassigned' &&
        t.meta.assignedTo &&
        t.meta.assignedTo !== 'Unassigned'
      ) {
        return false;
      }
      if (statusFilter !== 'all' && t.meta.status !== statusFilter) return false;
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
  }, [tickets, ownershipScope, statusFilter, session?.name, priorityFilter, categoryFilter, query]);

  const activeTicket =
    filtered.find((t) => t.id === (selectedId ?? '')) ?? filtered[0] ?? null;

  const activeFilterCount =
    (ownershipScope !== 'all' ? 1 : 0) +
    (priorityFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0);

  const agents = detailMeta?.agents ?? [];

  const groupedMessages = useMemo(() => {
    if (!activeTicket) return [];
    const groups: Array<{ dateLabel: string; messages: typeof activeTicket.thread }> = [];
    for (const msg of activeTicket.thread) {
      const dateLabel = formatDateShort(msg.at);
      const last = groups[groups.length - 1];
      if (last && last.dateLabel === dateLabel) {
        last.messages.push(msg);
      } else {
        groups.push({ dateLabel, messages: [msg] });
      }
    }
    return groups;
  }, [activeTicket]);

  const selectConversation = (id: string) => {
    setSelectedId(id);
    setActionsMenuOpen(false);
    setSavedReplyOpen(false);
    setShowMoreProfileHistory(false);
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
      setFeedback('Reply sent.');
    } else {
      adminPortalService.updateSupportTicket(session, activeTicket.id, {
        note: composerText,
      });
      setFeedback('Internal note saved.');
    }
    setComposerText('');
    setAttachmentName(undefined);
    setTick((k) => k + 1);
  };

  return (
    <div className="w-full space-y-3">
      {/* Minimal Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold leading-[28px] tracking-[-0.015em] text-[#0F172A] dark:text-slate-50">
          Support &amp; Disputes
        </h1>

        <div className="flex items-center gap-2">
          {feedback && (
            <span className="inline-flex h-[32px] items-center gap-1.5 rounded-[6px] bg-[#ECFDF5] px-2.5 text-[12px] font-medium text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 size={13.5} />
              {feedback}
            </span>
          )}
          <button
            type="button"
            onClick={() => setInfoPanelOpen((o) => !o)}
            className="inline-flex h-[34px] items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {infoPanelOpen ? <PanelRightClose size={14.5} /> : <PanelRightOpen size={14.5} />}
            <span>{infoPanelOpen ? 'Hide info' : 'Customer info'}</span>
          </button>
        </div>
      </div>

      {/* Three-panel inbox fitted inside viewport below global header */}
      <div className="flex min-h-[520px] flex-col overflow-hidden rounded-[8px] bg-white shadow-[0_1px_6px_rgba(15,23,42,0.05)] lg:h-[calc(100dvh-152px)] lg:flex-row dark:bg-slate-900">
        {/* 1. LEFT PANEL: Fixed-width Ticket Inbox */}
        <aside className="flex min-h-0 w-full shrink-0 flex-col border-b border-[#E2E8F0] lg:w-[292px] xl:w-[304px] lg:border-b-0 lg:border-r dark:border-slate-800">
          <div className="space-y-2 border-b border-[#E2E8F0] p-3 dark:border-slate-800">
            <div className="relative">
              <Search
                size={14.5}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tickets..."
                className="h-[34px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] pl-8 pr-7 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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

            <div className="flex items-center gap-2">
              <select
                aria-label="Ticket status filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="h-[34px] min-w-0 flex-1 rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="waiting">Waiting</option>
                <option value="resolved">Resolved</option>
              </select>

              {/* Single consolidated filter popover for ownership, priority & category */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Filter tickets"
                  onClick={() => setFiltersOpen((o) => !o)}
                  className={cn(
                    'inline-flex h-[34px] items-center gap-1 rounded-[6px] border px-2.5 text-[12.5px] font-medium transition-colors cursor-pointer',
                    activeFilterCount > 0 || filtersOpen
                      ? 'border-[#1E3A8A]/40 bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
                  )}
                >
                  <SlidersHorizontal size={13.5} />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="tabular-nums text-[11px]">({activeFilterCount})</span>
                  )}
                </button>

                {filtersOpen && (
                  <div className="absolute right-0 z-40 mt-1.5 w-64 space-y-3 rounded-[8px] border border-[#E2E8F0] bg-white p-3.5 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:border-slate-700 dark:bg-slate-900">
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-[#64748B]">
                        Ownership
                      </label>
                      <select
                        value={ownershipScope}
                        onChange={(e) => setOwnershipScope(e.target.value as OwnershipScope)}
                        className="h-[34px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2 text-[12.5px] dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="all">All assignees</option>
                        <option value="mine">Assigned to me</option>
                        <option value="unassigned">Unassigned</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-[#64748B]">
                        Priority
                      </label>
                      <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
                        className="h-[34px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2 text-[12.5px] dark:border-slate-700 dark:bg-slate-800"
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
                        Category
                      </label>
                      <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
                        className="h-[34px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2 text-[12.5px] dark:border-slate-700 dark:bg-slate-800"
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
                          setOwnershipScope('all');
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
          </div>

          {/* Compact Ticket List */}
          <div className="min-h-0 flex-1 divide-y divide-[#F1F5F9] overflow-y-auto dark:divide-slate-800">
            {filtered.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-[13px] font-medium text-[#0F172A] dark:text-slate-100">
                  No tickets match
                </p>
                <p className="mt-1 text-[12px] text-[#64748B]">
                  Adjust status or search filters.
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
                      'w-full px-3.5 py-2.5 text-left transition-colors duration-150 cursor-pointer',
                      isSelected
                        ? 'bg-[#EFF6FF] dark:bg-blue-950/35'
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
                          <span className="shrink-0 text-[11px] tabular-nums text-[#64748B]">
                            {formatInboxTime(t.lastMessageAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[12.5px] font-medium text-[#334155] dark:text-slate-200">
                          {t.subject}
                        </p>
                        <div className="mt-1 flex items-center">
                          <AdminStatusPill status={t.meta.status} />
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
        <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#F8FAFC]/60 dark:bg-slate-950/30">
          {!activeTicket ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <AdminEmptyState
                title="Select a conversation"
                description="Pick a support ticket to respond or review account context."
              />
            </div>
          ) : (
            <>
              {/* Fixed Conversation Header */}
              <div className="shrink-0 space-y-2 border-b border-[#E2E8F0] bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-medium text-[#64748B]">
                      {activeTicket.id}
                    </span>
                    <AdminStatusPill status={activeTicket.meta.status} />
                    {activeTicket.meta.escalated && (
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#DC2626]">
                        <AlertTriangle size={12.5} /> Escalated
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 text-[15px] font-semibold leading-snug text-[#101828] dark:text-slate-100">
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
                        className="h-[34px] min-w-[148px] rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] font-medium text-[#101828] focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                        className="h-[34px] rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] font-medium capitalize text-[#101828] focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                          className="h-[34px] min-h-0 rounded-[6px]"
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
                          className="h-[34px] min-h-0 rounded-[6px]"
                          onClick={() => setResolveDialogOpen(true)}
                        >
                          <CheckCircle2 size={13} className="mr-1" /> Resolve
                        </Button>
                      ))}

                    {/* Compact Three-dot Menu for secondary actions */}
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="More ticket actions"
                        onClick={() => setActionsMenuOpen((o) => !o)}
                        className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[6px] border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <MoreHorizontal size={16} />
                      </button>

                      {actionsMenuOpen && (
                        <div className="absolute right-0 z-40 mt-1.5 w-60 rounded-[8px] border border-[#E2E8F0] bg-white p-1.5 shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:border-slate-700 dark:bg-slate-900">
                          <button
                            type="button"
                            onClick={() => {
                              setActionsMenuOpen(false);
                              navigate(`/admin/support/${activeTicket.id}`);
                            }}
                            className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Maximize2 size={14} className="text-[#64748B]" /> Open full ticket view
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionsMenuOpen(false);
                              setShowActivityDrawer((s) => !s);
                            }}
                            className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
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
                                className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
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
                                className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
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
                                className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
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
                              className="mt-1 flex w-full items-center gap-2 rounded-[6px] border-t border-[#F1F5F9] px-2.5 py-2 pt-2.5 text-left text-[13px] text-[#DC2626] hover:bg-rose-50 cursor-pointer dark:border-slate-800 dark:text-rose-400"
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
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50/70 px-4 py-2 text-[12.5px] text-[#15803D] dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 size={14} /> Ticket resolved.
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
                      Reopen
                    </button>
                  )}
                </div>
              )}

              {/* Activity Timeline Strip (toggleable) */}
              {showActivityDrawer && (
                <div className="shrink-0 border-b border-[#E2E8F0] bg-white px-4 py-3 text-[12.5px] dark:border-slate-800 dark:bg-slate-900">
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
                  <div className="max-h-28 space-y-1.5 overflow-y-auto">
                    {activeTicket.meta.activityLog.length === 0 ? (
                      <p className="text-[#64748B]">No ticket events recorded yet.</p>
                    ) : (
                      activeTicket.meta.activityLog.map((ev) => (
                        <div key={ev.id} className="flex items-center justify-between gap-2 text-[#475569] dark:text-slate-300">
                          <span className="truncate">
                            <span className="font-medium text-[#0F172A] dark:text-white">{ev.actor}</span>{' '}
                            · {ev.note}
                          </span>
                          <span className="shrink-0 text-[11px] tabular-nums text-[#94A3B8]">
                            {formatDateTime(ev.at)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Independently scrollable conversation timeline grouped by date */}
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                {groupedMessages.map((grp) => (
                  <div key={grp.dateLabel} className="space-y-3">
                    <div className="flex items-center justify-center">
                      <span className="rounded-[6px] bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
                        {grp.dateLabel}
                      </span>
                    </div>

                    {grp.messages.map((msg) => {
                      const cleanText = formatMessageForDisplay(msg.message);
                      if (msg.senderRole === 'system') {
                        return (
                          <div key={msg.id} className="flex justify-center">
                            <span className="rounded-[6px] bg-[#F1F5F9] px-3 py-1 text-[11.5px] text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
                              {cleanText} ·{' '}
                              {new Date(msg.at).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        );
                      }

                      const isAgent = msg.senderRole === 'agent';
                      return (
                        <motion.div
                          key={msg.id}
                          initial={sysReduced ? false : { opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.16 }}
                          className={cn('flex flex-col', isAgent ? 'items-end' : 'items-start')}
                        >
                          <div
                            className={cn(
                              'max-w-[82%] rounded-[8px] px-3.5 py-2.5 text-[13.5px] leading-[20px] shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
                              isAgent
                                ? 'bg-[#EFF6FF] text-[#0F172A] dark:bg-blue-950/60 dark:text-slate-100'
                                : 'bg-white text-[#0F172A] dark:bg-slate-900 dark:text-slate-100',
                            )}
                          >
                            <div className="mb-1 flex items-center justify-between gap-4 text-[11.5px] text-[#64748B] dark:text-slate-400">
                              <span className="font-medium text-[#1E293B] dark:text-slate-200">
                                {msg.actor}
                              </span>
                              <time dateTime={msg.at} title={formatDateTime(msg.at)} className="tabular-nums">
                                {new Date(msg.at).toLocaleTimeString('en-IN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </time>
                            </div>
                            <p className="whitespace-pre-wrap">{cleanText}</p>
                            {msg.attachmentName && (
                              <div className="mt-2 inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[12px] text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                <Paperclip size={12} />
                                <span>{msg.attachmentName}</span>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                ))}

                {/* Private Internal Notes (strictly separated, never visible to customer) */}
                {activeTicket.meta.internalNotes.length > 0 && (
                  <div className="space-y-2 border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#92400E] dark:text-amber-300">
                      <Lock size={12} />
                      <span>Private internal notes</span>
                    </div>
                    {activeTicket.meta.internalNotes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-[8px] border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 text-[13px] text-[#78350F] dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
                      >
                        <div className="mb-0.5 flex items-center justify-between text-[11.5px] opacity-80">
                          <span className="font-medium">{n.author}</span>
                          <span className="tabular-nums">{formatDateTime(n.at)}</span>
                        </div>
                        <p>{formatMessageForDisplay(n.text)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sticky Unified Message Composer */}
              {canEdit && (
                <div className="shrink-0 border-t border-[#E2E8F0] bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div
                      role="tablist"
                      aria-label="Composer mode"
                      className="inline-flex rounded-[6px] bg-[#F1F5F9] p-0.5 dark:bg-slate-800"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={composerMode === 'reply'}
                        onClick={() => setComposerMode('reply')}
                        className={cn(
                          'inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2.5 text-[12px] font-medium transition-colors cursor-pointer',
                          composerMode === 'reply'
                            ? 'bg-white text-[#1E3A8A] shadow-xs dark:bg-slate-900 dark:text-blue-300'
                            : 'text-[#64748B] hover:text-[#0F172A]',
                        )}
                      >
                        <MessageSquare size={12} /> Reply
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={composerMode === 'note'}
                        onClick={() => setComposerMode('note')}
                        className={cn(
                          'inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2.5 text-[12px] font-medium transition-colors cursor-pointer',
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
                            className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#E2E8F0] px-2 text-[12px] font-medium text-[#475569] hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:text-slate-300"
                          >
                            <Sparkles size={12} /> Saved replies
                            <ChevronDown size={12} />
                          </button>
                          {savedReplyOpen && (
                            <div className="absolute bottom-8 right-0 z-40 w-64 rounded-[8px] border border-[#E2E8F0] bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:border-slate-700 dark:bg-slate-900">
                              {SAVED_REPLIES.map((sr) => (
                                <button
                                  key={sr.id}
                                  type="button"
                                  onClick={() => {
                                    setComposerText(sr.text);
                                    setSavedReplyOpen(false);
                                  }}
                                  className="block w-full rounded-[6px] px-2.5 py-2 text-left text-[12.5px] text-[#0F172A] hover:bg-[#EFF6FF] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                  {sr.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}

                      <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[6px] border border-[#E2E8F0] px-2 text-[12px] font-medium text-[#475569] hover:bg-[#F8FAFC] dark:border-slate-700 dark:text-slate-300">
                        <Paperclip size={12} />
                        <span className="sr-only sm:not-sr-only">Attach</span>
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

                  {composerMode === 'note' && (
                    <p className="mb-1.5 text-[11.5px] font-medium text-[#92400E] dark:text-amber-300">
                      Private internal note — not shared with the customer.
                    </p>
                  )}

                  {attachmentName && (
                    <div className="mb-2 inline-flex items-center gap-2 rounded-[6px] bg-[#F1F5F9] px-2.5 py-1 text-[12px] text-[#334155]">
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
                          : 'Add private internal note...'
                      }
                      className={cn(
                        'min-h-[54px] flex-1 resize-none rounded-[6px] border p-2 text-[13.5px] focus:outline-none',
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
                      className="h-[34px] min-h-0 shrink-0 rounded-[6px] px-3.5 text-[13px] font-medium"
                    >
                      {composerMode === 'note' ? (
                        <>
                          <Lock size={13} className="mr-1.5" /> Save note
                        </>
                      ) : (
                        <>
                          <Send size={13} className="mr-1.5" /> Send
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* 3. RIGHT PANEL: Collapsible Concise Customer & Ticket Context */}
        {infoPanelOpen && activeTicket && (
          <motion.aside
            initial={sysReduced ? false : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.16 }}
            className="min-h-0 w-full shrink-0 overflow-y-auto border-t border-[#E2E8F0] bg-white p-4 lg:w-[276px] lg:border-l lg:border-t-0 dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Customer Summary & View Profile */}
            <div className="space-y-3 border-b border-[#F1F5F9] pb-3.5 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <AdminAvatar
                  src={activeTicket.accountSnapshot.avatarUrl}
                  name={activeTicket.userName}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-[#0F172A] dark:text-slate-100">
                    {activeTicket.userName}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <AdminStatusPill status={activeTicket.accountSnapshot.accountStatus} />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-[12.5px]">
                <div className="flex items-center justify-between gap-2 text-[#475569] dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <Phone size={12.5} /> Mobile
                  </span>
                  <span className="font-medium tabular-nums">
                    {activeTicket.accountSnapshot.displayPhone}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[#475569] dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                    <Mail size={12.5} /> Email
                  </span>
                  <span className="truncate font-medium">
                    {activeTicket.accountSnapshot.displayEmail}
                  </span>
                </div>
              </div>

              <Link
                to={activeTicket.accountSnapshot.profileRoute}
                className="inline-flex h-[34px] w-full items-center justify-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <span>View profile</span>
                <ExternalLink size={12.5} />
              </Link>
            </div>

            {/* Issue Category */}
            <div className="border-b border-[#F1F5F9] py-3 dark:border-slate-800">
              <label className="mb-1.5 block text-[12px] font-medium text-[#64748B]">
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
                className="h-[34px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2 text-[12.5px] font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {RAAHI_SUPPORT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Relevant Linked Transaction / Unlock */}
            <div className="border-b border-[#F1F5F9] py-3 dark:border-slate-800">
              <p className="mb-2 text-[12px] font-medium text-[#64748B]">
                Relevant transaction / unlock
              </p>
              {activeTicket.relatedTransactions[0] ? (
                <Link
                  to={`/admin/transactions/${activeTicket.relatedTransactions[0].id}`}
                  className="flex items-center justify-between gap-2 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-[12.5px] hover:border-[#1E3A8A]/40 dark:border-slate-700 dark:bg-slate-800"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium text-[#0F172A] dark:text-slate-100">
                    <IndianRupee size={12.5} className="shrink-0 text-[#15803D]" />
                    <span className="truncate font-mono">
                      {activeTicket.relatedTransactions[0].id}
                    </span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatInr(activeTicket.relatedTransactions[0].amountMinor)}
                  </span>
                </Link>
              ) : activeTicket.recentUnlocks[0] ? (
                <Link
                  to={`/admin/unlocks/${activeTicket.recentUnlocks[0].id}`}
                  className="flex items-center justify-between gap-2 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-[12.5px] hover:border-[#1E3A8A]/40 dark:border-slate-700 dark:bg-slate-800"
                >
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium text-[#0F172A] dark:text-slate-100">
                    <KeyRound size={12.5} className="shrink-0 text-[#1E3A8A]" />
                    <span className="truncate">{activeTicket.recentUnlocks[0].listingTitle}</span>
                  </span>
                  <span className="shrink-0 text-[#64748B]">
                    {formatDateShort(activeTicket.recentUnlocks[0].grantedAt)}
                  </span>
                </Link>
              ) : (
                <p className="text-[12.5px] text-[#94A3B8]">No linked record.</p>
              )}
            </div>

            {/* Linked Moderation Case (when available) */}
            {activeTicket.linkedReport && (
              <div className="border-b border-[#F1F5F9] py-3 dark:border-slate-800">
                <p className="mb-1.5 text-[12px] font-medium text-[#64748B]">
                  Linked moderation case
                </p>
                <Link
                  to={`/admin/reports/${activeTicket.linkedReport.id}`}
                  className="flex items-center justify-between rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[12.5px] hover:border-[#1E3A8A]/40 dark:border-slate-700 dark:bg-slate-800"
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

            {/* Expandable Secondary Account History (kept out of primary view) */}
            <div className="pt-3">
              <button
                type="button"
                onClick={() => setShowMoreProfileHistory((v) => !v)}
                className="flex w-full items-center justify-between text-[12.5px] font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer dark:text-slate-300"
              >
                <span>Account history &amp; wallet</span>
                <ChevronDown
                  size={14}
                  className={cn(
                    'transition-transform duration-150',
                    showMoreProfileHistory && 'rotate-180',
                  )}
                />
              </button>

              {showMoreProfileHistory && (
                <div className="mt-3 space-y-3 text-[12px]">
                  <div className="flex items-center justify-between text-[#475569] dark:text-slate-300">
                    <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                      <Wallet size={12.5} /> Wallet balance
                    </span>
                    <span className="font-medium tabular-nums text-[#0F172A] dark:text-white">
                      {formatInr(activeTicket.accountSnapshot.walletBalanceMinor)}
                    </span>
                  </div>

                  {activeTicket.recentUnlocks.length > 0 && (
                    <div>
                      <p className="mb-1 text-[#64748B]">
                        Past unlocks ({activeTicket.recentUnlocks.length})
                      </p>
                      <div className="space-y-1">
                        {activeTicket.recentUnlocks.map((u) => (
                          <Link
                            key={u.id}
                            to={`/admin/unlocks/${u.id}`}
                            className="flex items-center justify-between gap-2 text-[#1E3A8A] hover:underline dark:text-blue-400"
                          >
                            <span className="truncate">{u.listingTitle}</span>
                            <span className="shrink-0 text-[#64748B]">
                              {formatDateShort(u.grantedAt)}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTicket.previousTickets.length > 0 && (
                    <div>
                      <p className="mb-1 text-[#64748B]">
                        Previous tickets ({activeTicket.previousTickets.length})
                      </p>
                      <div className="space-y-1">
                        {activeTicket.previousTickets.map((pt) => (
                          <button
                            key={pt.id}
                            type="button"
                            onClick={() => selectConversation(pt.id)}
                            className="flex w-full items-center justify-between gap-2 text-left text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
                          >
                            <span className="truncate">{pt.subject}</span>
                            <AdminStatusPill status={pt.status} />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </div>

      {/* Resolution Confirmation Modal */}
      {activeTicket && (
        <AdminModerationDialog
          open={resolveDialogOpen}
          onOpenChange={setResolveDialogOpen}
          title="Resolve support ticket"
          affectedEntity={`${activeTicket.id} · ${activeTicket.subject}`}
          description="Marks this support ticket resolved and logs an audit entry. The ticket can still be reopened if the member responds."
          confirmLabel="Mark resolved"
          tone="primary"
          requireReason={false}
          showReasonInput
          reasonLabel="Resolution summary (optional)"
          reasonPlaceholder="Add brief closing summary for internal records..."
          onConfirm={async ({ reason }) => {
            adminPortalService.updateSupportTicket(session, activeTicket.id, {
              status: 'resolved' as SupportTicketStatus,
              ...(reason ? { note: `Resolved: ${reason}` } : {}),
            });
            setFeedback('Ticket marked resolved.');
            setTick((k) => k + 1);
          }}
        />
      )}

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
