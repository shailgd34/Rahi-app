import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  CircleMinus,
  Download,
  FileCheck2,
  Gift,
  IndianRupee,
  KeyRound,
  Layers,
  MessageSquareWarning,
  Minus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import {
  adminPortalService,
  type DashboardDateRange,
} from './adminPortalService';
import { useAdminAuthStore } from './useAdminAuthStore';
import {
  AdminEmptyState,
  AdminKpiCard,
  AdminSkeletonBlock,
  AdminStatusPill,
  exportRowsToCsv,
} from './AdminPrimitives';

const RANGE_OPTIONS: Array<{ id: DashboardDateRange; label: string }> = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: '12m', label: 'Last 12 months' },
  { id: 'custom', label: 'Custom range' },
];

type ServiceMetricMode = 'listings' | 'views' | 'unlocks' | 'earnings';

const SERVICE_METRIC_TABS: Array<{ id: ServiceMetricMode; label: string }> = [
  { id: 'listings', label: 'Active listings' },
  { id: 'views', label: 'Service views' },
  { id: 'unlocks', label: 'Paid unlocks' },
  { id: 'earnings', label: 'Earnings' },
];

function formatInrExact(rupees: number): string {
  return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatRelativeTime(iso: string): string {
  const diffHrs = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 3600000));
  if (diffHrs < 1) return 'Just now';
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const days = Math.round(diffHrs / 24);
  return `${days}d ago`;
}

function formatActionLabel(action: string): string {
  const clean = action.replace(/_/g, ' ').toLowerCase();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

const CARD_SURFACE_CLASS =
  'rounded-[12px] bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-shadow duration-200 ease-out hover:shadow-[0_6px_24px_rgba(15,23,42,0.08)] dark:bg-slate-900';

function getTransactionVisuals(tx: {
  purpose: string;
  status: string;
  amountMinor: number;
}) {
  const rupees = Math.round(tx.amountMinor / 100);
  const formattedAbs = `₹${rupees.toLocaleString('en-IN')}`;

  if (tx.status === 'refunded') {
    return {
      Icon: RotateCcw,
      iconTone: 'text-[#64748B] bg-[#F1F5F9] dark:bg-slate-800 dark:text-slate-300',
      typeLabel: 'Refund',
      amountText: `-${formattedAbs}`,
      amountTone: 'text-[#475569] dark:text-slate-300',
    };
  }

  if (tx.purpose === 'referral_reward') {
    return {
      Icon: Gift,
      iconTone: 'text-[#7C3AED] bg-[#F5F3FF] dark:bg-purple-950/50 dark:text-purple-300',
      typeLabel: 'Referral reward',
      amountText: tx.status === 'succeeded' ? `-${formattedAbs}` : formattedAbs,
      amountTone:
        tx.status === 'succeeded'
          ? 'text-[#475569] dark:text-slate-300'
          : 'text-[#64748B] dark:text-slate-400',
    };
  }

  const isIncoming = tx.status === 'succeeded';
  const amountText = isIncoming ? `+${formattedAbs}` : formattedAbs;
  const amountTone = isIncoming
    ? 'text-[#15803D] dark:text-emerald-400'
    : 'text-[#667085] dark:text-slate-400';

  if (tx.purpose === 'contact_unlock') {
    return {
      Icon: KeyRound,
      iconTone: 'text-[#1E3A8A] bg-[#EFF6FF] dark:bg-blue-950/50 dark:text-blue-300',
      typeLabel: 'Contact unlock',
      amountText,
      amountTone,
    };
  }

  if (tx.purpose === 'listing_publish' || tx.purpose === 'listing_edit') {
    return {
      Icon: Layers,
      iconTone: 'text-[#0891B2] bg-[#ECFEFF] dark:bg-cyan-950/50 dark:text-cyan-300',
      typeLabel: 'Listing payment',
      amountText,
      amountTone,
    };
  }

  return {
    Icon: Wallet,
    iconTone: 'text-[#475569] bg-[#F1F5F9] dark:bg-slate-800 dark:text-slate-300',
    typeLabel: 'Wallet transaction',
    amountText,
    amountTone,
  };
}

function getAuditActivityIcon(act: { action: string; result: string }) {
  if (act.result === 'denied') {
    return { Icon: CircleMinus, tone: 'text-[#DC2626] dark:text-rose-400' };
  }
  const upper = act.action.toUpperCase();
  if (upper.includes('PAYOUT') || upper.includes('WALLET')) {
    return { Icon: Wallet, tone: 'text-[#7C3AED] dark:text-purple-400' };
  }
  if (upper.includes('VERIFICATION') || upper.includes('TWO_FACTOR') || upper.includes('ROLE')) {
    return { Icon: ShieldCheck, tone: 'text-[#15803D] dark:text-emerald-400' };
  }
  if (upper.includes('LISTING') || upper.includes('RESUBMISSION')) {
    return { Icon: FileCheck2, tone: 'text-[#1E3A8A] dark:text-blue-400' };
  }
  if (upper.includes('SETTING')) {
    return { Icon: Settings, tone: 'text-[#475569] dark:text-slate-300' };
  }
  return { Icon: Activity, tone: 'text-[#64748B] dark:text-slate-400' };
}

function CurrencyTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="admin-portal-root rounded-[9px] border border-[#E2E8F0] bg-white/98 px-3 py-2 text-[12px] shadow-[0_6px_20px_rgba(15,23,42,0.08)] backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/98">
      <p className="mb-1.5 font-semibold text-[#101828] dark:text-slate-100">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#475467] dark:text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-[#101828] tabular-nums dark:text-white">
              {formatInrExact(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CountTooltip({
  active,
  payload,
  label,
  isCurrency = false,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
  isCurrency?: boolean;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="admin-portal-root rounded-[9px] border border-[#E2E8F0] bg-white/98 px-3 py-2 text-[12px] shadow-[0_6px_20px_rgba(15,23,42,0.08)] backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/98">
      <p className="mb-1.5 font-semibold text-[#101828] dark:text-slate-100">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#475467] dark:text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-[#101828] tabular-nums dark:text-white">
              {isCurrency
                ? formatInrExact(Number(entry.value ?? 0))
                : Number(entry.value ?? 0).toLocaleString('en-IN')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <AdminSkeletonBlock key={i} className="h-[126px] w-full rounded-[12px]" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <AdminSkeletonBlock className="h-[368px] lg:col-span-8 rounded-[12px]" />
        <AdminSkeletonBlock className="h-[368px] lg:col-span-4 rounded-[12px]" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <AdminSkeletonBlock className="h-[324px] lg:col-span-6 rounded-[12px]" />
        <AdminSkeletonBlock className="h-[324px] lg:col-span-6 rounded-[12px]" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <AdminSkeletonBlock key={i} className="h-[74px] w-full rounded-[12px]" />
        ))}
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const session = useAdminAuthStore((s) => s.session);
  const sysReduced = useReducedMotion();

  const [range, setRange] = useState<DashboardDateRange>('7d');
  const [rangeMenuOpen, setRangeMenuOpen] = useState(false);
  const rangeDropdownRef = useRef<HTMLDivElement>(null);
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date(Date.now() - 14 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [visibleRevCats, setVisibleRevCats] = useState({
    food: true,
    ride: true,
    stay: true,
  });
  const [serviceMetric, setServiceMetric] = useState<ServiceMetricMode>('unlocks');
  const [visibleGrowthSeries, setVisibleGrowthSeries] = useState({
    users: true,
    providers: true,
  });

  useEffect(() => {
    if (!rangeMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (rangeDropdownRef.current && !rangeDropdownRef.current.contains(e.target as Node)) {
        setRangeMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRangeMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [rangeMenuOpen]);

  const handleRangeChange = (next: DashboardDateRange) => {
    setRangeMenuOpen(false);
    if (next === range) return;
    setRange(next);
    if (!sysReduced) {
      setIsTransitioning(true);
    }
  };

  useEffect(() => {
    if (!isTransitioning) return;
    const t = window.setTimeout(() => setIsTransitioning(false), 160);
    return () => window.clearTimeout(t);
  }, [isTransitioning]);

  const data = adminPortalService.getDashboardOverview(
    session,
    range,
    range === 'custom' ? { from: customFrom, to: customTo } : undefined,
  );

  const handleExportReport = () => {
    exportRowsToCsv(
      `rahi-earnings-${range}.csv`,
      [
        { id: 'label', header: 'Period', csvValue: (r) => r.label, cell: (r) => r.label },
        { id: 'views', header: 'Service Views', csvValue: (r) => r.views, cell: (r) => r.views },
        { id: 'clicks', header: 'Get Details Clicks', csvValue: (r) => r.detailsClicks, cell: (r) => r.detailsClicks },
        { id: 'unlocks', header: 'Paid Detail Unlocks', csvValue: (r) => r.paidUnlocks, cell: (r) => r.paidUnlocks },
        { id: 'food', header: 'Food Unlock Earnings (INR)', csvValue: (r) => r.foodEarnings, cell: (r) => r.foodEarnings },
        { id: 'ride', header: 'Ride Unlock Earnings (INR)', csvValue: (r) => r.rideEarnings, cell: (r) => r.rideEarnings },
        { id: 'stay', header: 'Stay Unlock Earnings (INR)', csvValue: (r) => r.stayEarnings, cell: (r) => r.stayEarnings },
        { id: 'total', header: 'Total Earnings (INR)', csvValue: (r) => r.revenueRupees, cell: (r) => r.revenueRupees },
      ],
      data.series.map((s, idx) => ({ id: `${idx}`, ...s })),
    );
  };

  const serviceBarKeys: Record<
    ServiceMetricMode,
    { food: string; ride: string; stay: string; isCurrency?: boolean }
  > = {
    listings: { food: 'foodListings', ride: 'rideListings', stay: 'stayListings' },
    views: { food: 'foodViews', ride: 'rideViews', stay: 'stayViews' },
    unlocks: { food: 'foodUnlocks', ride: 'rideUnlocks', stay: 'stayUnlocks' },
    earnings: {
      food: 'foodEarnings',
      ride: 'rideEarnings',
      stay: 'stayEarnings',
      isCurrency: true,
    },
  };

  const activeBarMap = serviceBarKeys[serviceMetric];

  const actionItems = [
    {
      label: 'Pending verifications',
      count: data.operational.pendingVerifications,
      to: '/admin-portal/verifications',
      icon: FileCheck2,
    },
    {
      label: 'Pending listings',
      count: data.operational.pendingListings,
      to: '/admin-portal/listings',
      icon: Layers,
    },
    {
      label: 'Pending payouts',
      count: data.operational.pendingPayouts,
      to: '/admin-portal/wallets',
      icon: Wallet,
    },
    {
      label: 'Open support tickets',
      count: data.operational.openSupportTickets,
      to: '/admin-portal/support',
      icon: MessageSquareWarning,
    },
  ];

  const activeRangeLabel = RANGE_OPTIONS.find((o) => o.id === range)?.label ?? 'Last 7 days';
  const maxFunnelCount = data.unlockFunnel[0]?.count || 1;
  const revGrowthPct = data.kpis.platformRevenueRupees.changePct;
  const revPositive = revGrowthPct > 0;
  const revNeutral = revGrowthPct === 0;

  return (
    <div className="w-full space-y-5">
      {/* 1. Dashboard Header (Stripe / Linear / Vercel minimalist style) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="adm-page-title text-[#101828] dark:text-slate-50">
            Overview
          </h1>
          <p className="adm-supporting mt-0.5 text-[#667085] dark:text-slate-400">
            Welcome back, {session?.name?.split(' ')[0] || 'Siddharth'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {range === 'custom' && (
            <div className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-700 dark:bg-slate-900">
              <input
                type="date"
                aria-label="Custom start date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="bg-transparent text-[12.5px] font-medium focus:outline-none dark:text-slate-100"
              />
              <span className="text-[#94A3B8]">–</span>
              <input
                type="date"
                aria-label="Custom end date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="bg-transparent text-[12.5px] font-medium focus:outline-none dark:text-slate-100"
              />
            </div>
          )}

          {/* Single compact date-range dropdown (36px height) */}
          <div className="relative" ref={rangeDropdownRef}>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={rangeMenuOpen}
              aria-label="Select date range"
              onClick={() => setRangeMenuOpen((o) => !o)}
              className="inline-flex h-[36px] items-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Calendar size={14} strokeWidth={1.7} className="text-[#64748B]" />
              <span>{activeRangeLabel}</span>
              <ChevronDown
                size={14}
                className={cn(
                  'text-[#64748B] transition-transform duration-150',
                  rangeMenuOpen && 'rotate-180',
                )}
              />
            </button>

            {rangeMenuOpen && (
              <div
                role="listbox"
                aria-label="Date range options"
                className="absolute right-0 z-40 mt-1.5 w-44 rounded-[10px] border border-[#E2E8F0] bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.1)] dark:border-slate-700 dark:bg-slate-900"
              >
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={range === opt.id}
                    onClick={() => handleRangeChange(opt.id)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-[7px] px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors cursor-pointer',
                      range === opt.id
                        ? 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-[#475569] hover:bg-[#F6F7FA] hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800',
                    )}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Download size={14} strokeWidth={1.7} className="text-[#64748B]" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {isTransitioning ? (
        <DashboardSkeleton />
      ) : data.isEmpty ? (
        <AdminEmptyState
          title="No analytics data in this date range"
          description="The end date precedes the start date, or no Get Details unlock events occurred in the selected period."
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleRangeChange('7d')}
            >
              Reset to Last 7 days
            </Button>
          }
        />
      ) : (
        <>
          {/* 2. Primary KPI Cards (Old Card Design with Subtle Top-Right Glow) */}
          <section
            aria-label="Primary KPIs"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <AdminKpiCard
              index={0}
              to="/admin-portal/users"
              title="Total users"
              value={data.kpis.totalUsers.value}
              changePct={data.kpis.totalUsers.changePct}
              comparisonLabel={
                range === '7d'
                  ? 'vs last 7 days'
                  : range === '30d'
                    ? 'vs last 30 days'
                    : range === '90d'
                      ? 'vs last 90 days'
                      : range === '12m'
                        ? 'vs last 12 months'
                        : 'vs prior period'
              }
              icon={Users}
              accentHex="#1E3A8A"
              sparklineData={data.kpis.totalUsers.sparkline}
              sparklinePoints={data.kpis.totalUsers.sparklinePoints}
              hoverHint="Click to view customer accounts"
            />
            <AdminKpiCard
              index={1}
              to="/admin-portal/providers"
              title="Service providers"
              value={data.kpis.totalProviders.value}
              changePct={data.kpis.totalProviders.changePct}
              comparisonLabel={
                range === '7d'
                  ? 'vs last 7 days'
                  : range === '30d'
                    ? 'vs last 30 days'
                    : range === '90d'
                      ? 'vs last 90 days'
                      : range === '12m'
                        ? 'vs last 12 months'
                        : 'vs prior period'
              }
              icon={Store}
              accentHex="#06B6D4"
              sparklineData={data.kpis.totalProviders.sparkline}
              sparklinePoints={data.kpis.totalProviders.sparklinePoints}
              hoverHint="Click to manage service providers"
            />
            <AdminKpiCard
              index={2}
              to="/admin-portal/unlocks"
              title="Paid detail unlocks"
              value={data.kpis.paidDetailUnlocks.value}
              changePct={data.kpis.paidDetailUnlocks.changePct}
              comparisonLabel={
                range === '7d'
                  ? 'vs last 7 days'
                  : range === '30d'
                    ? 'vs last 30 days'
                    : range === '90d'
                      ? 'vs last 90 days'
                      : range === '12m'
                        ? 'vs last 12 months'
                        : 'vs prior period'
              }
              icon={KeyRound}
              accentHex="#7C3AED"
              sparklineData={data.kpis.paidDetailUnlocks.sparkline}
              sparklinePoints={data.kpis.paidDetailUnlocks.sparklinePoints}
              hoverHint="Click to inspect Get Details unlocks"
            />
            <AdminKpiCard
              index={3}
              to="/admin-portal/transactions"
              title="Platform earnings"
              value={data.kpis.platformRevenueRupees.value}
              prefix="₹"
              sparklinePrefix="₹"
              changePct={data.kpis.platformRevenueRupees.changePct}
              comparisonLabel={
                range === '7d'
                  ? 'vs last 7 days'
                  : range === '30d'
                    ? 'vs last 30 days'
                    : range === '90d'
                      ? 'vs last 90 days'
                      : range === '12m'
                        ? 'vs last 12 months'
                        : 'vs prior period'
              }
              icon={IndianRupee}
              accentHex="#16A34A"
              sparklineData={data.kpis.platformRevenueRupees.sparkline}
              sparklinePoints={data.kpis.platformRevenueRupees.sparklinePoints}
              hoverHint="Earnings strictly from succeeded Get Details unlocks"
            />
          </section>

          {/* 3. Revenue Overview & Unlock Conversion */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Revenue Overview */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-8')}>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                    Revenue overview
                  </h2>
                  <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
                    <span className="text-[24px] font-semibold leading-[30px] tracking-[-0.015em] text-[#101828] tabular-nums dark:text-slate-50">
                      {formatInrExact(data.kpis.platformRevenueRupees.value)}
                    </span>
                    <span
                      className={cn(
                        'adm-growth-pct inline-flex items-center gap-0.5',
                        revNeutral
                          ? 'text-[#667085]'
                          : revPositive
                            ? 'text-[#15803D] dark:text-emerald-400'
                            : 'text-[#DC2626] dark:text-rose-400',
                      )}
                    >
                      {revNeutral ? (
                        <Minus size={12} strokeWidth={1.8} />
                      ) : revPositive ? (
                        <ArrowUpRight size={13} strokeWidth={1.85} />
                      ) : (
                        <ArrowDownRight size={13} strokeWidth={1.85} />
                      )}
                      <span>{Math.abs(revGrowthPct).toFixed(1)}%</span>
                    </span>
                    <span className="adm-supporting text-[#667085] dark:text-slate-400">
                      from successful Get Details payments
                    </span>
                  </div>
                </div>

                {/* Simple dot chart legend (no bordered pills or buttons) */}
                <div
                  role="group"
                  aria-label="Toggle category visibility"
                  className="flex flex-wrap items-center gap-4 pt-0.5 text-[12px] font-medium"
                >
                  {[
                    { key: 'food' as const, label: 'Food', color: '#1E3A8A' },
                    { key: 'ride' as const, label: 'Ride', color: '#7C3AED' },
                    { key: 'stay' as const, label: 'Stay', color: '#EC4899' },
                  ].map((cat) => {
                    const active = visibleRevCats[cat.key];
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setVisibleRevCats((prev) => ({
                            ...prev,
                            [cat.key]: !prev[cat.key],
                          }))
                        }
                        className={cn(
                          'inline-flex items-center gap-1.5 transition-opacity cursor-pointer focus:outline-none',
                          active
                            ? 'text-[#334155] hover:text-[#0F172A] dark:text-slate-200'
                            : 'text-[#94A3B8] opacity-45 line-through',
                        )}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.series}
                    margin={{ top: 6, right: 10, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="revFoodGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="revRideGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.08} />
                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="revStayGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EC4899" stopOpacity={0.07} />
                        <stop offset="95%" stopColor="#EC4899" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="#F1F5F9"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fontWeight: 400, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      dy={6}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fontWeight: 400, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
                      width={64}
                    />
                    <Tooltip
                      cursor={{ stroke: '#CBD5E1', strokeDasharray: '3 3' }}
                      content={<CurrencyTooltip />}
                    />
                    {visibleRevCats.food && (
                      <Area
                        type="monotone"
                        dataKey="foodEarnings"
                        name="Food"
                        stroke="#1E3A8A"
                        strokeWidth={2}
                        fill="url(#revFoodGrad)"
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={false}
                      />
                    )}
                    {visibleRevCats.ride && (
                      <Area
                        type="monotone"
                        dataKey="rideEarnings"
                        name="Ride"
                        stroke="#7C3AED"
                        strokeWidth={2}
                        fill="url(#revRideGrad)"
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={false}
                      />
                    )}
                    {visibleRevCats.stay && (
                      <Area
                        type="monotone"
                        dataKey="stayEarnings"
                        name="Stay"
                        stroke="#EC4899"
                        strokeWidth={2}
                        fill="url(#revStayGrad)"
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={false}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Unlock Conversion Funnel + Payment Status */}
            <section className={cn(CARD_SURFACE_CLASS, 'flex flex-col justify-between lg:col-span-4')}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                      Unlock Conversion
                    </h2>
                    <p className="adm-supporting mt-0.5 text-[#667085] dark:text-slate-400">
                      Get Details event funnel
                    </p>
                  </div>
                  {data.unlockFunnel[3] && (
                    <span className="adm-growth-pct text-[#15803D] dark:text-emerald-400">
                      {data.unlockFunnel[3].overallPct}% overall
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-3.5">
                  {data.unlockFunnel.map((step, i) => {
                    const widthPct = Math.max(
                      12,
                      Math.round((step.count / maxFunnelCount) * 100),
                    );
                    return (
                      <div key={step.stage} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-medium text-[#475467] dark:text-slate-300">
                            {step.stage}
                          </span>
                          <span className="tabular-nums">
                            <span className="font-semibold text-[#101828] dark:text-white">
                              {step.count.toLocaleString('en-IN')}
                            </span>
                            {i > 0 && (
                              <span className="ml-1.5 text-[12px] font-medium text-[#667085] dark:text-slate-400">
                                {step.rateFromPrevPct}%
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-slate-800">
                          <motion.div
                            initial={false}
                            animate={{ width: `${widthPct}%` }}
                            transition={{
                              duration: sysReduced ? 0 : 0.45,
                              delay: sysReduced ? 0 : i * 0.06,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            style={{ backgroundColor: step.color }}
                            className="h-full rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Separate Payment Status Breakdown */}
              <div className="mt-4 border-t border-[#F1F5F9] pt-3.5 dark:border-slate-800">
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#667085] dark:text-slate-400">
                  Payment Status
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12.5px]">
                  {data.paymentStatusBreakdown.map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between border-b border-[#F1F5F9] pb-1.5 dark:border-slate-800/70"
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#475467] dark:text-slate-300">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.status}
                      </span>
                      <span className="font-semibold text-[#101828] tabular-nums dark:text-white">
                        {item.count.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* 4. Service Performance & Platform Growth */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Service Performance */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-6')}>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                    Service Performance
                  </h2>
                  <div className="mt-1 flex items-center gap-3 text-[12px] font-medium text-[#475467] dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#1E3A8A]" /> Food
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#7C3AED]" /> Ride
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#EC4899]" /> Stay
                    </span>
                  </div>
                </div>
                <div className="inline-flex rounded-[8px] bg-[#F1F5F9] p-0.5 dark:bg-slate-800">
                  {SERVICE_METRIC_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setServiceMetric(tab.id)}
                      className={cn(
                        'rounded-[6px] px-2.5 py-1 text-[11.5px] font-medium transition-all cursor-pointer',
                        serviceMetric === tab.id
                          ? 'bg-white text-[#0F172A] shadow-2xs dark:bg-slate-700 dark:text-white'
                          : 'text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white',
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.series}
                    barGap={4}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#F1F5F9" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fontWeight: 400, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      dy={6}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fontWeight: 400, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      width={activeBarMap.isCurrency ? 64 : 42}
                      tickFormatter={(v) =>
                        activeBarMap.isCurrency
                          ? `₹${Number(v).toLocaleString('en-IN')}`
                          : String(v)
                      }
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(241,245,249,0.65)', stroke: 'none' }}
                      content={<CountTooltip isCurrency={activeBarMap.isCurrency} />}
                    />
                    <Bar
                      dataKey={activeBarMap.food}
                      name="Food"
                      fill="#1E3A8A"
                      barSize={11}
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey={activeBarMap.ride}
                      name="Ride"
                      fill="#7C3AED"
                      barSize={11}
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey={activeBarMap.stay}
                      name="Stay"
                      fill="#EC4899"
                      barSize={11}
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Platform Growth */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-6')}>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                    Platform Growth
                  </h2>
                  <p className="adm-supporting mt-0.5 text-[#667085] dark:text-slate-400">
                    New user &amp; provider registrations
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[12px] font-medium">
                  {[
                    { key: 'users' as const, label: 'New users', color: '#16A34A' },
                    { key: 'providers' as const, label: 'Service providers', color: '#7C3AED' },
                  ].map((item) => {
                    const active = visibleGrowthSeries[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setVisibleGrowthSeries((prev) => ({
                            ...prev,
                            [item.key]: !prev[item.key],
                          }))
                        }
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-[7px] border px-2.5 py-1 transition-colors cursor-pointer',
                          active
                            ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                            : 'border-transparent bg-transparent text-[#94A3B8] opacity-60 hover:bg-slate-50',
                        )}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.series}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="platUsersGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16A34A" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="platPrvGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.08} />
                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#F1F5F9" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fontWeight: 400, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      dy={6}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fontWeight: 400, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      width={42}
                    />
                    <Tooltip
                      cursor={{ stroke: '#CBD5E1', strokeDasharray: '3 3' }}
                      content={<CountTooltip />}
                    />
                    {visibleGrowthSeries.users && (
                      <Area
                        type="monotone"
                        dataKey="usersGrowth"
                        name="New users"
                        stroke="#16A34A"
                        strokeWidth={2}
                        fill="url(#platUsersGrad)"
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={false}
                      />
                    )}
                    {visibleGrowthSeries.providers && (
                      <Area
                        type="monotone"
                        dataKey="providersGrowth"
                        name="Service providers"
                        stroke="#7C3AED"
                        strokeWidth={2}
                        fill="url(#platPrvGrad)"
                        activeDot={{ r: 4, strokeWidth: 0 }}
                        isAnimationActive={false}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* 5. Action Required Section (Borderless, Amber Icon When Pending, Neutral Grey When 0) */}
          <section aria-label="Action required">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                Action Required
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {actionItems.map((op) => {
                const Icon = op.icon;
                const needsAttention = op.count > 0;
                return (
                  <Link
                    key={op.label}
                    to={op.to}
                    className="group flex items-center justify-between gap-3 rounded-[12px] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-shadow duration-200 ease-out hover:shadow-[0_6px_24px_rgba(15,23,42,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:bg-slate-900"
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]',
                          needsAttention
                            ? 'bg-[#FFFBEB] text-[#D97706] dark:bg-amber-950/50 dark:text-amber-300'
                            : 'bg-[#F8FAFC] text-[#667085] dark:bg-slate-800 dark:text-slate-400',
                        )}
                      >
                        <Icon size={18} strokeWidth={1.75} />
                      </span>
                      <div>
                        <p className="text-[22px] font-semibold leading-tight text-[#101828] tabular-nums dark:text-white">
                          {op.count}
                        </p>
                        <p className="text-[13px] font-medium text-[#475467] dark:text-slate-300">
                          {op.label}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight
                      size={16}
                      className="text-[#94A3B8] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1E3A8A]"
                    />
                  </Link>
                );
              })}
            </div>
          </section>

          {/* 6. Recent Activity (3 Borderless Sections, Limit 5 + View All) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Recent Transactions */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-4')}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                  Recent transactions
                </h2>
                <Link
                  to="/admin-portal/transactions"
                  className="text-[12.5px] font-semibold text-[#1E3A8A] hover:underline dark:text-blue-400"
                >
                  View all
                </Link>
              </div>
              <ul className="divide-y divide-[#F1F5F9] dark:divide-slate-800/70">
                {data.recentTransactions.map((tx) => {
                  const vis = getTransactionVisuals(tx);
                  const TxIcon = vis.Icon;
                  return (
                    <li
                      key={tx.id}
                      className="-mx-2 flex items-center justify-between gap-3 rounded-[8px] px-2 py-3 text-[13px] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]',
                            vis.iconTone,
                          )}
                        >
                          <TxIcon size={15} strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0">
                          <p
                            title={tx.listingTitle}
                            className="truncate text-[14px] font-medium text-[#101828] dark:text-slate-100"
                          >
                            {tx.listingTitle}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#667085] dark:text-slate-400">
                            {vis.typeLabel}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                        <span
                          className={cn(
                            'adm-financial text-[13.5px]',
                            vis.amountTone,
                          )}
                        >
                          {vis.amountText}
                        </span>
                        <AdminStatusPill status={tx.status} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* New Users */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-4')}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                  New users
                </h2>
                <Link
                  to="/admin-portal/users"
                  className="text-[12.5px] font-semibold text-[#1E3A8A] hover:underline dark:text-blue-400"
                >
                  View all
                </Link>
              </div>
              <ul className="divide-y divide-[#F1F5F9] dark:divide-slate-800/70">
                {data.recentRegistrations.map((u) => (
                  <li
                    key={u.id}
                    className="-mx-2 flex items-center justify-between gap-3 rounded-[8px] px-2 py-3 text-[13px] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[12px] font-semibold text-[#1E3A8A] dark:bg-slate-800 dark:text-blue-300">
                        {u.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p
                          title={u.name}
                          className="truncate text-[14px] font-medium text-[#101828] dark:text-slate-100"
                        >
                          {u.name}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-[#667085] dark:text-slate-400">
                          {formatShortDate(u.createdAt)}
                        </p>
                      </div>
                    </div>
                    <AdminStatusPill status={u.accountStatus} />
                  </li>
                ))}
              </ul>
            </section>

            {/* Recent Activity Timeline */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-4')}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                  Recent activity
                </h2>
                <Link
                  to="/admin-portal/audit-logs"
                  className="text-[12.5px] font-semibold text-[#1E3A8A] hover:underline dark:text-blue-400"
                >
                  View all
                </Link>
              </div>
              <ol className="relative ml-3 space-y-4 border-l border-[#E2E8F0] pl-5 dark:border-slate-800">
                {data.recentActivities.map((act) => {
                  const { Icon: ActIcon, tone } = getAuditActivityIcon(act);
                  return (
                    <li key={act.id} className="relative text-[12.5px]">
                      <span
                        className={cn(
                          'absolute -left-[29px] top-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white ring-2 ring-white dark:bg-slate-900 dark:ring-slate-900',
                          tone,
                        )}
                      >
                        <ActIcon size={13} strokeWidth={2} />
                      </span>
                      <div className="flex items-baseline justify-between gap-2">
                        <p
                          title={`${act.adminName} · ${formatActionLabel(act.action)}`}
                          className="truncate text-[13.5px] font-medium text-[#101828] dark:text-slate-100"
                        >
                          {act.adminName}{' '}
                          <span className="font-normal text-[#667085] dark:text-slate-400">
                            · {formatActionLabel(act.action)}
                          </span>
                        </p>
                        <span className="shrink-0 text-[11.5px] tabular-nums text-[#667085] dark:text-slate-400">
                          {formatRelativeTime(act.createdAt)}
                        </span>
                      </div>
                      <p
                        title={act.resourceLabel}
                        className="mt-0.5 truncate text-[12px] text-[#667085] dark:text-slate-400"
                      >
                        {act.resourceLabel}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
