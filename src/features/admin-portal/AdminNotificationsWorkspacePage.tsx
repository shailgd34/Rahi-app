import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  CalendarClock,
  CheckCircle2,
  CircleMinus,
  Eye,
  Gift,
  KeyRound,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore, usePersistedAdminTab } from './useAdminAuthStore';
import {
  adminPortalService,
  type AdminNotificationCampaign,
  type AdminNotificationTemplate,
} from './adminPortalService';
import {
  AdminDataTable,
  AdminEmptyState,
  AdminSkeletonBlock,
  AdminStatusPill,
  usePersistedFilters,
  type AdminColumn,
} from './AdminPrimitives';
import {
  AdminModerationDialog,
  AdminSectionCard,
  AdminTabPanelContainer,
  AdminThreeDotMenu,
  formatDateShort,
  formatDateTime,
  useAdminRole,
} from './AdminSharedComponents';

type NotificationsTab = 'history' | 'scheduled' | 'templates';

const AUDIENCE_LABELS: Record<string, string> = {
  all: 'All users & providers',
  all_customers: 'All customers',
  customers: 'All customers',
  all_providers: 'All service providers',
  providers: 'All service providers',
  food_providers: 'Food providers',
  food: 'Food providers',
  ride_providers: 'Ride providers',
  ride: 'Ride providers',
  stay_providers: 'Stay providers',
  stay: 'Stay providers',
  specific_customers: 'Specific customer',
  specific_providers: 'Specific provider',
  location: 'Location-based audience',
  verification: 'Verification-based audience',
  selected: 'Specific accounts',
};

const CHANNEL_LABELS: Record<string, string> = {
  in_app: 'In-app feed',
  push_gateway_pending: 'Push (Gateway required)',
  sms_gateway_pending: 'SMS (Gateway required)',
};

const DESTINATION_OPTIONS = [
  { value: '/app/food', label: 'Customer Food Discovery (/app/food)' },
  { value: '/app/ride', label: 'Customer Ride Discovery (/app/ride)' },
  { value: '/app/stay', label: 'Customer Stay Discovery (/app/stay)' },
  { value: '/app/wallet', label: 'Customer Wallet (/app/wallet)' },
  { value: '/app/account/refer', label: 'Refer & Earn (/app/account/refer)' },
  { value: '/provider/services', label: 'Provider Services (/provider/services)' },
  { value: '/provider/account/documents', label: 'Provider KYC Documents (/provider/account/documents)' },
  { value: '/app/notifications', label: 'Notification Center (/app/notifications)' },
];

const CARD_SURFACE =
  'rounded-[8px] bg-white shadow-[0_1px_6px_rgba(15,23,42,0.04)] dark:bg-slate-900';

function getTemplateVisuals(tpl: AdminNotificationTemplate): {
  Icon: LucideIcon;
  iconTone: string;
  bgTone: string;
  statusLabel?: string;
} {
  switch (tpl.id) {
    case 'tpl-listing-approved':
      return {
        Icon: CheckCircle2,
        iconTone: 'text-[#16A34A] dark:text-emerald-400',
        bgTone: 'bg-[#ECFDF5] dark:bg-emerald-950/50',
        statusLabel: 'Active',
      };
    case 'tpl-listing-rejected':
      return {
        Icon: CircleMinus,
        iconTone: 'text-[#DC2626] dark:text-rose-400',
        bgTone: 'bg-[#FEF2F2] dark:bg-rose-950/50',
        statusLabel: 'Active',
      };
    case 'tpl-kyc-verified':
      return {
        Icon: ShieldCheck,
        iconTone: 'text-[#16A34A] dark:text-emerald-400',
        bgTone: 'bg-[#ECFDF5] dark:bg-emerald-950/50',
        statusLabel: 'Active',
      };
    case 'tpl-kyc-pending':
      return {
        Icon: ShieldAlert,
        iconTone: 'text-[#D97706] dark:text-amber-400',
        bgTone: 'bg-[#FFFBEB] dark:bg-amber-950/50',
        statusLabel: 'Active',
      };
    case 'tpl-unlock-success':
      return {
        Icon: KeyRound,
        iconTone: 'text-[#1E3A8A] dark:text-blue-400',
        bgTone: 'bg-[#EFF6FF] dark:bg-blue-950/50',
        statusLabel: 'Active',
      };
    case 'tpl-wallet-credited':
      return {
        Icon: Wallet,
        iconTone: 'text-[#16A34A] dark:text-emerald-400',
        bgTone: 'bg-[#ECFDF5] dark:bg-emerald-950/50',
        statusLabel: 'Active',
      };
    case 'tpl-referral-reward':
      return {
        Icon: Gift,
        iconTone: 'text-[#7C3AED] dark:text-purple-400',
        bgTone: 'bg-[#F5F3FF] dark:bg-purple-950/50',
        statusLabel: 'Active',
      };
    case 'tpl-support-reply':
      return {
        Icon: MessageSquare,
        iconTone: 'text-[#0284C7] dark:text-sky-400',
        bgTone: 'bg-[#F0F9FF] dark:bg-sky-950/50',
        statusLabel: 'Active',
      };
    case 'tpl-security-alert':
      return {
        Icon: ShieldAlert,
        iconTone: 'text-[#D97706] dark:text-amber-400',
        bgTone: 'bg-[#FFFBEB] dark:bg-amber-950/50',
      };
    default:
      return {
        Icon: Sparkles,
        iconTone: 'text-[#1E3A8A] dark:text-blue-400',
        bgTone: 'bg-[#EFF6FF] dark:bg-blue-950/50',
      };
  }
}

function TemplatesSkeleton() {
  return (
    <div
      className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12"
      aria-busy="true"
      aria-label="Loading notification templates"
    >
      <div className="space-y-4 lg:col-span-7">
        <div className={cn(CARD_SURFACE, 'p-4')}>
          <AdminSkeletonBlock className="mb-3 h-5 w-48 rounded-[4px]" />
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <AdminSkeletonBlock key={i} className="h-[60px] w-full rounded-[6px]" />
            ))}
          </div>
        </div>
      </div>
      <div className={cn(CARD_SURFACE, 'p-4 lg:col-span-5')}>
        <AdminSkeletonBlock className="mb-3 h-5 w-40 rounded-[4px]" />
        <AdminSkeletonBlock className="mb-3 h-24 w-full rounded-[6px]" />
        <AdminSkeletonBlock className="h-36 w-full rounded-[8px]" />
      </div>
    </div>
  );
}

export function AdminNotificationsPage({
  initialCompose = false,
}: {
  initialCompose?: boolean;
}) {
  const navigate = useNavigate();
  const session = useAdminAuthStore((s) => s.session);
  const role = useAdminRole();
  const sysReduced = useReducedMotion();
  const canCreate = hasAdminPermission(role, 'notifications', 'create');
  const canEdit = hasAdminPermission(role, 'notifications', 'edit');

  const [tick, setTick] = useState(0);
  const [composeMode, setComposeMode] = useState(initialCompose);
  const [tab, setTab] = usePersistedAdminTab<NotificationsTab>('notifications', 'history');
  const [tabLoading, setTabLoading] = useState(false);
  const [previewCampaign, setPreviewCampaign] = useState<AdminNotificationCampaign | null>(null);

  // Selected template + optional local copy customization state
  const [selectedTemplateIdState, setSelectedTemplateIdState] = useState<string>('tpl-listing-approved');
  const [templateOverrides, setTemplateOverrides] = useState<
    Record<string, { title: string; body: string }>
  >({});
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');

  const [filters, setFilters, resetFilters] = usePersistedFilters('notifications-v2', {
    audience: 'all',
    channel: 'all',
    status: 'all',
  });

  // Composer state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] =
    useState<AdminNotificationCampaign['audience']>('all_customers');
  const [audienceDetail, setAudienceDetail] = useState('');
  const [channel, setChannel] =
    useState<NonNullable<AdminNotificationCampaign['channel']>>('in_app');
  const [destination, setDestination] = useState('/app/food');
  const [sendTiming, setSendTiming] = useState<'now' | 'schedule'>('now');
  const [scheduledFor, setScheduledFor] = useState('');
  const [sourceKind, setSourceKind] = useState<'manual' | 'automated'>('manual');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | undefined>(undefined);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  const campaigns = useMemo(() => {
    void tick;
    return adminPortalService.listNotificationCampaigns(session);
  }, [session, tick]);

  const templates = useMemo(
    () => adminPortalService.listNotificationTemplates(session),
    [session],
  );

  const resolvedSelectedTemplate = useMemo(() => {
    const found = templates.find((t) => t.id === selectedTemplateIdState);
    return found ?? templates[0] ?? null;
  }, [templates, selectedTemplateIdState]);

  const effectiveSelectedTemplate = useMemo(() => {
    if (!resolvedSelectedTemplate) return null;
    const override = templateOverrides[resolvedSelectedTemplate.id];
    return override
      ? { ...resolvedSelectedTemplate, title: override.title, body: override.body }
      : resolvedSelectedTemplate;
  }, [resolvedSelectedTemplate, templateOverrides]);

  const estimate = useMemo(
    () => adminPortalService.estimateNotificationRecipients(session, audience),
    [session, audience],
  );

  useEffect(() => {
    if (!tabLoading) return;
    const t = window.setTimeout(() => setTabLoading(false), 140);
    return () => window.clearTimeout(t);
  }, [tabLoading]);

  const handleTabChange = (next: NotificationsTab) => {
    if (next === tab) return;
    setTab(next);
    setEditingTemplateId(null);
    if (next === 'templates' && !sysReduced) {
      setTabLoading(true);
    }
  };

  const applyTemplateToComposer = (tpl: AdminNotificationTemplate) => {
    // Only manual templates can be broadcast from the composer; guard against automated system triggers
    if (tpl.sourceKind === 'automated') return;
    const ov = templateOverrides[tpl.id];
    setTitle(ov?.title ?? tpl.title);
    setBody(ov?.body ?? tpl.body);
    setAudience(tpl.defaultAudience);
    setChannel(tpl.defaultChannel);
    setDestination(tpl.destination);
    setSourceKind(tpl.sourceKind);
    setSelectedTemplateId(tpl.id);
    setComposeMode(true);
  };

  const startEditingTemplate = (tpl: AdminNotificationTemplate) => {
    const ov = templateOverrides[tpl.id];
    setEditingTemplateId(tpl.id);
    setEditTitle(ov?.title ?? tpl.title);
    setEditBody(ov?.body ?? tpl.body);
  };

  const saveEditedTemplate = (tplId: string) => {
    if (!editTitle.trim() || !editBody.trim()) return;
    setTemplateOverrides((prev) => ({
      ...prev,
      [tplId]: { title: editTitle.trim(), body: editBody.trim() },
    }));
    setEditingTemplateId(null);
    setBannerSuccess('Template copy updated.');
  };

  const historyCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (filters.audience !== 'all' && c.audience !== filters.audience) return false;
      if (filters.channel !== 'all' && (c.channel ?? 'in_app') !== filters.channel) return false;
      if (filters.status !== 'all' && c.status !== filters.status) return false;
      return true;
    });
  }, [campaigns, filters]);

  const scheduledCampaigns = useMemo(
    () => campaigns.filter((c) => c.status === 'scheduled'),
    [campaigns],
  );

  type CmpRow = AdminNotificationCampaign;
  const historyColumns: AdminColumn<CmpRow>[] = [
    {
      id: 'title',
      header: 'Notification title',
      sortValue: (c) => c.title,
      cell: (c) => (
        <div className="min-w-0 max-w-[280px]">
          <p className="truncate text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
            {c.title}
          </p>
          <p className="truncate text-[12px] text-[#64748B]">{c.body}</p>
        </div>
      ),
    },
    {
      id: 'audience',
      header: 'Target audience',
      sortValue: (c) => c.audience,
      cell: (c) => (
        <div>
          <p className="text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
            {AUDIENCE_LABELS[c.audience] ?? c.audience}
          </p>
          <p className="text-[11.5px] text-[#64748B] tabular-nums">
            ~{c.recipientCount.toLocaleString('en-IN')} recipients
          </p>
        </div>
      ),
    },
    {
      id: 'channel',
      header: 'Delivery channel',
      sortValue: (c) => c.channel ?? 'in_app',
      cell: (c) => (
        <span className="text-[13px] text-[#475469] dark:text-slate-300">
          {CHANNEL_LABELS[c.channel ?? 'in_app'] ?? 'In-app feed'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created date',
      sortValue: (c) => new Date(c.createdAt).getTime(),
      cell: (c) => (
        <span className="text-[13px] text-[#64748B] tabular-nums">
          {formatDateShort(c.createdAt)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Delivery status',
      sortValue: (c) => c.status,
      cell: (c) => (
        <AdminStatusPill status={c.status === 'sent' ? 'sent' : c.status} />
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (c) => (
        <AdminThreeDotMenu
          label={`Actions for ${c.title}`}
          items={[
            {
              id: 'preview',
              label: 'Preview notification',
              icon: Eye,
              onSelect: () => setPreviewCampaign(c),
            },
            ...(canCreate
              ? [
                  {
                    id: 'duplicate',
                    label: 'Reuse in composer',
                    icon: Sparkles,
                    onSelect: () => {
                      setTitle(c.title);
                      setBody(c.body);
                      setAudience(c.audience);
                      setAudienceDetail(c.audienceDetail ?? '');
                      setChannel(c.channel ?? 'in_app');
                      setDestination(c.destination ?? '/app/food');
                      setSourceKind('manual');
                      setComposeMode(true);
                    },
                  },
                ]
              : []),
            ...(canEdit && c.status === 'scheduled'
              ? [
                  {
                    id: 'cancel',
                    label: 'Cancel schedule',
                    icon: XCircle,
                    destructive: true,
                    dividerBefore: true,
                    onSelect: () => {
                      adminPortalService.cancelNotificationCampaign(session, c.id);
                      setTick((k) => k + 1);
                    },
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ];

  const handleDispatch = () => {
    adminPortalService.sendNotificationCampaign(session, {
      audience,
      audienceDetail,
      channel,
      destination,
      templateId: selectedTemplateId,
      sourceKind,
      title,
      body,
      scheduledFor: sendTiming === 'schedule' ? scheduledFor : undefined,
    });
    setTitle('');
    setBody('');
    setAudienceDetail('');
    setScheduledFor('');
    setSelectedTemplateId(undefined);
    setComposeMode(false);
    setTab(sendTiming === 'schedule' ? 'scheduled' : 'history');
    setBannerSuccess(
      sendTiming === 'schedule'
        ? 'Notification scheduled.'
        : 'Notification logged & delivered to In-App store.',
    );
    setTick((k) => k + 1);
    if (initialCompose) navigate('/admin-portal/notifications');
  };

  if (composeMode && canCreate) {
    return (
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setComposeMode(false);
                if (initialCompose) navigate('/admin-portal/notifications');
              }}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <ArrowLeft size={14} /> Back
            </button>
            <h1 className="adm-page-title text-[#101828] dark:text-slate-50">
              Create notification
            </h1>
          </div>

          <Button
            variant="primary"
            size="sm"
            className="h-[36px] rounded-[6px]"
            disabled={
              !title.trim() ||
              !body.trim() ||
              (sendTiming === 'schedule' && !scheduledFor)
            }
            onClick={() => setConfirmOpen(true)}
          >
            <Send size={14} className="mr-1.5" />
            {sendTiming === 'schedule' ? 'Schedule notification' : 'Send notification'}
          </Button>
        </div>

        {/* Two-column Composer + Live Mobile Preview */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Notification Configuration */}
          <AdminSectionCard className="rounded-[8px] lg:col-span-7" title="Notification configuration">
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                  Notification title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Fresh homemade meals added in Vijay Nagar"
                  className="h-[36px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[14px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                  Message
                </label>
                <textarea
                  rows={3}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a clear message without promotional clutter…"
                  className="w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[14px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                    Target audience
                  </label>
                  <select
                    value={audience}
                    onChange={(e) =>
                      setAudience(e.target.value as AdminNotificationCampaign['audience'])
                    }
                    className="h-[36px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[13.5px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="all_customers">All customers</option>
                    <option value="all_providers">All service providers</option>
                    <option value="food_providers">Food providers</option>
                    <option value="ride_providers">Ride providers</option>
                    <option value="stay_providers">Stay providers</option>
                    <option value="specific_customers">Specific customers</option>
                    <option value="specific_providers">Specific providers</option>
                    <option value="location">Location-based audience</option>
                    <option value="verification">Verification-based audience</option>
                    <option value="all">All customers &amp; providers</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                    Delivery channel
                  </label>
                  <select
                    value={channel}
                    onChange={(e) =>
                      setChannel(e.target.value as NonNullable<AdminNotificationCampaign['channel']>)
                    }
                    className="h-[36px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[13.5px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="in_app">In-app feed (Live in prototype)</option>
                    <option value="push_gateway_pending">
                      Mobile Push — FCM/APNs gateway needed
                    </option>
                    <option value="sms_gateway_pending">
                      SMS Alert — DLT SMS gateway needed
                    </option>
                  </select>
                </div>
              </div>

              {(audience === 'specific_customers' ||
                audience === 'specific_providers' ||
                audience === 'location' ||
                audience === 'verification') && (
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                    {audience === 'location'
                      ? 'Locality / City filter'
                      : audience === 'verification'
                        ? 'Verification state filter'
                        : 'Target account name or ID'}
                  </label>
                  <input
                    type="text"
                    value={audienceDetail}
                    onChange={(e) => setAudienceDetail(e.target.value)}
                    placeholder={
                      audience === 'location'
                        ? 'e.g., Vijay Nagar, Indore (within 5 km)'
                        : audience === 'verification'
                          ? 'e.g., Pending or Resubmission KYC partners'
                          : 'e.g., usr-customer-1 or prv-1'
                    }
                    className="h-[36px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                    Related service or destination
                  </label>
                  <select
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="h-[36px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-800"
                  >
                    {DESTINATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                    Delivery schedule
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSendTiming('now')}
                      className={cn(
                        'h-[36px] flex-1 rounded-[6px] border text-[13px] font-medium cursor-pointer',
                        sendTiming === 'now'
                          ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                          : 'border-[#E2E8F0] bg-white text-[#475469]',
                      )}
                    >
                      Send now
                    </button>
                    <button
                      type="button"
                      onClick={() => setSendTiming('schedule')}
                      className={cn(
                        'h-[36px] flex-1 rounded-[6px] border text-[13px] font-medium cursor-pointer',
                        sendTiming === 'schedule'
                          ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                          : 'border-[#E2E8F0] bg-white text-[#475469]',
                      )}
                    >
                      Schedule
                    </button>
                  </div>
                </div>
              </div>

              {sendTiming === 'schedule' && (
                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#0F172A] dark:text-slate-200">
                    Scheduled date and time
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="h-[36px] w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              )}

              {/* Estimated recipient count banner */}
              <div className="flex items-start justify-between gap-3 rounded-[8px] bg-[#F6F7FA] p-3 text-[13px] dark:bg-slate-800/80">
                <div className="flex items-start gap-2.5">
                  <Users size={16} className="mt-0.5 shrink-0 text-[#1E3A8A]" />
                  <div>
                    <p className="font-medium text-[#0F172A] dark:text-slate-100">
                      Estimated recipients: {estimate.count.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#64748B]">{estimate.basisNote}</p>
                  </div>
                </div>
                {channel !== 'in_app' && (
                  <span className="shrink-0 rounded-[6px] bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-[#92400E]">
                    External gateway pending
                  </span>
                )}
              </div>
            </div>
          </AdminSectionCard>

          {/* Right: Live Mobile Notification Preview */}
          <AdminSectionCard
            className="rounded-[8px] lg:col-span-5"
            title="Live mobile preview"
          >
            <div className="flex flex-col items-center rounded-[8px] bg-[#F6F7FA] p-5 dark:bg-slate-800/60">
              <div className="w-full max-w-[320px] space-y-4">
                <div className="flex items-center justify-between text-[11.5px] font-medium text-[#64748B]">
                  <span className="inline-flex items-center gap-1">
                    <Smartphone size={13} /> Raahi App Lock Screen Preview
                  </span>
                  <span>{sendTiming === 'schedule' && scheduledFor ? 'Scheduled' : 'Now'}</span>
                </div>

                <motion.div
                  key={`${title}-${body}-${audience}-${channel}`}
                  initial={sysReduced ? false : { opacity: 0.7, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className="rounded-[8px] bg-white p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.08)] dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between text-[11.5px] text-[#64748B]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#1E3A8A] dark:text-blue-300">
                      <span className="flex h-4 w-4 items-center justify-center rounded-[4px] bg-[#1E3A8A] text-[9px] font-semibold text-white">
                        R
                      </span>
                      Raahi
                    </span>
                    <span>Just now</span>
                  </div>
                  <p className="mt-2 text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                    {title.trim() || 'Notification title appears here'}
                  </p>
                  <p className="mt-1 text-[12.5px] leading-[18px] text-[#475469] dark:text-slate-300">
                    {body.trim() ||
                      'Compose your notification message to preview how customers and partners read it.'}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-[11px] text-[#64748B] dark:border-slate-800">
                    <span>{AUDIENCE_LABELS[audience] ?? audience}</span>
                    <span className="font-mono">{destination}</span>
                  </div>
                </motion.div>
              </div>
            </div>
          </AdminSectionCard>
        </div>

        <AdminModerationDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={
            sendTiming === 'schedule'
              ? 'Confirm scheduled notification?'
              : `Send notification to ~${estimate.count.toLocaleString('en-IN')} recipients?`
          }
          description="Notifications delivered to selected audiences are recorded in the platform audit log."
          affectedEntity={`${AUDIENCE_LABELS[audience] ?? audience}${audienceDetail ? ` (${audienceDetail})` : ''}`}
          confirmLabel={sendTiming === 'schedule' ? 'Confirm schedule' : 'Confirm & send'}
          icon={Send}
          tone="primary"
          requireReason={false}
          onConfirm={async () => {
            handleDispatch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {/* Compact Header with Create notification CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="adm-page-title text-[#101828] dark:text-slate-50">
          Notifications
        </h1>

        <div className="flex items-center gap-2">
          {bannerSuccess && (
            <span className="inline-flex h-[36px] items-center gap-1.5 rounded-[6px] bg-[#ECFDF5] px-2.5 text-[12px] font-medium text-[#15803D] dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 size={14} /> {bannerSuccess}
            </span>
          )}
          {canCreate && (
            <Button
              variant="primary"
              size="sm"
              className="h-[36px] rounded-[6px] text-[13px] font-medium"
              onClick={() => setComposeMode(true)}
            >
              <Plus size={15} className="mr-1.5" /> Create notification
            </Button>
          )}
        </div>
      </div>

      {/* Unified Tabs + Content Container */}
      <AdminTabPanelContainer
        activeTab={tab}
        onChange={(next) => handleTabChange(next as NotificationsTab)}
        tabs={[
          { id: 'history', label: 'History' },
          { id: 'scheduled', label: 'Scheduled' },
          { id: 'templates', label: 'Templates' },
        ]}
      >

      {tab === 'history' && (
        <AdminDataTable
          rows={historyCampaigns}
          columns={historyColumns}
          searchPlaceholder="Search notifications..."
          filterFields={[
            {
              id: 'audience',
              label: 'Target audience',
              value: filters.audience,
              options: [
                { value: 'all', label: 'All audiences' },
                { value: 'all_customers', label: 'All customers' },
                { value: 'all_providers', label: 'All providers' },
                { value: 'food_providers', label: 'Food providers' },
                { value: 'ride_providers', label: 'Ride providers' },
                { value: 'stay_providers', label: 'Stay providers' },
              ],
            },
            {
              id: 'channel',
              label: 'Delivery channel',
              value: filters.channel,
              options: [
                { value: 'all', label: 'All channels' },
                { value: 'in_app', label: 'In-app feed' },
                { value: 'push_gateway_pending', label: 'Push (Gateway pending)' },
                { value: 'sms_gateway_pending', label: 'SMS (Gateway pending)' },
              ],
            },
            {
              id: 'status',
              label: 'Delivery status',
              value: filters.status,
              options: [
                { value: 'all', label: 'All statuses' },
                { value: 'sent', label: 'Sent' },
                { value: 'scheduled', label: 'Scheduled' },
                { value: 'cancelled', label: 'Cancelled' },
              ],
            },
          ]}
          onApplyFilters={(vals) => setFilters({ ...filters, ...vals })}
          onResetFilters={resetFilters}
          emptyTitle="No matching notifications"
          emptyDescription="Adjust filters or create a new platform notification."
        />
      )}

      {tab === 'scheduled' && (
        <AdminSectionCard
          className="rounded-[8px]"
          title="Scheduled notifications"
          subtitle="Automated dispatch requires a server-side job scheduler / queue worker in production."
        >
          {scheduledCampaigns.length === 0 ? (
            <AdminEmptyState
              title="No scheduled broadcasts"
              description="Schedule a future announcement using Create notification."
              action={
                canCreate && (
                  <Button
                    variant="primary"
                    size="sm"
                    className="h-[36px] rounded-[6px]"
                    onClick={() => {
                      setSendTiming('schedule');
                      setComposeMode(true);
                    }}
                  >
                    Schedule notification
                  </Button>
                )
              }
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800">
              {scheduledCampaigns.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <CalendarClock size={15} className="text-[#1E3A8A]" />
                      <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                        {c.title}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                      {AUDIENCE_LABELS[c.audience] ?? c.audience} ·{' '}
                      {c.scheduledFor ? formatDateTime(c.scheduledFor) : 'Upcoming'} ·{' '}
                      {CHANNEL_LABELS[c.channel ?? 'in_app']}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-[36px] rounded-[6px]"
                      onClick={() => setPreviewCampaign(c)}
                    >
                      Preview
                    </Button>
                    {canEdit && (
                      <Button
                        variant="tertiary"
                        size="sm"
                        className="h-[36px] rounded-[6px]"
                        onClick={() => {
                          adminPortalService.cancelNotificationCampaign(session, c.id);
                          setTick((k) => k + 1);
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminSectionCard>
      )}

      {tab === 'templates' &&
        (tabLoading ? (
          <TemplatesSkeleton />
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:divide-x lg:divide-[#F1F5F9] dark:lg:divide-slate-800">
            {/* Left Column: Compact Grouped Template List */}
            <div className="space-y-5 lg:col-span-7 lg:pr-3">
              {(['automated', 'manual'] as const).map((groupKind) => {
                const list = templates.filter((t) => t.sourceKind === groupKind);
                return (
                  <section key={groupKind} className="pt-1">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                        {groupKind === 'automated'
                          ? 'Automated system notifications'
                          : 'Manual notification templates'}
                      </h2>
                      <span className="text-[12px] font-medium text-[#667085] tabular-nums dark:text-slate-400">
                        {list.length}
                      </span>
                    </div>

                    <div className="divide-y divide-[#F1F5F9] dark:divide-slate-800/70">
                      {list.map((tpl) => {
                        const isSelected = effectiveSelectedTemplate?.id === tpl.id;
                        const isEdited = Boolean(templateOverrides[tpl.id]);
                        const vis = getTemplateVisuals(tpl);
                        const TplIcon = vis.Icon;

                        return (
                          <div
                            key={tpl.id}
                            role="button"
                            tabIndex={0}
                            aria-pressed={isSelected}
                            onClick={() => {
                              setSelectedTemplateIdState(tpl.id);
                              if (editingTemplateId && editingTemplateId !== tpl.id) {
                                setEditingTemplateId(null);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedTemplateIdState(tpl.id);
                              }
                            }}
                            className={cn(
                              'group flex min-h-[60px] items-center justify-between gap-3 rounded-[6px] px-2.5 py-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A8A]',
                              isSelected
                                ? 'bg-[#EFF6FF]/85 dark:bg-blue-950/40'
                                : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60',
                            )}
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <span
                                className={cn(
                                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px]',
                                  vis.bgTone,
                                )}
                              >
                                <TplIcon size={16} strokeWidth={1.85} className={vis.iconTone} />
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <p
                                    className={cn(
                                      'truncate text-[14px] font-medium',
                                      isSelected
                                        ? 'text-[#1E3A8A] dark:text-blue-300'
                                        : 'text-[#101828] dark:text-slate-100',
                                    )}
                                  >
                                    {tpl.name}
                                  </p>
                                  {isEdited && (
                                    <span className="shrink-0 text-[11px] font-medium text-[#1E3A8A] dark:text-blue-400">
                                      Edited
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-[12.5px] text-[#667085] dark:text-slate-400">
                                  {tpl.eventTrigger}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2.5">
                              {vis.statusLabel && (
                                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#15803D] dark:text-emerald-400">
                                  <CheckCircle2 size={13} strokeWidth={1.9} />
                                  <span className="hidden sm:inline">{vis.statusLabel}</span>
                                </span>
                              )}

                              {tpl.sourceKind === 'manual' && canCreate ? (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  className="h-[36px] rounded-[6px] px-3 text-[12.5px] font-medium"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    applyTemplateToComposer(tpl);
                                  }}
                                >
                                  Use
                                </Button>
                              ) : (
                                canEdit && (
                                  <button
                                    type="button"
                                    title="Edit template copy"
                                    aria-label={`Edit ${tpl.name}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedTemplateIdState(tpl.id);
                                      startEditingTemplate(tpl);
                                    }}
                                    className="inline-flex h-[36px] items-center gap-1 rounded-[6px] px-2.5 text-[12.5px] font-medium text-[#475467] opacity-75 transition-all hover:bg-white hover:text-[#101828] hover:opacity-100 cursor-pointer group-hover:opacity-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                  >
                                    <Pencil size={13.5} />
                                    <span className="hidden sm:inline">Edit</span>
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Right Column: Sticky Contextual Template Preview Panel */}
            {effectiveSelectedTemplate && (() => {
              const sel = effectiveSelectedTemplate;
              const vis = getTemplateVisuals(sel);
              const SelIcon = vis.Icon;
              const isEditing = editingTemplateId === sel.id;
              const activeTitle = isEditing ? editTitle : sel.title;
              const activeBody = isEditing ? editBody : sel.body;
              const isCustomized = Boolean(templateOverrides[sel.id]);

              return (
                <aside className="lg:sticky lg:top-20 lg:col-span-5 lg:pl-5">
                  <motion.div
                    key={sel.id}
                    initial={sysReduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="p-1"
                  >
                    {/* Preview Header */}
                    <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-3.5 dark:border-slate-800">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px]',
                            vis.bgTone,
                          )}
                        >
                          <SelIcon size={17} strokeWidth={1.85} className={vis.iconTone} />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-[16px] font-semibold text-[#101828] dark:text-slate-100">
                            {sel.name}
                          </h3>
                          <p className="text-[12px] text-[#667085] dark:text-slate-400">
                            {sel.sourceKind === 'automated'
                              ? 'Automated system trigger'
                              : 'Manual announcement template'}
                          </p>
                        </div>
                      </div>

                      {vis.statusLabel && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[#15803D] dark:text-emerald-400">
                          <CheckCircle2 size={14} strokeWidth={1.9} />
                          {vis.statusLabel}
                        </span>
                      )}
                    </div>

                    {/* Metadata Details */}
                    <dl className="mt-3.5 space-y-2.5 text-[13px]">
                      <div className="flex items-start justify-between gap-4">
                        <dt className="shrink-0 font-medium text-[#667085] dark:text-slate-400">
                          Trigger event
                        </dt>
                        <dd className="text-right font-medium text-[#101828] dark:text-slate-100">
                          {sel.eventTrigger}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className="shrink-0 font-medium text-[#667085] dark:text-slate-400">
                          Target audience
                        </dt>
                        <dd className="text-right font-medium text-[#101828] dark:text-slate-100">
                          {AUDIENCE_LABELS[sel.defaultAudience] ?? sel.defaultAudience}
                        </dd>
                      </div>
                    </dl>

                    {/* Title & Message (Display or Inline Editor) */}
                    <div className="mt-3.5 space-y-2.5 border-t border-[#F1F5F9] pt-3.5 dark:border-slate-800">
                      {isEditing ? (
                        <>
                          <div>
                            <label className="mb-1 block text-[12px] font-medium text-[#475467] dark:text-slate-300">
                              Notification title
                            </label>
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="h-[36px] w-full rounded-[6px] border border-[#CBD5E1] bg-white px-2.5 text-[13px] font-medium text-[#101828] focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[12px] font-medium text-[#475467] dark:text-slate-300">
                              Notification message
                            </label>
                            <textarea
                              rows={3}
                              value={editBody}
                              onChange={(e) => setEditBody(e.target.value)}
                              className="w-full rounded-[6px] border border-[#CBD5E1] bg-white p-2.5 text-[13px] text-[#334155] focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <p className="text-[11.5px] font-medium text-[#667085] dark:text-slate-400">
                              Notification title
                            </p>
                            <p className="mt-0.5 text-[13.5px] font-medium text-[#101828] dark:text-slate-100">
                              {activeTitle}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11.5px] font-medium text-[#667085] dark:text-slate-400">
                              Notification message
                            </p>
                            <p className="mt-0.5 text-[13px] leading-[19px] text-[#475467] dark:text-slate-300">
                              {activeBody}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Live Mobile Notification Preview */}
                    <div className="mt-4 rounded-[8px] bg-[#F6F7F9] p-3.5 dark:bg-slate-800/70">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#667085] dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Smartphone size={12.5} /> Mobile preview
                        </span>
                        <span>Just now</span>
                      </div>

                      <div className="rounded-[8px] bg-white p-3 shadow-[0_2px_10px_rgba(15,23,42,0.06)] dark:bg-slate-900">
                        <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A8A] dark:text-blue-300">
                            <span className="flex h-4 w-4 items-center justify-center rounded-[4px] bg-[#1E3A8A] text-[9px] font-semibold text-white">
                              R
                            </span>
                            Raahi
                          </span>
                          <span>{CHANNEL_LABELS[sel.defaultChannel]}</span>
                        </div>
                        <p className="mt-1.5 text-[13.5px] font-semibold text-[#101828] dark:text-slate-100">
                          {activeTitle || 'Untitled notification'}
                        </p>
                        <p className="mt-0.5 text-[12.5px] leading-[18px] text-[#475467] dark:text-slate-300">
                          {activeBody || 'Message content preview.'}
                        </p>
                      </div>
                    </div>

                    {/* Available Management Actions (36px buttons, 6px radius) */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3.5 dark:border-slate-800">
                      {isEditing ? (
                        <div className="flex w-full items-center justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            className="h-[36px] rounded-[6px]"
                            onClick={() => setEditingTemplateId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            className="h-[36px] rounded-[6px]"
                            disabled={!editTitle.trim() || !editBody.trim()}
                            onClick={() => saveEditedTemplate(sel.id)}
                          >
                            Save changes
                          </Button>
                        </div>
                      ) : sel.sourceKind === 'manual' ? (
                        <>
                          {canEdit ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              className="h-[36px] rounded-[6px]"
                              onClick={() => startEditingTemplate(sel)}
                            >
                              <Pencil size={13.5} className="mr-1.5" /> Edit copy
                            </Button>
                          ) : (
                            <span />
                          )}
                          {canCreate && (
                            <Button
                              variant="primary"
                              size="sm"
                              className="h-[36px] rounded-[6px]"
                              onClick={() => applyTemplateToComposer(sel)}
                            >
                              <Send size={13.5} className="mr-1.5" /> Use template
                            </Button>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="text-[11.5px] text-[#667085] dark:text-slate-400">
                            Triggered automatically on event
                          </span>
                          <div className="flex items-center gap-2">
                            {isCustomized && canEdit && (
                              <Button
                                variant="tertiary"
                                size="sm"
                                className="h-[36px] rounded-[6px] px-2.5"
                                onClick={() => {
                                  setTemplateOverrides((prev) => {
                                    const next = { ...prev };
                                    delete next[sel.id];
                                    return next;
                                  });
                                }}
                              >
                                <RotateCcw size={13.5} className="mr-1" /> Reset
                              </Button>
                            )}
                            {canEdit && (
                              <Button
                                variant="secondary"
                                size="sm"
                                className="h-[36px] rounded-[6px]"
                                onClick={() => startEditingTemplate(sel)}
                              >
                                <Pencil size={13.5} className="mr-1.5" /> Edit copy
                              </Button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </motion.div>
                </aside>
              );
            })()}
          </div>
        ))}
      </AdminTabPanelContainer>

      {/* Campaign Preview Modal (for History / Scheduled items) */}
      {previewCampaign && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[8px] bg-white p-5 shadow-xl dark:bg-slate-900">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Bell size={16} className="text-[#1E3A8A]" />
                <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-slate-100">
                  Notification preview
                </h3>
              </div>
              <Link
                to="/app/notifications"
                className="text-[12px] text-[#1E3A8A] hover:underline"
              >
                Open app inbox
              </Link>
            </div>
            <div className="mt-4 rounded-[8px] bg-[#F6F7FA] p-4 dark:bg-slate-800">
              <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                {previewCampaign.title}
              </p>
              <p className="mt-1 text-[13px] text-[#475469] dark:text-slate-300">
                {previewCampaign.body}
              </p>
              <p className="mt-2 text-[11.5px] text-[#64748B]">
                Destination:{' '}
                <span className="font-mono">{previewCampaign.destination ?? '/app'}</span>
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="h-[36px] rounded-[6px]"
                onClick={() => setPreviewCampaign(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
