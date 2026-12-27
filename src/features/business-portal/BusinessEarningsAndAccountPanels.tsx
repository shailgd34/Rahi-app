import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  FileBarChart2,
  HelpCircle,
  Info,
  RefreshCcw,
  Save,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useBusinessOpsStore } from '@/stores/useBusinessOpsStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import { useProviderWorkspace } from './ProviderWorkspaceContext';

type DateRangeKey = 'today' | '7d' | '30d' | 'all';
type ChartGranularity = 'daily' | 'weekly' | 'monthly';

export function BusinessEarningsFullPanel() {
  const ctx = useProviderWorkspace();
  const language = usePreferencesStore((s) => s.language);
  const [range, setRange] = useState<DateRangeKey>('30d');
  const [granularity, setGranularity] = useState<ChartGranularity>('weekly');

  const scopedBookings = useMemo(() => {
    const list = ctx?.categoryBookings ?? [];
    if (range === 'all') return list;
    const now = Date.now();
    const cutoffDays = range === 'today' ? 1 : range === '7d' ? 7 : 30;
    const cutoffMs = now - cutoffDays * 86_400_000;
    const filtered = list.filter((b) => new Date(b.createdAt).getTime() >= cutoffMs);
    return filtered.length > 0 ? filtered : list;
  }, [ctx?.categoryBookings, range]);

  const metrics = useMemo(() => {
    let grossMinor = 0;
    let commissionMinor = 0;
    let netMinor = 0;
    let estimatedMinor = 0;
    let completedMinor = 0;
    let settledMinor = 0;
    let pendingSettlementMinor = 0;
    let refundedMinor = 0;
    let cancelledCount = 0;

    for (const b of scopedBookings) {
      if (b.bookingStatus === 'cancelled' || b.paymentStatus === 'refunded') {
        cancelledCount += 1;
        refundedMinor += b.totalPayableMinor;
        continue;
      }
      if (b.paymentStatus === 'paid') {
        grossMinor += b.totalPayableMinor;
        commissionMinor += b.platformFeeMinor;
        netMinor += b.providerEarningMinor;

        if (b.bookingStatus === 'completed' || b.bookingStatus === 'checked_out') {
          completedMinor += b.providerEarningMinor;
        } else {
          estimatedMinor += b.providerEarningMinor;
        }

        if (b.settlementStatus === 'settled') {
          settledMinor += b.providerEarningMinor;
        } else if (b.settlementStatus === 'pending') {
          pendingSettlementMinor += b.providerEarningMinor;
        }
      }
    }

    const commissionRatePct =
      grossMinor > 0 ? Math.round((commissionMinor / grossMinor) * 100) : 10;

    return {
      grossMinor,
      commissionMinor,
      netMinor,
      estimatedMinor,
      completedMinor,
      settledMinor,
      pendingSettlementMinor,
      refundedMinor,
      cancelledCount,
      commissionRatePct,
    };
  }, [scopedBookings]);

  const chartSeries = useMemo(() => {
    if (granularity === 'daily') {
      const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const vals = [180000, 240000, 195000, 320000, 410000, 560000, Math.max(metrics.netMinor, 290000)];
      const max = Math.max(...vals, 100000);
      return labels.map((l, idx) => ({
        label: l,
        amountMinor: vals[idx] ?? 0,
        pct: Math.round(((vals[idx] ?? 0) / max) * 100),
      }));
    }
    if (granularity === 'monthly') {
      const labels = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const vals = [1120000, 1380000, 1290000, 1650000, 1890000, Math.max(metrics.netMinor, 1980000)];
      const max = Math.max(...vals, 100000);
      return labels.map((l, idx) => ({
        label: l,
        amountMinor: vals[idx] ?? 0,
        pct: Math.round(((vals[idx] ?? 0) / max) * 100),
      }));
    }
    const labels = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'];
    const vals = [420000, 510000, 480000, Math.max(metrics.netMinor, 640000)];
    const max = Math.max(...vals, 100000);
    return labels.map((l, idx) => ({
      label: l,
      amountMinor: vals[idx] ?? 0,
      pct: Math.round(((vals[idx] ?? 0) / max) * 100),
    }));
  }, [granularity, metrics.netMinor]);

  if (!ctx) return null;
  const { workspace, categorySettlements } = ctx;

  return (
    <div className="space-y-5">
      {/* Header + Date Range Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold text-[#0F172A] dark:text-white">
            {workspace.shortLabel} Earnings &amp; Settlements
          </h2>
          <p className="text-[14px] text-[#475569] dark:text-slate-300">
            Simulated financial ledger · Clearly separates estimated, completed &amp; settled earnings
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              style={range === r.id ? { backgroundImage: workspace.gradientCss } : undefined}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer',
                range === r.id ? 'text-white' : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-300',
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Commission Formula Clarity Banner */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-[13.5px]"
        style={{ backgroundColor: workspace.subtleHex, borderColor: workspace.borderHex }}
      >
        <div className="flex items-center gap-2 font-medium text-[#0F172A]">
          <Info size={16} style={{ color: workspace.primaryHex }} className="shrink-0" />
          <span>
            <strong>Commission Formula:</strong> Customer pays ₹1,000 → Raahi commission at{' '}
            {metrics.commissionRatePct}% is ₹{metrics.commissionRatePct * 10} → Provider net earnings are ₹
            {1000 - metrics.commissionRatePct * 10} (simulated figures).
          </span>
        </div>
      </div>

      {/* 4 Key Financial Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[13.5px] font-medium text-[#475569] dark:text-slate-300">Gross Booking Revenue</p>
          <p className="mt-1.5 text-[24px] font-semibold text-[#0F172A] tabular-nums dark:text-white">
            {formatCurrencyMinor(metrics.grossMinor, 'INR', language)}
          </p>
          <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
            Commission deducted: {formatCurrencyMinor(metrics.commissionMinor, 'INR', language)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[13.5px] font-medium text-[#475569] dark:text-slate-300">Provider Net Earnings</p>
          <p className="mt-1.5 text-[24px] font-semibold text-[#15803D] tabular-nums dark:text-emerald-400">
            {formatCurrencyMinor(metrics.netMinor, 'INR', language)}
          </p>
          <p className="mt-1 text-[13px] text-[#475569] dark:text-slate-300">
            Completed: {formatCurrencyMinor(metrics.completedMinor, 'INR', language)} · Est: {formatCurrencyMinor(metrics.estimatedMinor, 'INR', language)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[13.5px] font-medium text-[#475569] dark:text-slate-300">Settled &amp; Pending Payouts</p>
          <p className="mt-1.5 text-[24px] font-semibold text-[#0F172A] tabular-nums dark:text-white">
            {formatCurrencyMinor(metrics.settledMinor, 'INR', language)}
          </p>
          <p className="mt-1 text-[13px] text-[#B45309] dark:text-amber-300">
            Pending payout: {formatCurrencyMinor(metrics.pendingSettlementMinor, 'INR', language)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[13.5px] font-medium text-[#475569] dark:text-slate-300">Refunds &amp; Cancellations</p>
          <p className="mt-1.5 text-[24px] font-semibold text-[#DC2626] tabular-nums dark:text-rose-400">
            {formatCurrencyMinor(metrics.refundedMinor, 'INR', language)}
          </p>
          <p className="mt-1 text-[13px] text-[#64748B] dark:text-slate-400">
            {metrics.cancelledCount} cancelled / refunded booking(s)
          </p>
        </div>
      </div>

      {/* Interactive Daily / Weekly / Monthly Earnings Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[17px] font-semibold text-[#0F172A] dark:text-white">
              Earnings Performance Chart
            </h3>
            <p className="text-[13.5px] text-[#475569] dark:text-slate-300">
              Switch granularity across Daily, Weekly, and Monthly views
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            {(['daily', 'weekly', 'monthly'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGranularity(g)}
                style={granularity === g ? { backgroundImage: workspace.gradientCss } : undefined}
                className={cn(
                  'rounded-lg px-3 py-1 text-[12.5px] font-semibold capitalize cursor-pointer',
                  granularity === g ? 'text-white' : 'text-[#475569] dark:text-slate-300',
                )}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex h-44 items-end gap-3 border-b border-slate-100 px-2 pb-3 dark:border-slate-800">
          {chartSeries.map((pt) => (
            <div key={pt.label} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-[12.5px] font-semibold text-[#334155] tabular-nums dark:text-slate-300">
                {formatCurrencyMinor(pt.amountMinor, 'INR', language)}
              </span>
              <div className="flex h-28 w-full max-w-[52px] items-end rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                <div
                  className="w-full rounded-md transition-all duration-300"
                  style={{
                    height: `${Math.max(pt.pct, 10)}%`,
                    backgroundImage: workspace.gradientCss,
                  }}
                />
              </div>
              <span className="text-[13px] font-semibold text-[#475569] dark:text-slate-300">
                {pt.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Booking-wise Earnings & Settlement Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Booking-wise Earnings &amp; Settlement Ledger ({scopedBookings.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-slate-50 text-[12px] font-semibold uppercase text-[#475569] dark:bg-slate-800/60 dark:text-slate-300">
              <tr>
                <th className="px-5 py-3">Booking</th>
                <th className="px-4 py-3">Customer Paid</th>
                <th className="px-4 py-3">Raahi Commission</th>
                <th className="px-4 py-3">Net Earning</th>
                <th className="px-4 py-3">Earning Type</th>
                <th className="px-5 py-3">Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {scopedBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    No transactions recorded for this filter yet.
                    {categorySettlements.length === 0 ? '' : ''}
                  </td>
                </tr>
              ) : (
                scopedBookings.map((b) => {
                  const isCancelled = b.bookingStatus === 'cancelled';
                  const isCompleted = b.bookingStatus === 'completed' || b.bookingStatus === 'checked_out';
                  return (
                    <tr key={b.id}>
                      <td className="px-5 py-3.5 font-semibold text-[#0F172A] dark:text-white">
                        <div>{b.bookingCode}</div>
                        <div className="text-[12px] font-normal text-[#64748B]">{b.listingTitle}</div>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        {formatCurrencyMinor(b.totalPayableMinor, 'INR', language)}
                      </td>
                      <td className="px-4 py-3.5 text-[#475569] tabular-nums dark:text-slate-300">
                        {isCancelled ? '₹0' : formatCurrencyMinor(b.platformFeeMinor, 'INR', language)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#15803D] tabular-nums dark:text-emerald-400">
                        {isCancelled ? 'Refunded' : formatCurrencyMinor(b.providerEarningMinor, 'INR', language)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-[12.5px] font-medium text-[#334155] dark:text-slate-300">
                          {isCancelled ? 'Cancelled' : isCompleted ? 'Completed' : 'Estimated'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold capitalize',
                            isCancelled
                              ? 'bg-rose-50 text-[#DC2626]'
                              : b.settlementStatus === 'settled'
                                ? 'bg-emerald-50 text-[#15803D]'
                                : 'bg-amber-50 text-[#B45309]',
                          )}
                        >
                          {isCancelled ? 'refunded' : b.settlementStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function BusinessAccountAndReportsPanel({ moduleId }: { moduleId: string }) {
  const ctx = useProviderWorkspace();
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);
  const addToast = useUIStore((s) => s.addToast);
  const { kitchenHoursByEst, updateKitchenHours, settings, updateSettings } =
    useBusinessOpsStore();

  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');

  if (!ctx) return null;
  const { workspace, provider, categoryBookings, categoryListings, foodEstablishments } = ctx;

  if (moduleId === 'reports') {
    const completed = categoryBookings.filter((b) => b.bookingStatus === 'completed');
    const cancelled = categoryBookings.filter((b) => b.bookingStatus === 'cancelled');
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-semibold text-[#0F172A] dark:text-white">
              {workspace.shortLabel} Reports &amp; Booking History
            </h2>
            <p className="text-[14px] text-[#475569] dark:text-slate-300">
              Complete operational history across {categoryBookings.length} {workspace.shortLabel.toLowerCase()} bookings
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              addToast({
                title: 'Report Summary Ready',
                description: 'Prototype CSV/PDF download simulated cleanly.',
                variant: 'success',
              })
            }
            style={{ backgroundImage: workspace.gradientCss }}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-[13.5px] font-semibold text-white cursor-pointer"
          >
            <FileBarChart2 size={16} /> Export Summary
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[13.5px] font-medium text-[#475569]">Completed Orders / Trips</p>
            <p className="mt-1 text-[24px] font-semibold text-[#0F172A] dark:text-white">{completed.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[13.5px] font-medium text-[#475569]">Cancelled / Refunded</p>
            <p className="mt-1 text-[24px] font-semibold text-[#DC2626]">{cancelled.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[13.5px] font-medium text-[#475569]">Active Catalog Services</p>
            <p className="mt-1 text-[24px] font-semibold text-[#0F172A] dark:text-white">
              {categoryListings.filter((l) => l.status === 'active').length}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
              Full Booking History
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {categoryBookings.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-white">
                    {b.bookingCode} · {b.listingTitle}
                  </p>
                  <p className="text-[13px] text-[#64748B]">
                    {formatDateTime(b.createdAt, 'dd MMM yyyy · hh:mm a', language)} · {b.serviceSummary}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-[#15803D] tabular-nums">
                    {formatCurrencyMinor(b.providerEarningMinor, 'INR', language)}
                  </p>
                  <p className="text-[12px] font-medium capitalize text-[#475569]">
                    {b.bookingStatus.replace(/_/g, ' ')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'notifications') {
    const sampleItems = [
      {
        id: 'bn-1',
        title: `New ${workspace.shortLabel} activity`,
        body: `${categoryBookings.length} booking(s) tracked in ${workspace.workspaceLabel}`,
        time: '5m',
        unread: true,
      },
      {
        id: 'bn-2',
        title: 'Settlement schedule synced',
        body: 'Completed customer bookings settle directly to your linked payout bank.',
        time: '2h',
        unread: false,
      },
    ];
    return (
      <div className="space-y-4">
        <h2 className="text-[20px] font-semibold text-[#0F172A] dark:text-white">
          Business Notifications
        </h2>
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {sampleItems.map((n) => (
            <div key={n.id} className={cn('flex items-start gap-3 px-5 py-4', n.unread && 'bg-slate-50/70 dark:bg-slate-800/30')}>
              <span
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: workspace.subtleHex }}
              >
                <Bell size={18} style={{ color: workspace.primaryHex }} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-[#0F172A] dark:text-white">{n.title}</p>
                <p className="text-[14px] text-[#475569] dark:text-slate-300">{n.body}</p>
              </div>
              <span className="text-[12.5px] font-medium text-[#64748B]">{n.time}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (moduleId === 'profile') {
    const hoursList = Object.values(kitchenHoursByEst);
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-4">
            <img
              src={provider?.avatarUrl || currentUser?.avatarUrl || '/assets/providers/provider-meera.jpg'}
              alt=""
              className="h-16 w-16 rounded-full object-cover object-top"
            />
            <div>
              <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold', workspace.tintBadgeClass)}>
                <ShieldCheck size={13} /> {provider?.verificationStatus === 'approved' ? 'Verified Partner' : 'Pending KYC'}
              </span>
              <h2 className="mt-1 text-[20px] font-semibold text-[#0F172A] dark:text-white">
                {provider?.businessName || provider?.displayName || currentUser?.name || 'Raahi Partner'}
              </h2>
              <p className="text-[14px] text-[#475569] dark:text-slate-300">
                <Building2 size={14} className="mr-1 inline" />
                City: {provider?.city || 'Indore'} · Active Categories: Food, Stay, Ride
              </p>
            </div>
          </div>
        </div>

        {/* Editable Opening Hours for Food Kitchens */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-[16px] font-semibold text-[#0F172A] dark:text-white">
            Opening Hours &amp; Kitchen Schedule ({Math.max(hoursList.length, foodEstablishments.length)})
          </h3>
          <div className="space-y-2.5">
            {hoursList.map((k) => (
              <div
                key={k.establishmentId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
              >
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-white">{k.name}</p>
                  <p className="text-[13px] text-[#64748B]">
                    {k.from} – {k.until} · {k.isOpenNow ? 'Open for Orders' : 'Closed'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={k.from}
                    onChange={(e) => updateKitchenHours(k.establishmentId, { from: e.target.value })}
                    className="h-9 rounded-lg border border-slate-200 px-2 text-[13px] dark:border-slate-700 dark:bg-slate-950"
                  />
                  <input
                    type="time"
                    value={k.until}
                    onChange={(e) => updateKitchenHours(k.establishmentId, { until: e.target.value })}
                    className="h-9 rounded-lg border border-slate-200 px-2 text-[13px] dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => updateKitchenHours(k.establishmentId, { isOpenNow: !k.isOpenNow })}
                    className={cn(
                      'h-9 rounded-lg px-3 text-[12.5px] font-semibold cursor-pointer',
                      k.isOpenNow ? 'bg-emerald-50 text-[#15803D]' : 'bg-rose-50 text-[#DC2626]',
                    )}
                  >
                    {k.isOpenNow ? 'Open' : 'Closed'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'settings') {
    return (
      <div className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-[20px] font-semibold text-[#0F172A] dark:text-white">
          Business Portal Settings
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {(
            [
              {
                key: 'autoAcceptOrders' as const,
                title: 'Auto-accept confirmed bookings',
                desc: 'Automatically move paid incoming orders into Confirmed / Preparing.',
              },
              {
                key: 'instantReservationAlerts' as const,
                title: 'Instant booking & desk alerts',
                desc: 'Highlight new food orders, stay check-ins, and taxi requests immediately.',
              },
              {
                key: 'smsAlertsEnabled' as const,
                title: 'SMS & OTP backup notifications',
                desc: 'Keep partner contact fallback active for customer verification.',
              },
            ] as const
          ).map((row) => (
            <label key={row.key} className="flex items-center justify-between gap-4 py-3.5 cursor-pointer">
              <div>
                <p className="text-[15px] font-semibold text-[#0F172A] dark:text-white">{row.title}</p>
                <p className="text-[13.5px] text-[#475569] dark:text-slate-300">{row.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings[row.key]}
                onChange={(e) => {
                  updateSettings({ [row.key]: e.target.checked });
                  addToast({ title: 'Setting updated', variant: 'success' });
                }}
                className="h-5 w-5 accent-[#1E3A8A] cursor-pointer"
              />
            </label>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <p className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              <Wallet size={15} className="mr-1 inline" /> Payout Schedule
            </p>
            <p className="text-[13.5px] text-[#475569]">Choose how settled earnings transfer</p>
          </div>
          <select
            value={settings.payoutSchedule}
            onChange={(e) =>
              updateSettings({ payoutSchedule: e.target.value as 'daily' | 'weekly' })
            }
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-[13.5px] font-medium dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="daily">Daily Settlement</option>
            <option value="weekly">Weekly Settlement</option>
          </select>
        </div>
      </div>
    );
  }

  // Help & Support inside Business Portal
  return (
    <div className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2">
        <HelpCircle size={20} style={{ color: workspace.primaryHex }} />
        <h2 className="text-[20px] font-semibold text-[#0F172A] dark:text-white">
          Partner Help &amp; Support
        </h2>
      </div>
      <p className="text-[14px] text-[#475569] dark:text-slate-300">
        Need help with payouts, room inventory synchronization, or OTP verification? Submit a request below.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!supportSubject.trim()) return;
          addToast({
            title: 'Support ticket raised',
            description: `Ticket logged for "${supportSubject.trim()}".`,
            variant: 'success',
          });
          setSupportSubject('');
          setSupportMessage('');
        }}
        className="space-y-3"
      >
        <input
          type="text"
          placeholder="Subject (e.g., Settlement delay, Menu update)"
          value={supportSubject}
          onChange={(e) => setSupportSubject(e.target.value)}
          className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-[14px] dark:border-slate-700 dark:bg-slate-950"
        />
        <textarea
          rows={3}
          placeholder="Describe your issue..."
          value={supportMessage}
          onChange={(e) => setSupportMessage(e.target.value)}
          className="w-full rounded-xl border border-slate-200 p-3.5 text-[14px] dark:border-slate-700 dark:bg-slate-950"
        />
        <button
          type="submit"
          style={{ backgroundImage: workspace.gradientCss }}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-[14px] font-semibold text-white cursor-pointer"
        >
          <Save size={15} /> Submit Request
        </button>
      </form>
      <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[13px] text-[#475569] dark:bg-slate-800 dark:text-slate-300">
        <RefreshCcw size={14} className="shrink-0" />
        <span>
          Mobile Provider App &amp; Business Web Portal share synchronized local prototype state.
        </span>
      </div>
      <div className="flex items-center gap-2 text-[12.5px] text-[#64748B]">
        <CheckCircle2 size={14} className="text-[#15803D]" />
        <Clock size={14} className="ml-2" />
        <ArrowDownRight size={14} className="ml-2" />
        <AlertCircle size={14} className="ml-2" />
        <span>Simulated demo support queue active.</span>
      </div>
    </div>
  );
}
