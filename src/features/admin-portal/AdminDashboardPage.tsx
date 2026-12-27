import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
  CheckCircle2,
  ChevronDown,
  CircleMinus,
  CreditCard,
  Download,
  Eye,
  FileCheck2,
  Gift,
  IndianRupee,
  KeyRound,
  Layers,
  MessageSquareWarning,
  Minus,
  MousePointerClick,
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
  AdminAnimatedNumber,
  AdminEmptyState,
  AdminKpiCard,
  AdminSkeletonBlock,
  AdminStatusPill,
  exportRowsToCsv,
} from './AdminPrimitives';
import { AdminChartLegend, AdminChartTooltip } from './AdminChartsShared';

const RANGE_OPTIONS: Array<{ id: DashboardDateRange; label: string }> = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: '12m', label: 'Last 12 months' },
  { id: 'custom', label: 'Custom range' },
];

type ServiceMetricMode = 'listings' | 'views' | 'unlocks' | 'earnings';

const SERVICE_METRIC_TABS: Array<{ id: ServiceMetricMode; label: string }> = [
  { id: 'listings', label: 'Listings' },
  { id: 'views', label: 'Views' },
  { id: 'unlocks', label: 'Unlocks' },
  { id: 'earnings', label: 'Revenue' },
];

const CATEGORY_COLORS = {
  Food: '#1E3A8A',
  Ride: '#7C3AED',
  Stay: '#EC4899',
} as const;

const FUNNEL_STAGE_COLORS = [
  '#1E3A8A', // Service views (Brand blue)
  '#3B82F6', // Get Details clicks (Lighter blue)
  '#7C3AED', // Payment initiated (Purple)
  '#16A34A', // Successful unlocks (Green)
] as const;

const FUNNEL_STAGE_ICONS = [
  Eye,
  MousePointerClick,
  CreditCard,
  CheckCircle2,
] as const;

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

function getComparisonLabel(range: DashboardDateRange): string {
  if (range === '7d') return 'vs last 7d';
  if (range === '30d') return 'vs last 30d';
  if (range === '90d') return 'vs last 90d';
  if (range === '12m') return 'vs last 12m';
  return 'vs prior';
}

const CARD_SURFACE_CLASS =
  'rounded-[8px] bg-white p-4 sm:p-[18px] shadow-[0_1px_6px_rgba(15,23,42,0.04)] transition-shadow duration-200 ease-out hover:shadow-[0_4px_16px_rgba(15,23,42,0.08)] dark:bg-slate-900';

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
      amountTone: 'text-[#475469] dark:text-slate-300',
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
          ? 'text-[#475469] dark:text-slate-300'
          : 'text-[#64748B] dark:text-slate-400',
    };
  }

  const isIncoming = tx.status === 'succeeded';
  const amountText = isIncoming ? `+${formattedAbs}` : formattedAbs;
  const amountTone = isIncoming
    ? 'text-[#15803D] dark:text-emerald-400'
    : 'text-[#667085] dark:text-slate-400';

  if (tx.purpose === 'booking_payment') {
    return {
      Icon: KeyRound,
      iconTone: 'text-[#1E3A8A] bg-[#EFF6FF] dark:bg-blue-950/50 dark:text-blue-300',
      typeLabel: 'Booking payment',
      amountText,
      amountTone,
    };
  }

  if (tx.purpose === 'provider_settlement') {
    return {
      Icon: Wallet,
      iconTone: 'text-[#15803D] bg-[#ECFDF5] dark:bg-emerald-950/50 dark:text-emerald-300',
      typeLabel: 'Provider settlement',
      amountText: `-${formattedAbs}`,
      amountTone: 'text-[#475469] dark:text-slate-300',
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
    iconTone: 'text-[#475469] bg-[#F1F5F9] dark:bg-slate-800 dark:text-slate-300',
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
    return { Icon: Settings, tone: 'text-[#475469] dark:text-slate-300' };
  }
  return { Icon: Activity, tone: 'text-[#64748B] dark:text-slate-400' };
}

function CategoryBarTooltip({
  active,
  payload,
  metric,
}: {
  active?: boolean;
  payload?: Array<{
    payload?: {
      category: string;
      unlocks: number;
      earnings: number;
      views: number;
      sharePct: number;
      color: string;
    };
  }>;
  metric: 'unlocks' | 'earnings';
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="admin-portal-root rounded-[6px] border border-[#E2E8F0] bg-white/98 px-3 py-2 text-[12px] shadow-[0_6px_20px_rgba(15,23,42,0.08)] backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/98">
      <div className="mb-1 flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.color }} />
        <span className="font-semibold text-[#101828] dark:text-slate-100">{row.category}</span>
        <span className="ml-auto font-medium text-[#667085] tabular-nums">{row.sharePct}% share</span>
      </div>
      <div className="space-y-0.5 text-[#475467] dark:text-slate-300">
        <div className="flex justify-between gap-4">
          <span>{metric === 'earnings' ? 'Revenue' : 'Paid unlocks'}</span>
          <span className="font-semibold text-[#101828] tabular-nums dark:text-white">
            {metric === 'earnings'
              ? formatInrExact(row.earnings)
              : row.unlocks.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Service views</span>
          <span className="font-medium tabular-nums">{row.views.toLocaleString('en-IN')}</span>
        </div>
      </div>
    </div>
  );
}

function PaymentDonutTooltip({
  active,
  payload,
  total,
}: {
  active?: boolean;
  payload?: Array<{
    payload?: {
      status: string;
      count: number;
      amountRupees: number;
      color: string;
    };
  }>;
  total: number;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const pct = total > 0 ? ((row.count / total) * 100).toFixed(1) : '0.0';
  return (
    <div className="admin-portal-root rounded-[6px] border border-[#E2E8F0] bg-white/98 px-3 py-2 text-[12px] shadow-[0_6px_20px_rgba(15,23,42,0.08)] backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/98">
      <div className="mb-1 flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.color }} />
        <span className="font-semibold text-[#101828] dark:text-slate-100">{row.status}</span>
        <span className="ml-auto font-medium text-[#667085] tabular-nums">{pct}%</span>
      </div>
      <div className="space-y-0.5 text-[#475467] dark:text-slate-300">
        <div className="flex justify-between gap-4">
          <span>Transactions</span>
          <span className="font-semibold text-[#101828] tabular-nums dark:text-white">
            {row.count.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Volume</span>
          <span className="font-medium tabular-nums">{formatInrExact(row.amountRupees)}</span>
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading dashboard metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <AdminSkeletonBlock key={i} className="h-[116px] w-full rounded-[8px]" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <AdminSkeletonBlock className="h-[330px] lg:col-span-8 rounded-[8px]" />
        <AdminSkeletonBlock className="h-[330px] lg:col-span-4 rounded-[8px]" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <AdminSkeletonBlock className="h-[300px] lg:col-span-6 rounded-[8px]" />
        <AdminSkeletonBlock className="h-[300px] lg:col-span-6 rounded-[8px]" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <AdminSkeletonBlock className="h-[268px] lg:col-span-6 rounded-[8px]" />
        <AdminSkeletonBlock className="h-[268px] lg:col-span-6 rounded-[8px]" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <AdminSkeletonBlock key={i} className="h-[76px] w-full rounded-[8px]" />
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
  const [visiblePerfCats, setVisiblePerfCats] = useState({
    food: true,
    ride: true,
    stay: true,
  });
  const [serviceMetric, setServiceMetric] = useState<ServiceMetricMode>('unlocks');
  const [visibleGrowthSeries, setVisibleGrowthSeries] = useState({
    users: true,
    providers: true,
  });
  const [categoryDistMetric, setCategoryDistMetric] = useState<'unlocks' | 'earnings'>('unlocks');
  const [hiddenPaymentStatuses, setHiddenPaymentStatuses] = useState<Record<string, boolean>>({});
  const [hoveredFunnelIdx, setHoveredFunnelIdx] = useState<number | null>(null);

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
  const cmpLabel = getComparisonLabel(range);
  const revGrowthPct = data.kpis.platformRevenueRupees.changePct;
  const revPositive = revGrowthPct > 0;
  const revNeutral = revGrowthPct === 0;

  // Map funnel stages strictly to requested copy + total service-view denominator colors
  const funnelStages = data.unlockFunnel.map((step, i) => ({
    ...step,
    displayName:
      i === 3 || step.stage.toLowerCase().includes('successful')
        ? 'Successful unlocks'
        : step.stage,
    barColor: FUNNEL_STAGE_COLORS[i] ?? step.color,
  }));

  // Aggregate category totals cleanly from the current range series
  const categoryTotalsRaw = data.series.reduce(
    (acc, pt) => {
      acc.food.unlocks += pt.foodUnlocks;
      acc.food.earnings += pt.foodEarnings;
      acc.food.views += pt.foodViews;
      acc.ride.unlocks += pt.rideUnlocks;
      acc.ride.earnings += pt.rideEarnings;
      acc.ride.views += pt.rideViews;
      acc.stay.unlocks += pt.stayUnlocks;
      acc.stay.earnings += pt.stayEarnings;
      acc.stay.views += pt.stayViews;
      return acc;
    },
    {
      food: { unlocks: 0, earnings: 0, views: 0 },
      ride: { unlocks: 0, earnings: 0, views: 0 },
      stay: { unlocks: 0, earnings: 0, views: 0 },
    },
  );
  const catDenominator =
    categoryDistMetric === 'earnings'
      ? Math.max(
          1,
          categoryTotalsRaw.food.earnings +
            categoryTotalsRaw.ride.earnings +
            categoryTotalsRaw.stay.earnings,
        )
      : Math.max(
          1,
          categoryTotalsRaw.food.unlocks +
            categoryTotalsRaw.ride.unlocks +
            categoryTotalsRaw.stay.unlocks,
        );

  const categoryDistData = [
    {
      category: 'Food',
      unlocks: categoryTotalsRaw.food.unlocks,
      earnings: categoryTotalsRaw.food.earnings,
      views: categoryTotalsRaw.food.views,
      value:
        categoryDistMetric === 'earnings'
          ? categoryTotalsRaw.food.earnings
          : categoryTotalsRaw.food.unlocks,
      sharePct: Math.round(
        ((categoryDistMetric === 'earnings'
          ? categoryTotalsRaw.food.earnings
          : categoryTotalsRaw.food.unlocks) /
          catDenominator) *
          100,
      ),
      color: CATEGORY_COLORS.Food,
    },
    {
      category: 'Ride',
      unlocks: categoryTotalsRaw.ride.unlocks,
      earnings: categoryTotalsRaw.ride.earnings,
      views: categoryTotalsRaw.ride.views,
      value:
        categoryDistMetric === 'earnings'
          ? categoryTotalsRaw.ride.earnings
          : categoryTotalsRaw.ride.unlocks,
      sharePct: Math.round(
        ((categoryDistMetric === 'earnings'
          ? categoryTotalsRaw.ride.earnings
          : categoryTotalsRaw.ride.unlocks) /
          catDenominator) *
          100,
      ),
      color: CATEGORY_COLORS.Ride,
    },
    {
      category: 'Stay',
      unlocks: categoryTotalsRaw.stay.unlocks,
      earnings: categoryTotalsRaw.stay.earnings,
      views: categoryTotalsRaw.stay.views,
      value:
        categoryDistMetric === 'earnings'
          ? categoryTotalsRaw.stay.earnings
          : categoryTotalsRaw.stay.unlocks,
      sharePct: Math.round(
        ((categoryDistMetric === 'earnings'
          ? categoryTotalsRaw.stay.earnings
          : categoryTotalsRaw.stay.unlocks) /
          catDenominator) *
          100,
      ),
      color: CATEGORY_COLORS.Stay,
    },
  ];

  // Semantic payment status colors: Successful green, Pending amber, Failed red, Refunded neutral grey
  const activePaymentStatuses = data.paymentStatusBreakdown.filter(
    (s) => !hiddenPaymentStatuses[s.status],
  );
  const visiblePaymentTotal = activePaymentStatuses.reduce((sum, s) => sum + s.count, 0);
  const fullPaymentTotal = data.paymentStatusBreakdown.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="w-full space-y-4">
      {/* 1. Dashboard Header (Unchanged structure, refined 6px control radii) */}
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
            <div className="inline-flex h-[36px] items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-700 dark:bg-slate-900">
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

          {/* Single compact date-range dropdown (36px height, 6px radius) */}
          <div className="relative" ref={rangeDropdownRef}>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={rangeMenuOpen}
              aria-label="Select date range"
              onClick={() => setRangeMenuOpen((o) => !o)}
              className="inline-flex h-[36px] items-center gap-2 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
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
                className="absolute right-0 z-40 mt-1.5 w-44 rounded-[8px] border border-[#E2E8F0] bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.1)] dark:border-slate-700 dark:bg-slate-900"
              >
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={range === opt.id}
                    onClick={() => handleRangeChange(opt.id)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors cursor-pointer',
                      range === opt.id
                        ? 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-[#475469] hover:bg-[#F6F7FA] hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800',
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
            className="inline-flex h-[36px] items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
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
              className="rounded-[6px]"
              onClick={() => handleRangeChange('7d')}
            >
              Reset to Last 7 days
            </Button>
          }
        />
      ) : (
        <>
          {/* 2. Primary KPI Cards (Compact Labels, Single-Row Comparison, Preserved Mesh Wash) */}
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
              comparisonLabel={cmpLabel}
              icon={Users}
              accentHex="#1E3A8A"
              sparklineData={data.kpis.totalUsers.sparkline}
              sparklinePoints={data.kpis.totalUsers.sparklinePoints}
              hoverHint="View customer accounts"
            />
            <AdminKpiCard
              index={1}
              to="/admin-portal/providers"
              title="Providers"
              value={data.kpis.totalProviders.value}
              changePct={data.kpis.totalProviders.changePct}
              comparisonLabel={cmpLabel}
              icon={Store}
              accentHex="#06B6D4"
              sparklineData={data.kpis.totalProviders.sparkline}
              sparklinePoints={data.kpis.totalProviders.sparklinePoints}
              hoverHint="Manage service providers"
            />
            <AdminKpiCard
              index={2}
              to="/admin-portal/bookings"
              title="Total bookings"
              value={data.kpis.paidDetailUnlocks.value}
              changePct={data.kpis.paidDetailUnlocks.changePct}
              comparisonLabel={cmpLabel}
              icon={KeyRound}
              accentHex="#7C3AED"
              sparklineData={data.kpis.paidDetailUnlocks.sparkline}
              sparklinePoints={data.kpis.paidDetailUnlocks.sparklinePoints}
              hoverHint="Manage bookings, OTP/QR logs & settlements"
            />
            <AdminKpiCard
              index={3}
              to="/admin-portal/transactions"
              title="Commission revenue"
              value={data.kpis.platformRevenueRupees.value}
              prefix="₹"
              sparklinePrefix="₹"
              changePct={data.kpis.platformRevenueRupees.changePct}
              comparisonLabel={cmpLabel}
              icon={IndianRupee}
              accentHex="#16A34A"
              sparklineData={data.kpis.platformRevenueRupees.sparkline}
              sparklinePoints={data.kpis.platformRevenueRupees.sparklinePoints}
              hoverHint="Raahi commission earnings across Food, Ride & Stay"
            />
          </section>

          {/* 3. Revenue Overview & Unlock Conversion */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Revenue Overview (Refined multi-series AreaChart, 1.85px strokes) */}
            <section className={cn(CARD_SURFACE_CLASS, 'flex flex-col lg:col-span-8')}>
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                    Revenue overview
                  </h2>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                    <span className="text-[22px] font-semibold leading-[28px] tracking-[-0.015em] text-[#101828] tabular-nums dark:text-slate-50">
                      <AdminAnimatedNumber
                        value={data.kpis.platformRevenueRupees.value}
                        prefix="₹"
                      />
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
                  </div>
                </div>

                {/* Compact clickable category legend */}
                <AdminChartLegend
                  ariaLabel="Toggle revenue category visibility"
                  items={[
                    { key: 'food', label: 'Food', color: CATEGORY_COLORS.Food, active: visibleRevCats.food },
                    { key: 'ride', label: 'Ride', color: CATEGORY_COLORS.Ride, active: visibleRevCats.ride },
                    { key: 'stay', label: 'Stay', color: CATEGORY_COLORS.Stay, active: visibleRevCats.stay },
                  ]}
                  onToggle={(k) =>
                    setVisibleRevCats((prev) => ({
                      ...prev,
                      [k as 'food' | 'ride' | 'stay']: !prev[k as 'food' | 'ride' | 'stay'],
                    }))
                  }
                />
              </div>

              <div className="h-[206px] w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.series}
                    margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="dashRevFood" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CATEGORY_COLORS.Food} stopOpacity={0.14} />
                        <stop offset="95%" stopColor={CATEGORY_COLORS.Food} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="dashRevRide" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CATEGORY_COLORS.Ride} stopOpacity={0.09} />
                        <stop offset="95%" stopColor={CATEGORY_COLORS.Ride} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="dashRevStay" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CATEGORY_COLORS.Stay} stopOpacity={0.07} />
                        <stop offset="95%" stopColor={CATEGORY_COLORS.Stay} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="#E2E8F0"
                      strokeOpacity={0.55}
                      vertical={false}
                      strokeDasharray="3 3"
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
                      width={58}
                    />
                    <Tooltip
                      cursor={{ stroke: '#94A3B8', strokeWidth: 1, strokeDasharray: '3 3' }}
                      content={<AdminChartTooltip format="currency" showTotal />}
                    />
                    {visibleRevCats.food && (
                      <Area
                        type="monotone"
                        dataKey="foodEarnings"
                        name="Food"
                        stroke={CATEGORY_COLORS.Food}
                        strokeWidth={1.85}
                        fill="url(#dashRevFood)"
                        activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 1.5, fill: CATEGORY_COLORS.Food }}
                        isAnimationActive={!sysReduced}
                        animationDuration={550}
                        animationEasing="ease-out"
                      />
                    )}
                    {visibleRevCats.ride && (
                      <Area
                        type="monotone"
                        dataKey="rideEarnings"
                        name="Ride"
                        stroke={CATEGORY_COLORS.Ride}
                        strokeWidth={1.85}
                        fill="url(#dashRevRide)"
                        activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 1.5, fill: CATEGORY_COLORS.Ride }}
                        isAnimationActive={!sysReduced}
                        animationDuration={550}
                        animationEasing="ease-out"
                      />
                    )}
                    {visibleRevCats.stay && (
                      <Area
                        type="monotone"
                        dataKey="stayEarnings"
                        name="Stay"
                        stroke={CATEGORY_COLORS.Stay}
                        strokeWidth={1.85}
                        fill="url(#dashRevStay)"
                        activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 1.5, fill: CATEGORY_COLORS.Stay }}
                        isAnimationActive={!sysReduced}
                        animationDuration={550}
                        animationEasing="ease-out"
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Unlock Conversion (Equal height with Revenue Overview, 22px metric, Lucide icons, 3px bars) */}
            <section className={cn(CARD_SURFACE_CLASS, 'flex flex-col lg:col-span-4')}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                  Booking Conversion
                </h2>
              </div>

              {funnelStages[3] && (
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-[22px] font-semibold leading-[28px] tracking-[-0.02em] text-[#101828] tabular-nums dark:text-slate-50">
                    {funnelStages[3].overallPct}%
                  </span>
                  <span className="text-[13px] font-normal text-[#667085] dark:text-slate-400">
                    overall rate
                  </span>
                </div>
              )}

              <div className="mt-3 flex flex-1 flex-col justify-between gap-1.5">
                {funnelStages.map((step, i) => {
                  const widthPct =
                    step.count > 0 ? Math.max(3, Math.min(100, step.overallPct)) : 0;
                  const showTooltip = hoveredFunnelIdx === i;
                  const StageIcon = FUNNEL_STAGE_ICONS[i] ?? Eye;
                  return (
                    <div
                      key={step.displayName}
                      tabIndex={0}
                      onMouseEnter={() => setHoveredFunnelIdx(i)}
                      onMouseLeave={() => setHoveredFunnelIdx(null)}
                      onFocus={() => setHoveredFunnelIdx(i)}
                      onBlur={() => setHoveredFunnelIdx(null)}
                      className="group relative -mx-2 rounded-[6px] px-2 py-1.5 transition-colors hover:bg-[#F8FAFC] focus-visible:bg-[#F8FAFC] focus:outline-none dark:hover:bg-slate-800/60 dark:focus-visible:bg-slate-800/60"
                    >
                      <div className="flex items-center justify-between gap-2 text-[13.5px]">
                        <span className="inline-flex min-w-0 items-center gap-2 font-medium text-[#334155] dark:text-slate-200">
                          <StageIcon
                            size={15}
                            strokeWidth={1.75}
                            style={{ color: step.barColor }}
                            className="shrink-0"
                          />
                          <span className="truncate">{step.displayName}</span>
                        </span>
                        <div className="flex shrink-0 items-center gap-2 tabular-nums">
                          <span className="w-[54px] text-right font-semibold text-[#101828] dark:text-white">
                            {step.count.toLocaleString('en-IN')}
                          </span>
                          <span className="w-[46px] text-right text-[12.5px] font-medium text-[#667085] dark:text-slate-400">
                            {step.overallPct}%
                          </span>
                        </div>
                      </div>

                      <div className="mt-1.5 h-[6px] w-full overflow-hidden rounded-[3px] bg-[#F1F5F9] dark:bg-slate-800">
                        <motion.div
                          key={`${range}-${step.displayName}`}
                          initial={sysReduced ? false : { width: 0 }}
                          animate={{ width: `${widthPct}%` }}
                          transition={{
                            duration: sysReduced ? 0 : 0.45,
                            delay: sysReduced ? 0 : i * 0.05,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          style={{ backgroundColor: step.barColor }}
                          className="h-full rounded-[3px]"
                        />
                      </div>

                      {showTooltip && (
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute -top-11 right-2 z-30 rounded-[6px] border border-[#E2E8F0] bg-white/98 px-2.5 py-1.5 text-[11.5px] shadow-[0_6px_18px_rgba(15,23,42,0.1)] dark:border-slate-700 dark:bg-slate-900"
                        >
                          <div className="flex items-center gap-3 whitespace-nowrap">
                            <span className="font-semibold text-[#101828] tabular-nums dark:text-slate-100">
                              {step.count.toLocaleString('en-IN')}
                            </span>
                            <span className="text-[#475467] tabular-nums dark:text-slate-300">
                              {step.overallPct}% overall
                            </span>
                            {i > 0 && (
                              <span className="font-medium text-[#15803D] tabular-nums dark:text-emerald-400">
                                {step.rateFromPrevPct}% from prev
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 4. Bottom Dashboard Graphs — Row A: Service Performance (Vertical Bars) & Platform Growth (Line Chart) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Service Performance */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-6')}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                    Service Performance
                  </h2>
                  <AdminChartLegend
                    ariaLabel="Toggle service performance category"
                    items={[
                      { key: 'food', label: 'Food', color: CATEGORY_COLORS.Food, active: visiblePerfCats.food },
                      { key: 'ride', label: 'Ride', color: CATEGORY_COLORS.Ride, active: visiblePerfCats.ride },
                      { key: 'stay', label: 'Stay', color: CATEGORY_COLORS.Stay, active: visiblePerfCats.stay },
                    ]}
                    onToggle={(k) =>
                      setVisiblePerfCats((prev) => ({
                        ...prev,
                        [k as 'food' | 'ride' | 'stay']: !prev[k as 'food' | 'ride' | 'stay'],
                      }))
                    }
                  />
                </div>
                <div className="inline-flex rounded-[6px] bg-[#F1F5F9] p-0.5 dark:bg-slate-800">
                  {SERVICE_METRIC_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setServiceMetric(tab.id)}
                      className={cn(
                        'rounded-[5px] px-2.5 py-1 text-[11.5px] font-medium transition-all cursor-pointer',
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

              <div className="h-[215px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.series}
                    barGap={4}
                    barCategoryGap="24%"
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E2E8F0" strokeOpacity={0.55} vertical={false} strokeDasharray="3 3" />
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
                      width={activeBarMap.isCurrency ? 58 : 40}
                      tickFormatter={(v) =>
                        activeBarMap.isCurrency
                          ? `₹${Number(v).toLocaleString('en-IN')}`
                          : String(v)
                      }
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(241,245,249,0.65)', stroke: 'none' }}
                      content={
                        <AdminChartTooltip
                          format={activeBarMap.isCurrency ? 'currency' : 'number'}
                          showTotal
                        />
                      }
                    />
                    {visiblePerfCats.food && (
                      <Bar
                        dataKey={activeBarMap.food}
                        name="Food"
                        fill={CATEGORY_COLORS.Food}
                        barSize={12}
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={!sysReduced}
                        animationDuration={500}
                      />
                    )}
                    {visiblePerfCats.ride && (
                      <Bar
                        dataKey={activeBarMap.ride}
                        name="Ride"
                        fill={CATEGORY_COLORS.Ride}
                        barSize={12}
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={!sysReduced}
                        animationDuration={500}
                      />
                    )}
                    {visiblePerfCats.stay && (
                      <Bar
                        dataKey={activeBarMap.stay}
                        name="Stay"
                        fill={CATEGORY_COLORS.Stay}
                        barSize={12}
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={!sysReduced}
                        animationDuration={500}
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Platform Growth (Area Chart with subtle gradient & clear points) */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-6')}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                  Platform Growth
                </h2>
                <AdminChartLegend
                  ariaLabel="Toggle platform growth series"
                  items={[
                    { key: 'users', label: 'New users', color: '#16A34A', active: visibleGrowthSeries.users },
                    { key: 'providers', label: 'Providers', color: '#7C3AED', active: visibleGrowthSeries.providers },
                  ]}
                  onToggle={(k) =>
                    setVisibleGrowthSeries((prev) => ({
                      ...prev,
                      [k as 'users' | 'providers']: !prev[k as 'users' | 'providers'],
                    }))
                  }
                />
              </div>

              <div className="h-[215px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.series}
                    margin={{ top: 8, right: 10, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="dashGrowthUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16A34A" stopOpacity={0.12} />
                        <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="dashGrowthPrv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.09} />
                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#E2E8F0" strokeOpacity={0.55} vertical={false} strokeDasharray="3 3" />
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
                      width={38}
                    />
                    <Tooltip
                      cursor={{ stroke: '#94A3B8', strokeWidth: 1, strokeDasharray: '3 3' }}
                      content={<AdminChartTooltip format="number" showTotal />}
                    />
                    {visibleGrowthSeries.users && (
                      <Area
                        type="monotone"
                        dataKey="usersGrowth"
                        name="New users"
                        stroke="#16A34A"
                        strokeWidth={1.85}
                        fill="url(#dashGrowthUsers)"
                        dot={{ r: 2.5, stroke: '#16A34A', strokeWidth: 1.5, fill: '#FFFFFF' }}
                        activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 1.5, fill: '#16A34A' }}
                        isAnimationActive={!sysReduced}
                        animationDuration={550}
                      />
                    )}
                    {visibleGrowthSeries.providers && (
                      <Area
                        type="monotone"
                        dataKey="providersGrowth"
                        name="Providers"
                        stroke="#7C3AED"
                        strokeWidth={1.85}
                        fill="url(#dashGrowthPrv)"
                        dot={{ r: 2.5, stroke: '#7C3AED', strokeWidth: 1.5, fill: '#FFFFFF' }}
                        activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 1.5, fill: '#7C3AED' }}
                        isAnimationActive={!sysReduced}
                        animationDuration={550}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* 5. Bottom Dashboard Graphs — Row B: Category Distribution (Horizontal Bar) & Payment Status (Donut) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Category Distribution (Horizontal Bar Chart) */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-6')}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                  Category Distribution
                </h2>
                <div className="inline-flex rounded-[6px] bg-[#F1F5F9] p-0.5 dark:bg-slate-800">
                  {(
                    [
                      { id: 'unlocks', label: 'Unlocks' },
                      { id: 'earnings', label: 'Revenue' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setCategoryDistMetric(mode.id)}
                      className={cn(
                        'rounded-[5px] px-2.5 py-1 text-[11.5px] font-medium transition-all cursor-pointer',
                        categoryDistMetric === mode.id
                          ? 'bg-white text-[#0F172A] shadow-2xs dark:bg-slate-700 dark:text-white'
                          : 'text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white',
                      )}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                <div className="h-[185px] w-full sm:col-span-7">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={categoryDistData}
                      layout="vertical"
                      margin={{ top: 6, right: 16, left: 0, bottom: 6 }}
                    >
                      <CartesianGrid stroke="#E2E8F0" strokeOpacity={0.55} horizontal={false} strokeDasharray="3 3" />
                      <XAxis
                        type="number"
                        tick={{ fontSize: 11.5, fill: '#667085' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) =>
                          categoryDistMetric === 'earnings'
                            ? `₹${Number(v).toLocaleString('en-IN')}`
                            : String(v)
                        }
                      />
                      <YAxis
                        type="category"
                        dataKey="category"
                        tick={{ fontSize: 12.5, fontWeight: 500, fill: '#334155' }}
                        axisLine={false}
                        tickLine={false}
                        width={44}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(241,245,249,0.55)' }}
                        content={<CategoryBarTooltip metric={categoryDistMetric} />}
                      />
                      <Bar
                        dataKey="value"
                        barSize={18}
                        radius={[0, 4, 4, 0]}
                        isAnimationActive={!sysReduced}
                        animationDuration={500}
                      >
                        {categoryDistData.map((entry) => (
                          <Cell key={entry.category} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Aligned values and percentages */}
                <div className="space-y-2 sm:col-span-5">
                  {categoryDistData.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between rounded-[6px] bg-[#F8FAFC] px-2.5 py-2 text-[12.5px] dark:bg-slate-800/60"
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#334155] dark:text-slate-200">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.category}
                      </span>
                      <div className="flex items-center gap-2.5 tabular-nums">
                        <span className="font-semibold text-[#101828] dark:text-white">
                          {categoryDistMetric === 'earnings'
                            ? formatInrExact(item.earnings)
                            : item.unlocks.toLocaleString('en-IN')}
                        </span>
                        <span className="w-[34px] text-right text-[12px] font-medium text-[#667085]">
                          {item.sharePct}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Payment Status (Refined Interactive Donut Chart with Semantic Colors) */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-6')}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                  Payment Status
                </h2>
                <span className="text-[12px] font-medium text-[#667085] tabular-nums dark:text-slate-400">
                  {fullPaymentTotal.toLocaleString('en-IN')} attempts
                </span>
              </div>

              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                <div className="relative h-[185px] w-full sm:col-span-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip content={<PaymentDonutTooltip total={visiblePaymentTotal} />} />
                      <Pie
                        data={activePaymentStatuses}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        innerRadius={54}
                        outerRadius={76}
                        paddingAngle={3}
                        cornerRadius={3}
                        stroke="none"
                        isAnimationActive={!sysReduced}
                        animationDuration={550}
                      >
                        {activePaymentStatuses.map((entry) => (
                          <Cell key={entry.status} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[18px] font-semibold leading-tight text-[#101828] tabular-nums dark:text-white">
                      <AdminAnimatedNumber value={visiblePaymentTotal} />
                    </span>
                    <span className="text-[12px] font-medium text-[#667085]">Payments</span>
                  </div>
                </div>

                {/* Clickable semantic legend with counts & share % */}
                <div className="space-y-2 sm:col-span-6">
                  {data.paymentStatusBreakdown.map((item) => {
                    const isHidden = Boolean(hiddenPaymentStatuses[item.status]);
                    const pct =
                      fullPaymentTotal > 0
                        ? ((item.count / fullPaymentTotal) * 100).toFixed(1)
                        : '0.0';
                    return (
                      <button
                        key={item.status}
                        type="button"
                        aria-pressed={!isHidden}
                        onClick={() =>
                          setHiddenPaymentStatuses((prev) => ({
                            ...prev,
                            [item.status]: !prev[item.status],
                          }))
                        }
                        className={cn(
                          'flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer',
                          isHidden
                            ? 'opacity-45 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50'
                            : 'bg-[#F8FAFC] hover:bg-[#F1F5F9] dark:bg-slate-800/60 dark:hover:bg-slate-800',
                        )}
                      >
                        <span className="inline-flex items-center gap-2 font-medium text-[#334155] dark:text-slate-200">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className={cn(isHidden && 'line-through')}>{item.status}</span>
                        </span>
                        <span className="flex items-center gap-2 tabular-nums">
                          <span className="font-semibold text-[#101828] dark:text-white">
                            {item.count.toLocaleString('en-IN')}
                          </span>
                          <span className="w-[40px] text-right text-[11px] text-[#667085]">
                            {pct}%
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* 6. Action Required Section */}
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
                    className="group flex items-center justify-between gap-3 rounded-[8px] bg-white p-4 shadow-[0_1px_6px_rgba(15,23,42,0.04)] transition-shadow duration-200 ease-out hover:shadow-[0_4px_16px_rgba(15,23,42,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:bg-slate-900"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px]',
                          needsAttention
                            ? 'bg-[#FFFBEB] text-[#D97706] dark:bg-amber-950/50 dark:text-amber-300'
                            : 'bg-[#F8FAFC] text-[#667085] dark:bg-slate-800 dark:text-slate-400',
                        )}
                      >
                        <Icon size={17} strokeWidth={1.75} />
                      </span>
                      <div>
                        <p className="text-[18px] font-semibold leading-tight text-[#101828] tabular-nums dark:text-white">
                          {op.count}
                        </p>
                        <p className="text-[12.5px] font-medium text-[#475467] dark:text-slate-300">
                          {op.label}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight
                      size={15}
                      className="text-[#94A3B8] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#1E3A8A]"
                    />
                  </Link>
                );
              })}
            </div>
          </section>

          {/* 7. Recent Activity (3 Borderless Cards, 8px Radius) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Recent Transactions */}
            <section className={cn(CARD_SURFACE_CLASS, 'lg:col-span-4')}>
              <div className="mb-3 flex items-center justify-between">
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
                      className="-mx-2 flex items-center justify-between gap-3 rounded-[6px] px-2 py-2.5 text-[13px] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px]',
                            vis.iconTone,
                          )}
                        >
                          <TxIcon size={15} strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0">
                          <p
                            title={tx.listingTitle}
                            className="truncate text-[13.5px] font-medium text-[#101828] dark:text-slate-100"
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
                            'adm-financial text-[13px]',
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
              <div className="mb-3 flex items-center justify-between">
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
                    className="-mx-2 flex items-center justify-between gap-3 rounded-[6px] px-2 py-2.5 text-[13px] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[12px] font-semibold text-[#1E3A8A] dark:bg-slate-800 dark:text-blue-300">
                        {u.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p
                          title={u.name}
                          className="truncate text-[13.5px] font-medium text-[#101828] dark:text-slate-100"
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
              <div className="mb-3 flex items-center justify-between">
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
              <ol className="relative ml-3 space-y-3.5 border-l border-[#E2E8F0] pl-5 dark:border-slate-800">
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
                          className="truncate text-[13px] font-medium text-[#101828] dark:text-slate-100"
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
