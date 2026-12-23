import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Bell,
  CalendarClock,
  CheckCircle2,
  Eye,
  Plus,
  Send,
  Smartphone,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { hasAdminPermission } from './adminRbac';
import { useAdminAuthStore } from './useAdminAuthStore';
import {
  adminPortalService,
  type AdminNotificationCampaign,
  type AdminNotificationTemplate,
} from './adminPortalService';
import {
  AdminDataTable,
  AdminEmptyState,
  AdminStatusPill,
  usePersistedFilters,
  type AdminColumn,
} from './AdminPrimitives';
import {
  AdminAnimatedTabs,
  AdminModerationDialog,
  AdminSectionCard,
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
  const [tab, setTab] = useState<NotificationsTab>('history');
  const [previewCampaign, setPreviewCampaign] = useState<AdminNotificationCampaign | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<AdminNotificationTemplate | null>(null);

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

  const estimate = useMemo(
    () => adminPortalService.estimateNotificationRecipients(session, audience),
    [session, audience],
  );

  const applyTemplateToComposer = (tpl: AdminNotificationTemplate) => {
    setTitle(tpl.title);
    setBody(tpl.body);
    setAudience(tpl.defaultAudience);
    setChannel(tpl.defaultChannel);
    setDestination(tpl.destination);
    setSourceKind(tpl.sourceKind);
    setSelectedTemplateId(tpl.id);
    setPreviewTemplate(null);
    setComposeMode(true);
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
        <span className="text-[13px] text-[#475569] dark:text-slate-300">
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
    const needsConfirmation = estimate.count > 25 || sendTiming === 'schedule';
    return (
      <div className="w-full space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setComposeMode(false);
                if (initialCompose) navigate('/admin-portal/notifications');
              }}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <ArrowLeft size={14} /> Back
            </button>
            <div>
              <h1 className="text-[24px] font-semibold leading-[30px] tracking-[-0.02em] text-[#0F172A] dark:text-slate-50">
                Create notification
              </h1>
              <p className="text-[13px] text-[#64748B] dark:text-slate-400">
                Configure audience targeting, delivery channel, and preview live mobile rendering.
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            className="h-[36px]"
            disabled={
              !title.trim() ||
              !body.trim() ||
              (sendTiming === 'schedule' && !scheduledFor)
            }
            onClick={() => {
              if (needsConfirmation) {
                setConfirmOpen(true);
              } else {
                handleDispatch();
              }
            }}
          >
            <Send size={14} className="mr-1.5" />
            {sendTiming === 'schedule' ? 'Schedule notification' : 'Send notification'}
          </Button>
        </div>

        {/* Two-column Composer + Live Mobile Preview */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Notification Configuration */}
          <AdminSectionCard className="lg:col-span-7" title="Notification configuration">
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
                  className="h-[36px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[14px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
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
                  className="w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[14px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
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
                    className="h-[36px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[13.5px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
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
                    className="h-[36px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[13.5px] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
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
                    className="h-[36px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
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
                    className="h-[36px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[13px] dark:border-slate-700 dark:bg-slate-800"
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
                        'h-[36px] flex-1 rounded-[8px] border text-[13px] font-medium cursor-pointer',
                        sendTiming === 'now'
                          ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                          : 'border-[#E2E8F0] bg-white text-[#475569]',
                      )}
                    >
                      Send now
                    </button>
                    <button
                      type="button"
                      onClick={() => setSendTiming('schedule')}
                      className={cn(
                        'h-[36px] flex-1 rounded-[8px] border text-[13px] font-medium cursor-pointer',
                        sendTiming === 'schedule'
                          ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                          : 'border-[#E2E8F0] bg-white text-[#475569]',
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
                    className="h-[36px] w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              )}

              {/* Estimated recipient count banner */}
              <div className="flex items-start justify-between gap-3 rounded-[10px] bg-[#F6F7FA] p-3.5 text-[13px] dark:bg-slate-800/80">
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
            className="lg:col-span-5"
            title="Live mobile preview"
            subtitle="Updates immediately as you type."
          >
            <div className="flex flex-col items-center rounded-[12px] bg-[#F6F7FA] p-5 dark:bg-slate-800/60">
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
                  className="rounded-[14px] bg-white p-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.08)] dark:bg-slate-900"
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
                  <p className="mt-1 text-[12.5px] leading-[18px] text-[#475569] dark:text-slate-300">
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
              : `Confirm send to ~${estimate.count.toLocaleString('en-IN')} recipients?`
          }
          description="Large-audience notifications are written permanently to the platform audit log."
          confirmLabel={sendTiming === 'schedule' ? 'Confirm schedule' : 'Confirm & send'}
          requireReason={false}
          onConfirm={async () => {
            handleDispatch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-5">
      {/* Compact Header with Create primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold leading-[30px] tracking-[-0.02em] text-[#0F172A] dark:text-slate-50">
            Notifications
          </h1>
          <p className="mt-0.5 text-[13.5px] text-[#64748B] dark:text-slate-400">
            Manage in-app announcements, scheduled broadcasts, and Raahi system templates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {bannerSuccess && (
            <span className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#ECFDF5] px-2.5 text-[12px] font-medium text-[#15803D]">
              <CheckCircle2 size={14} /> {bannerSuccess}
            </span>
          )}
          {canCreate && (
            <Button
              variant="primary"
              size="sm"
              className="h-[36px] text-[13px] font-medium"
              onClick={() => setComposeMode(true)}
            >
              <Plus size={15} className="mr-1.5" /> Create notification
            </Button>
          )}
        </div>
      </div>

      {/* Three Clean Underline Views */}
      <AdminAnimatedTabs
        activeTab={tab}
        onChange={(next) => setTab(next as NotificationsTab)}
        tabs={[
          { id: 'history', label: 'Notification history', count: campaigns.length },
          { id: 'scheduled', label: 'Scheduled notifications', count: scheduledCampaigns.length },
          { id: 'templates', label: 'Templates', count: templates.length },
        ]}
      />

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
                      onClick={() => setPreviewCampaign(c)}
                    >
                      Preview
                    </Button>
                    {canEdit && (
                      <Button
                        variant="tertiary"
                        size="sm"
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

      {tab === 'templates' && (
        <div className="space-y-5">
          {(['automated', 'manual'] as const).map((groupKind) => {
            const list = templates.filter((t) => t.sourceKind === groupKind);
            return (
              <AdminSectionCard
                key={groupKind}
                title={
                  groupKind === 'automated'
                    ? 'Automated system notifications'
                    : 'Manual announcement templates'
                }
                subtitle={
                  groupKind === 'automated'
                    ? 'Triggered by Raahi platform lifecycle events (booking unlocks, KYC, wallet, support).'
                    : 'Pre-written operational and discovery broadcasts ready to customize and send.'
                }
              >
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {list.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="flex flex-col justify-between rounded-[10px] bg-[#F8FAFC] p-4 dark:bg-slate-800/70"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                            {tpl.name}
                          </span>
                          <span className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                            {groupKind}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#64748B]">{tpl.eventTrigger}</p>
                        <p className="mt-2 text-[13px] font-medium text-[#1E293B] dark:text-slate-200">
                          {tpl.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[12.5px] text-[#475569] dark:text-slate-300">
                          {tpl.body}
                        </p>
                      </div>

                      <div className="mt-3.5 flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setPreviewTemplate(tpl)}
                        >
                          <Eye size={13} className="mr-1" /> Preview
                        </Button>
                        {canCreate && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => applyTemplateToComposer(tpl)}
                          >
                            Use template
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </AdminSectionCard>
            );
          })}
        </div>
      )}

      {/* Campaign or Template Preview Modal */}
      {(previewCampaign || previewTemplate) && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[12px] bg-white p-5 shadow-xl dark:bg-slate-900">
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
            <div className="mt-4 rounded-[10px] bg-[#F6F7FA] p-4 dark:bg-slate-800">
              <p className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
                {previewCampaign?.title ?? previewTemplate?.title}
              </p>
              <p className="mt-1 text-[13px] text-[#475569] dark:text-slate-300">
                {previewCampaign?.body ?? previewTemplate?.body}
              </p>
              <p className="mt-2 text-[11.5px] text-[#64748B]">
                Destination:{' '}
                <span className="font-mono">
                  {previewCampaign?.destination ?? previewTemplate?.destination ?? '/app'}
                </span>
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setPreviewCampaign(null);
                  setPreviewTemplate(null);
                }}
              >
                Close
              </Button>
              {previewTemplate && canCreate && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => applyTemplateToComposer(previewTemplate)}
                >
                  Use template
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
