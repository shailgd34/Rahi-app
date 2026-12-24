import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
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
import { CreditCard, Store, TrendingUp, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { useAdminAuthStore } from './useAdminAuthStore';
import { adminPortalService, type DashboardDateRange } from './adminPortalService';
import {
  AdminAnimatedNumber,
  AdminKpiCard,
  AdminSkeletonBlock,
  exportRowsToCsv,
  type AdminColumn,
} from './AdminPrimitives';
import { AdminChartLegend, AdminChartTooltip } from './AdminChartsShared';

function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="adm-page-title text-[#101828] dark:text-slate-100">
          {title}
        </h1>
        <p className="mt-0.5 text-[14px] font-normal text-[#667085] dark:text-slate-400">
          {subtitle}
        </p>
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

const ANALYTICS_CARD_CLASS =
  'rounded-[8px] bg-white p-4 sm:p-[18px] shadow-[0_1px_6px_rgba(15,23,42,0.04)] transition-shadow duration-200 ease-out hover:shadow-[0_4px_16px_rgba(15,23,42,0.08)] dark:bg-slate-900';

export function AdminAnalyticsPage() {
  const session = useAdminAuthStore((s) => s.session);
  const sysReduced = useReducedMotion();
  const [range, setRange] = useState<DashboardDateRange>('30d');
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [visibleRevCats, setVisibleRevCats] = useState({
    food: true,
    ride: true,
    stay: true,
  });
  const [visibleCityCats, setVisibleCityCats] = useState({
    food: true,
    ride: true,
    stay: true,
  });
  const [visibleCohortSeries, setVisibleCohortSeries] = useState({
    users: true,
    providers: true,
  });

  const handleRangeChange = (next: DashboardDateRange) => {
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

  const data = useMemo(
    () => adminPortalService.getDashboardOverview(session, range),
    [session, range],
  );

  const cityBreakdown = useMemo(
    () => [
      { city: 'Indore', food: 412, ride: 295, stay: 148 },
      { city: 'Bhopal', food: 268, ride: 190, stay: 94 },
      { city: 'Pune', food: 344, ride: 221, stay: 119 },
      { city: 'Jaipur', food: 215, ride: 162, stay: 78 },
    ],
    [],
  );

  const totalCityDemand = cityBreakdown.reduce(
    (sum, c) =>
      sum +
      (visibleCityCats.food ? c.food : 0) +
      (visibleCityCats.ride ? c.ride : 0) +
      (visibleCityCats.stay ? c.stay : 0),
    0,
  );

  const totalCohortCustomers = data.series.reduce((sum, s) => sum + s.usersGrowth, 0);
  const totalCohortProviders = data.series.reduce((sum, s) => sum + s.providersGrowth, 0);

  const handleExport = () => {
    const cols: AdminColumn<{
      id: string;
      label: string;
      revenue: number;
      commission: number;
      bookings: number;
    }>[] = [
      { id: 'label', header: 'Period', sortValue: (r) => r.label, cell: (r) => r.label },
      { id: 'revenue', header: 'Unlock Revenue (INR)', sortValue: (r) => r.revenue, cell: (r) => r.revenue },
      { id: 'commission', header: 'Plan Fees (INR)', sortValue: (r) => r.commission, cell: (r) => r.commission },
      { id: 'bookings', header: 'Paid Unlocks', sortValue: (r) => r.bookings, cell: (r) => r.bookings },
    ];
    exportRowsToCsv(
      `rahi-analytics-${range}.csv`,
      cols,
      data.series.map((r, i) => ({
        id: String(i),
        label: r.label,
        revenue: r.revenueRupees,
        commission: r.commissionRupees,
        bookings: r.bookings,
      })),
    );
  };

  const totalUnlocksCount = data.series.reduce((acc, s) => acc + s.paidUnlocks, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Analytics"
        subtitle="Unlock revenue velocity, category penetration, and funnel conversion."
        right={
          <>
            <div className="inline-flex rounded-[6px] bg-white p-0.5 shadow-[0_1px_4px_rgba(15,23,42,0.05)] dark:bg-slate-900">
              {(
                [
                  { id: '7d', label: '7 days' },
                  { id: '30d', label: '30 days' },
                  { id: '90d', label: '90 days' },
                  { id: '12m', label: '12 months' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleRangeChange(r.id)}
                  className={cn(
                    'rounded-[5px] px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer',
                    range === r.id
                      ? 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/50 dark:text-blue-300'
                      : 'text-[#667085] hover:text-[#101828] dark:text-slate-400',
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <Button variant="secondary" size="sm" className="rounded-[6px]" onClick={handleExport}>
              Export Report
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminKpiCard
          index={0}
          title="Unlock Earnings"
          value={data.kpis.platformRevenueRupees.value}
          prefix="₹"
          changePct={data.kpis.platformRevenueRupees.changePct}
          icon={CreditCard}
          accentHex="#1E3A8A"
          sparklineData={data.series.map((d) => d.revenueRupees)}
        />
        <AdminKpiCard
          index={1}
          title="Conversion Rate"
          value={24}
          suffix="%"
          changePct={3.2}
          icon={TrendingUp}
          accentHex="#15803D"
          sparklineData={[18, 19, 21, 20, 22, 23, 24]}
        />
        <AdminKpiCard
          index={2}
          title="Active Providers"
          value={data.kpis.totalProviders.value}
          changePct={data.kpis.totalProviders.changePct}
          icon={Store}
          accentHex="#7C3AED"
          sparklineData={data.series.map((d) => d.providersGrowth)}
        />
        <AdminKpiCard
          index={3}
          title="Paid Detail Unlocks"
          value={totalUnlocksCount}
          changePct={11.4}
          icon={Users}
          accentHex="#DB2777"
          sparklineData={data.series.map((d) => d.paidUnlocks)}
        />
      </div>

      {isTransitioning ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading analytics charts">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <AdminSkeletonBlock className="h-[310px] w-full rounded-[8px]" />
            <AdminSkeletonBlock className="h-[310px] w-full rounded-[8px]" />
          </div>
          <AdminSkeletonBlock className="h-[290px] w-full rounded-[8px]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Unlock Earnings by Category */}
            <section className={ANALYTICS_CARD_CLASS}>
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                    Unlock Earnings by Category
                  </h2>
                  <p className="mt-1 text-[20px] font-semibold leading-tight text-[#101828] tabular-nums dark:text-slate-50">
                    <AdminAnimatedNumber
                      value={data.kpis.platformRevenueRupees.value}
                      prefix="₹"
                    />
                  </p>
                </div>
                <AdminChartLegend
                  ariaLabel="Toggle unlock earnings category"
                  items={[
                    { key: 'food', label: 'Food', color: '#1E3A8A', active: visibleRevCats.food },
                    { key: 'ride', label: 'Ride', color: '#7C3AED', active: visibleRevCats.ride },
                    { key: 'stay', label: 'Stay', color: '#EC4899', active: visibleRevCats.stay },
                  ]}
                  onToggle={(k) =>
                    setVisibleRevCats((prev) => ({
                      ...prev,
                      [k as 'food' | 'ride' | 'stay']: !prev[k as 'food' | 'ride' | 'stay'],
                    }))
                  }
                />
              </div>

              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.series} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="anRevFood" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="anRevRide" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.09} />
                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="anRevStay" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EC4899" stopOpacity={0.07} />
                        <stop offset="95%" stopColor="#EC4899" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#E2E8F0" strokeOpacity={0.55} vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      dy={6}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                      tickFormatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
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
                        stroke="#1E3A8A"
                        strokeWidth={1.85}
                        fill="url(#anRevFood)"
                        activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 1.5, fill: '#1E3A8A' }}
                        isAnimationActive={!sysReduced}
                        animationDuration={550}
                      />
                    )}
                    {visibleRevCats.ride && (
                      <Area
                        type="monotone"
                        dataKey="rideEarnings"
                        name="Ride"
                        stroke="#7C3AED"
                        strokeWidth={1.85}
                        fill="url(#anRevRide)"
                        activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 1.5, fill: '#7C3AED' }}
                        isAnimationActive={!sysReduced}
                        animationDuration={550}
                      />
                    )}
                    {visibleRevCats.stay && (
                      <Area
                        type="monotone"
                        dataKey="stayEarnings"
                        name="Stay"
                        stroke="#EC4899"
                        strokeWidth={1.85}
                        fill="url(#anRevStay)"
                        activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 1.5, fill: '#EC4899' }}
                        isAnimationActive={!sysReduced}
                        animationDuration={550}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Top Cities by Category Demand */}
            <section className={ANALYTICS_CARD_CLASS}>
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                    Top Cities by Category Demand
                  </h2>
                  <p className="mt-1 text-[20px] font-semibold leading-tight text-[#101828] tabular-nums dark:text-slate-50">
                    <AdminAnimatedNumber value={totalCityDemand} />{' '}
                    <span className="text-[12.5px] font-normal text-[#667085]">requests</span>
                  </p>
                </div>
                <AdminChartLegend
                  ariaLabel="Toggle city demand category"
                  items={[
                    { key: 'food', label: 'Food', color: '#1E3A8A', active: visibleCityCats.food },
                    { key: 'ride', label: 'Ride', color: '#7C3AED', active: visibleCityCats.ride },
                    { key: 'stay', label: 'Stay', color: '#EC4899', active: visibleCityCats.stay },
                  ]}
                  onToggle={(k) =>
                    setVisibleCityCats((prev) => ({
                      ...prev,
                      [k as 'food' | 'ride' | 'stay']: !prev[k as 'food' | 'ride' | 'stay'],
                    }))
                  }
                />
              </div>

              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={cityBreakdown}
                    barGap={4}
                    barCategoryGap="24%"
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E2E8F0" strokeOpacity={0.55} vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="city"
                      tick={{ fontSize: 12.5, fontWeight: 500, fill: '#334155' }}
                      axisLine={false}
                      tickLine={false}
                      dy={6}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#667085' }}
                      axisLine={false}
                      tickLine={false}
                      width={38}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(241,245,249,0.65)', stroke: 'none' }}
                      content={<AdminChartTooltip format="number" showTotal />}
                    />
                    {visibleCityCats.food && (
                      <Bar
                        dataKey="food"
                        name="Food"
                        fill="#1E3A8A"
                        barSize={12}
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={!sysReduced}
                        animationDuration={500}
                      />
                    )}
                    {visibleCityCats.ride && (
                      <Bar
                        dataKey="ride"
                        name="Ride"
                        fill="#7C3AED"
                        barSize={12}
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={!sysReduced}
                        animationDuration={500}
                      />
                    )}
                    {visibleCityCats.stay && (
                      <Bar
                        dataKey="stay"
                        name="Stay"
                        fill="#EC4899"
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
          </div>

          {/* Customer & Service Provider Cohort Growth */}
          <section className={ANALYTICS_CARD_CLASS}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="adm-section-title text-[#101828] dark:text-slate-100">
                  Customer &amp; Service Provider Cohort Growth
                </h2>
                <span className="text-[12.5px] font-medium text-[#667085] tabular-nums dark:text-slate-400">
                  {totalCohortCustomers.toLocaleString('en-IN')} customers ·{' '}
                  {totalCohortProviders.toLocaleString('en-IN')} providers
                </span>
              </div>
              <AdminChartLegend
                ariaLabel="Toggle cohort growth series"
                items={[
                  { key: 'users', label: 'Customers', color: '#16A34A', active: visibleCohortSeries.users },
                  { key: 'providers', label: 'Providers', color: '#7C3AED', active: visibleCohortSeries.providers },
                ]}
                onToggle={(k) =>
                  setVisibleCohortSeries((prev) => ({
                    ...prev,
                    [k as 'users' | 'providers']: !prev[k as 'users' | 'providers'],
                  }))
                }
              />
            </div>

            <div className="h-[225px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.series} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="anCohortCust" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16A34A" stopOpacity={0.12} />
                      <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="anCohortPrv" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.09} />
                      <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#E2E8F0" strokeOpacity={0.55} vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#667085' }}
                    axisLine={false}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#667085' }}
                    axisLine={false}
                    tickLine={false}
                    width={38}
                  />
                  <Tooltip
                    cursor={{ stroke: '#94A3B8', strokeWidth: 1, strokeDasharray: '3 3' }}
                    content={<AdminChartTooltip format="number" showTotal />}
                  />
                  {visibleCohortSeries.users && (
                    <Area
                      type="monotone"
                      dataKey="usersGrowth"
                      name="Customers"
                      stroke="#16A34A"
                      strokeWidth={1.85}
                      fill="url(#anCohortCust)"
                      dot={{ r: 2.5, stroke: '#16A34A', strokeWidth: 1.5, fill: '#FFFFFF' }}
                      activeDot={{ r: 4.5, stroke: '#FFFFFF', strokeWidth: 1.5, fill: '#16A34A' }}
                      isAnimationActive={!sysReduced}
                      animationDuration={550}
                    />
                  )}
                  {visibleCohortSeries.providers && (
                    <Area
                      type="monotone"
                      dataKey="providersGrowth"
                      name="Providers"
                      stroke="#7C3AED"
                      strokeWidth={1.85}
                      fill="url(#anCohortPrv)"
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
        </>
      )}
    </div>
  );
}

export {
  AdminCustomersPage as AdminUsersPage,
  AdminCustomerDetailPage,
} from './AdminCustomersPages';
export {
  AdminProvidersPage,
  AdminProviderDetailPage,
} from './AdminProvidersPages';
export {
  AdminVerificationsPage,
  AdminVerificationDetailPage,
} from './AdminVerificationsPages';
export {
  AdminListingsPage,
  AdminListingDetailPage,
} from './AdminListingsPages';
export {
  AdminUnlocksPage,
  AdminUnlocksPage as AdminBookingsPage,
  AdminUnlockDetailPage,
  AdminDisputeDetailPage,
} from './AdminUnlocksPages';
export {
  AdminReviewsPage,
  AdminReviewDetailPage,
  AdminTransactionsPage,
  AdminTransactionDetailPage,
  AdminWalletsPage,
  AdminWalletDetailPage,
  AdminReferralsPage,
  AdminReferralDetailPage,
  AdminSupportPage,
  AdminSupportDetailPage,
  AdminNotificationsPage,
  AdminReportsPage,
  AdminReportDetailPage,
} from './AdminOperationsPages';
export {
  AdminAuditLogsPage,
  AdminSettingsPage,
  AdminRolesPage,
} from './AdminSystemPages';
