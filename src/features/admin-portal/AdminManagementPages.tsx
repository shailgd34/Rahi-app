import { useMemo, useState, type ReactNode } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from 'recharts';
import { CreditCard, Store, TrendingUp, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { useAdminAuthStore } from './useAdminAuthStore';
import { adminPortalService, type DashboardDateRange } from './adminPortalService';
import { AdminKpiCard, exportRowsToCsv, type AdminColumn } from './AdminPrimitives';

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
        <h1 className="text-[24px] font-semibold tracking-tight text-[#101828] dark:text-slate-100">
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

export function AdminAnalyticsPage() {
  const session = useAdminAuthStore((s) => s.session);
  const [range, setRange] = useState<DashboardDateRange>('30d');

  const data = useMemo(
    () => adminPortalService.getDashboardOverview(session, range),
    [session, range],
  );

  const cityBreakdown = [
    { city: 'Indore', food: 412, ride: 295, stay: 148 },
    { city: 'Bhopal', food: 268, ride: 190, stay: 94 },
    { city: 'Pune', food: 344, ride: 221, stay: 119 },
    { city: 'Jaipur', food: 215, ride: 162, stay: 78 },
  ];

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
    <div className="space-y-5">
      <PageHeader
        title="Analytics"
        subtitle="Unlock revenue velocity, category penetration, and funnel conversion."
        right={
          <>
            <div className="inline-flex rounded-[8px] bg-white p-1 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900">
              {(['7d', '30d', '90d', '12m'] as DashboardDateRange[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={cn(
                    'rounded-[6px] px-3 py-1.5 text-[12px] font-medium uppercase transition-colors cursor-pointer',
                    range === r
                      ? 'bg-[#EFF6FF] text-[#1E3A8A] dark:bg-blue-950/50 dark:text-blue-300'
                      : 'text-[#667085] hover:text-[#101828] dark:text-slate-400',
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
            <Button variant="secondary" size="sm" onClick={handleExport}>
              Export Report
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminKpiCard
          title="Unlock Earnings"
          value={data.kpis.platformRevenueRupees.value}
          prefix="₹"
          changePct={data.kpis.platformRevenueRupees.changePct}
          icon={CreditCard}
          accentHex="#1E3A8A"
          sparklineData={data.series.map((d) => d.revenueRupees)}
        />
        <AdminKpiCard
          title="Conversion Rate"
          value={24}
          suffix="%"
          changePct={3.2}
          icon={TrendingUp}
          accentHex="#15803D"
          sparklineData={[18, 19, 21, 20, 22, 23, 24]}
        />
        <AdminKpiCard
          title="Active Providers"
          value={data.kpis.totalProviders.value}
          changePct={data.kpis.totalProviders.changePct}
          icon={Store}
          accentHex="#7C3AED"
          sparklineData={data.series.map((d) => d.providersGrowth)}
        />
        <AdminKpiCard
          title="Paid Detail Unlocks"
          value={totalUnlocksCount}
          changePct={11.4}
          icon={Users}
          accentHex="#DB2777"
          sparklineData={data.series.map((d) => d.paidUnlocks)}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-[12px] bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
            Unlock Earnings by Category
          </h2>
          <p className="mb-4 text-[13px] text-[#667085] dark:text-slate-400">
            Food, Ride &amp; Stay earnings over the selected {range.toUpperCase()} window
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAECF0" strokeOpacity={0.6} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#667085' }} />
                <YAxis tick={{ fontSize: 12, fill: '#667085' }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="foodEarnings"
                  name="Food Earnings (₹)"
                  stroke="#1E3A8A"
                  strokeWidth={2}
                  fillOpacity={0.12}
                  fill="#1E3A8A"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="rideEarnings"
                  name="Ride Earnings (₹)"
                  stroke="#7C3AED"
                  strokeWidth={2}
                  fillOpacity={0.12}
                  fill="#7C3AED"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[12px] bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900">
          <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
            Top Cities by Category Demand
          </h2>
          <p className="mb-4 text-[13px] text-[#667085] dark:text-slate-400">
            Food (Royal Blue), Ride (Purple), and Stay (Pink) activity
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cityBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAECF0" strokeOpacity={0.6} />
                <XAxis dataKey="city" tick={{ fontSize: 12, fill: '#667085' }} />
                <YAxis tick={{ fontSize: 12, fill: '#667085' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="food" name="Food" fill="#1E3A8A" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="ride" name="Ride" fill="#7C3AED" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="stay" name="Stay" fill="#DB2777" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-[12px] bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900">
        <h2 className="text-[16px] font-medium text-[#101828] dark:text-slate-100">
          Customer &amp; Service Provider Cohort Growth
        </h2>
        <div className="mt-4 h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EAECF0" strokeOpacity={0.6} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#667085' }} />
              <YAxis tick={{ fontSize: 12, fill: '#667085' }} />
              <Tooltip />
              <Legend />
              <Area
                type="monotone"
                dataKey="usersGrowth"
                name="Customers"
                stroke="#15803D"
                strokeWidth={2}
                fillOpacity={0.12}
                fill="#15803D"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="providersGrowth"
                name="Providers"
                stroke="#7C3AED"
                strokeWidth={2}
                fillOpacity={0.08}
                fill="#7C3AED"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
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
