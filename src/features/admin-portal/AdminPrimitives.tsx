import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react';
import { Line, LineChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleMinus,
  Clock,
  Columns3,
  Download,
  Inbox,
  ListFilter,
  MoreHorizontal,
  Pause,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldBan,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

/**
 * Animated count-up metric for KPI cards (respecting reduced motion)
 */
export function AdminAnimatedNumber({
  value,
  prefix = '',
  suffix = '',
}: {
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  const sysReduced = useReducedMotion();
  const hasPlayed = useRef(false);
  const [display, setDisplay] = useState(sysReduced ? value : 0);
  const mv = useMotionValue(0);

  useEffect(() => {
    if (sysReduced) {
      setDisplay(value);
      return;
    }
    const start = hasPlayed.current ? display : 0;
    mv.set(start);
    hasPlayed.current = true;
    const controls = animate(mv, value, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, sysReduced]);

  return (
    <span className="tabular-nums">
      {prefix}
      {display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

export interface AdminKpiCardProps {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  changePct: number;
  comparisonLabel?: string;
  icon: LucideIcon;
  accentHex?: string;
  sparklineData: number[];
  sparklinePoints?: Array<{ label: string; val: number }>;
  sparklinePrefix?: string;
  hoverHint?: string;
  index?: number;
  to?: string;
}

/**
 * Minimal elevated KPI Card with subtle top-right mesh glow, coloured outline icon,
 * stacked growth comparison, and animated Recharts LineChart sparkline.
 */
export function AdminKpiCard({
  title,
  value,
  prefix = '',
  suffix = '',
  changePct,
  comparisonLabel,
  icon: Icon,
  accentHex = '#1E3A8A',
  sparklineData,
  sparklinePoints,
  sparklinePrefix = '',
  hoverHint,
  index = 0,
  to,
}: AdminKpiCardProps) {
  const sysReduced = useReducedMotion();
  const [entered, setEntered] = useState(() => Boolean(sysReduced));

  useEffect(() => {
    if (sysReduced) {
      setEntered(true);
      return;
    }
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [sysReduced]);

  const isPositive = changePct >= 0;
  const chartRows =
    sparklinePoints && sparklinePoints.length > 0
      ? sparklinePoints
      : sparklineData.map((v, i) => ({
          label: `P${i + 1}`,
          val: v,
        }));
  const delay = index * 0.04;
  const animKey = chartRows.map((r) => `${r.label}:${r.val}`).join('|');

  const cardInner = (
    <motion.div
      initial={false}
      animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
      whileHover={sysReduced ? undefined : { y: -2 }}
      whileTap={sysReduced ? undefined : { scale: 0.99 }}
      transition={{ duration: 0.25, delay: entered ? delay : 0, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'group relative overflow-visible rounded-[8px] bg-white p-4 shadow-[0_1px_6px_rgba(15,23,42,0.04)] transition-shadow duration-200 ease-out hover:shadow-[0_4px_16px_rgba(15,23,42,0.08)] dark:bg-slate-900',
        to && 'cursor-pointer',
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[8px] opacity-90 transition-opacity duration-200 group-hover:opacity-100 dark:opacity-35"
        style={{
          backgroundImage: [
            `radial-gradient(62% 58% at 100% 0%, ${accentHex}21 0%, ${accentHex}0A 44%, transparent 74%)`,
            'radial-gradient(44% 40% at 86% 6%, rgba(59, 130, 246, 0.07) 0%, transparent 66%)',
          ].join(', '),
        }}
      />
      {hoverHint && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none invisible absolute -top-8 z-30 whitespace-nowrap rounded-[6px] bg-[#101828] px-2.5 py-1 text-[11.5px] font-medium text-white opacity-0 shadow-md transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 dark:bg-slate-800',
            index === 3 ? 'right-4' : 'left-4',
          )}
        >
          {hoverHint}
        </span>
      )}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="adm-kpi-label truncate text-[#475467] dark:text-slate-300">
            {title}
          </p>
          <p className="adm-kpi-value mt-0.5 text-[#101828] dark:text-slate-50">
            <AdminAnimatedNumber value={value} prefix={prefix} suffix={suffix} />
          </p>
        </div>

        <Icon
          size={19}
          strokeWidth={1.6}
          style={{ color: accentHex }}
          className="mt-0.5 shrink-0 opacity-90 transition-opacity group-hover:opacity-100"
        />
      </div>

      <div className="relative z-10 mt-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">
          <span
            className={cn(
              'adm-growth-pct inline-flex shrink-0 items-center gap-0.5',
              isPositive
                ? 'text-[#15803D] dark:text-emerald-400'
                : 'text-[#DC2626] dark:text-rose-400',
            )}
          >
            {isPositive ? (
              <TrendingUp size={13} strokeWidth={1.85} />
            ) : (
              <TrendingDown size={13} strokeWidth={1.85} />
            )}
            <span>
              {isPositive ? '+' : ''}
              {changePct.toFixed(1)}%
            </span>
          </span>
          {comparisonLabel && (
            <span className="truncate text-[11.5px] font-normal leading-[16px] text-[#667085] dark:text-slate-400">
              {comparisonLabel}
            </span>
          )}
        </div>

        <motion.div
          key={animKey}
          className="h-[32px] w-[82px] shrink-0"
          initial={sysReduced ? false : { clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)' }}
          transition={{ duration: 0.55, delay: entered ? delay + 0.08 : 0, ease: [0.22, 1, 0.36, 1] }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartRows} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
              <Tooltip
                cursor={{ stroke: '#CBD5E1', strokeWidth: 1 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const pt = payload[0]?.payload as { label?: string; val?: number } | undefined;
                  const raw = Number(payload[0]?.value ?? 0);
                  return (
                    <div className="admin-portal-root rounded-[6px] bg-[#101828] px-2 py-0.5 text-[11.5px] font-medium text-white shadow-sm tabular-nums dark:bg-slate-800">
                      {pt?.label ? `${pt.label}: ` : ''}
                      {sparklinePrefix}
                      {raw.toLocaleString('en-IN')}
                      {suffix}
                    </div>
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="val"
                stroke={accentHex}
                strokeWidth={1.75}
                dot={false}
                activeDot={{ r: 3.5, strokeWidth: 0, fill: accentHex }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </motion.div>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="block rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
      >
        {cardInner}
      </Link>
    );
  }

  return cardInner;
}

interface StatusIndicatorConfig {
  text: string;
  Icon: LucideIcon;
  label?: string;
}

const STATUS_MAP: Record<string, StatusIndicatorConfig> = {
  active: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  verified: { text: 'text-[#15803D] dark:text-emerald-400', Icon: ShieldCheck },
  approved: { text: 'text-[#15803D] dark:text-emerald-400', Icon: ShieldCheck },
  published: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  completed: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  paid: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  succeeded: {
    text: 'text-[#15803D] dark:text-emerald-400',
    Icon: Check,
    label: 'Successful',
  },
  successful: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  rewarded: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  resolved: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  sent: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  success: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  confirmed: { text: 'text-[#1E3A8A] dark:text-blue-400', Icon: CheckCircle2 },
  registered: { text: 'text-[#1E3A8A] dark:text-blue-400', Icon: Check },
  in_progress: { text: 'text-[#1E3A8A] dark:text-blue-400', Icon: Clock },
  scheduled: { text: 'text-[#1E3A8A] dark:text-blue-400', Icon: Clock },
  pending: { text: 'text-[#D97706] dark:text-amber-300', Icon: Clock },
  pending_review: { text: 'text-[#D97706] dark:text-amber-300', Icon: Clock, label: 'Pending' },
  submitted: { text: 'text-[#D97706] dark:text-amber-300', Icon: Clock },
  uploaded: { text: 'text-[#D97706] dark:text-amber-300', Icon: Clock, label: 'Submitted' },
  under_review: { text: 'text-[#D97706] dark:text-amber-300', Icon: Clock },
  suspended: { text: 'text-[#D97706] dark:text-amber-300', Icon: Clock },
  changes_requested: { text: 'text-[#D97706] dark:text-amber-300', Icon: Clock },
  escalated: { text: 'text-[#D97706] dark:text-amber-300', Icon: AlertTriangle },
  expired: { text: 'text-[#D97706] dark:text-amber-300', Icon: AlertTriangle },
  info_required: {
    text: 'text-[#475569] dark:text-slate-300',
    Icon: RefreshCw,
    label: 'Resubmission',
  },
  resubmission: { text: 'text-[#475569] dark:text-slate-300', Icon: RefreshCw },
  open: { text: 'text-[#D97706] dark:text-amber-300', Icon: Clock },
  reviewing: { text: 'text-[#1E3A8A] dark:text-blue-400', Icon: Clock, label: 'Investigating' },
  waiting: { text: 'text-[#D97706] dark:text-amber-300', Icon: Clock },
  dismissed: { text: 'text-[#64748B] dark:text-slate-400', Icon: CircleMinus },
  urgent: { text: 'text-[#DC2626] dark:text-rose-400', Icon: AlertTriangle },
  high: { text: 'text-[#D97706] dark:text-amber-300', Icon: AlertTriangle },
  medium: { text: 'text-[#1E3A8A] dark:text-blue-400', Icon: Clock },
  low: { text: 'text-[#64748B] dark:text-slate-400', Icon: CircleMinus },
  refunded: { text: 'text-[#475569] dark:text-slate-300', Icon: RotateCcw },
  inactive: { text: 'text-[#64748B] dark:text-slate-400', Icon: CircleMinus },
  deactivated: { text: 'text-[#64748B] dark:text-slate-400', Icon: CircleMinus },
  unpublished: { text: 'text-[#64748B] dark:text-slate-400', Icon: CircleMinus },
  not_submitted: { text: 'text-[#64748B] dark:text-slate-400', Icon: CircleMinus },
  paused: { text: 'text-[#D97706] dark:text-amber-300', Icon: Pause },
  archived: { text: 'text-[#64748B] dark:text-slate-400', Icon: Archive },
  invited: { text: 'text-[#64748B] dark:text-slate-400', Icon: Clock },
  draft: { text: 'text-[#64748B] dark:text-slate-400', Icon: CircleMinus },
  failed: { text: 'text-[#DC2626] dark:text-rose-400', Icon: CircleMinus },
  blocked: { text: 'text-[#DC2626] dark:text-rose-400', Icon: ShieldBan },
  rejected: { text: 'text-[#DC2626] dark:text-rose-400', Icon: CircleMinus },
  cancelled: { text: 'text-[#DC2626] dark:text-rose-400', Icon: XCircle },
  closed: { text: 'text-[#64748B] dark:text-slate-400', Icon: CircleMinus },
  connected: { text: 'text-[#15803D] dark:text-emerald-400', Icon: Check },
  not_connected: { text: 'text-[#64748B] dark:text-slate-400', Icon: CircleMinus },
  disputed: { text: 'text-[#DC2626] dark:text-rose-400', Icon: XCircle },
  denied: { text: 'text-[#DC2626] dark:text-rose-400', Icon: XCircle },
  locked: { text: 'text-[#DC2626] dark:text-rose-400', Icon: XCircle },
  revoked: { text: 'text-[#DC2626] dark:text-rose-400', Icon: XCircle },
};

export function AdminStatusPill({
  status,
  variant = 'default',
}: {
  status: string;
  variant?: 'default' | 'kyc' | 'listing';
}) {
  const key = status.toLowerCase();
  const baseCfg = STATUS_MAP[key] ?? {
    text: 'text-[#64748B] dark:text-slate-400',
    Icon: CircleMinus,
  };
  const Icon =
    (variant === 'kyc' || variant === 'listing') && key === 'rejected'
      ? CircleMinus
      : variant === 'listing' && (key === 'published' || key === 'active')
        ? Check
        : variant === 'listing' && key === 'expired'
          ? Clock
          : baseCfg.Icon;
  const textClass =
    variant === 'listing' && key === 'expired'
      ? 'text-[#64748B] dark:text-slate-400'
      : baseCfg.text;
  const label = baseCfg.label ?? status.replace(/_/g, ' ');
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[12px] font-medium capitalize whitespace-nowrap',
        textClass,
      )}
    >
      <Icon size={14} strokeWidth={1.75} className="shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export interface AdminColumn<T> {
  id: string;
  header: string;
  sortValue?: (row: T) => string | number;
  csvValue?: (row: T) => string | number;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right';
}

export function exportRowsToCsv<T>(
  filename: string,
  columns: AdminColumn<T>[],
  rows: T[],
) {
  const header = columns.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(',');
  const lines = rows.map((row) =>
    columns
      .map((c) => {
        const val = c.csvValue ? c.csvValue(row) : c.sortValue ? c.sortValue(row) : '';
        return `"${String(val).replace(/"/g, '""')}"`;
      })
      .join(','),
  );
  const csv = [header, ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export interface FilterFieldOption {
  value: string;
  label: string;
}

export interface FilterFieldConfig {
  id: string;
  label: string;
  value: string;
  defaultValue?: string;
  options: FilterFieldOption[];
}

export function usePersistedFilters<T extends Record<string, string>>(
  storageKey: string,
  defaults: T,
): [T, (next: T) => void, () => void] {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(`rahi-flt-${storageKey}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<T>;
        return { ...defaults, ...parsed };
      }
    } catch {
      // Ignore storage errors
    }
    return defaults;
  });

  const update = (next: T) => {
    setState(next);
    try {
      sessionStorage.setItem(`rahi-flt-${storageKey}`, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const reset = () => update(defaults);

  return [state, update, reset];
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}) {
  const [local, setLocal] = useState(value);

  useEffect(() => {
    setLocal(value);
  }, [value]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (local !== value) onChange(local);
    }, 180);
    return () => clearTimeout(t);
  }, [local, value, onChange]);

  return (
    <div className="relative min-w-[230px] flex-1 sm:max-w-[320px]">
      <Search
        size={16}
        strokeWidth={1.6}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
      />
      <input
        type="text"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-8 text-[13.5px] font-normal text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
      />
      {local && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setLocal('');
            onChange('');
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#64748B] hover:bg-slate-200/60 hover:text-[#0F172A] cursor-pointer dark:hover:bg-slate-700"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export function ColumnVisibility<T>({
  columns,
  hiddenCols,
  onToggle,
}: {
  columns: AdminColumn<T>[];
  hiddenCols: string[];
  onToggle: (colId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title="Toggle columns"
        aria-label="Toggle columns"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
      >
        <Columns3 size={16} strokeWidth={1.6} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-30 mt-1.5 w-52 rounded-[10px] bg-white p-2 shadow-[0_12px_32px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-700">
          <p className="px-2 pb-1.5 text-[12px] font-medium text-[#64748B]">Visible columns</p>
          {columns.map((col) => {
            const visible = !hiddenCols.includes(col.id);
            return (
              <label
                key={col.id}
                className="flex cursor-pointer items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] font-normal text-[#0F172A] hover:bg-[#F6F7FA] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={() => onToggle(col.id)}
                  className="accent-[#1E3A8A]"
                />
                <span>{col.header}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FilterPopover({
  fields,
  onApply,
  onReset,
}: {
  fields: FilterFieldConfig[];
  onApply: (values: Record<string, string>) => void;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const f of fields) next[f.id] = f.value;
    setDraft(next);
  }, [fields, open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const activeCount = fields.filter((f) => f.value !== (f.defaultValue ?? 'all')).length;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          'inline-flex h-9 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-medium transition-colors cursor-pointer',
          activeCount > 0
            ? 'border-[#1E3A8A]/40 bg-[#EFF6FF] text-[#1E3A8A] dark:border-blue-500/40 dark:bg-blue-950/40 dark:text-blue-300'
            : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
        )}
      >
        <ListFilter size={15} strokeWidth={1.65} />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1E3A8A] px-1 text-[11px] font-medium text-white tabular-nums">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-1.5 w-[340px] rounded-[12px] bg-white p-4 shadow-[0_14px_36px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/80 dark:bg-slate-900 dark:ring-slate-700">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[14px] font-medium text-[#0F172A] dark:text-slate-100">
              Filter records
            </span>
            <button
              type="button"
              onClick={() => {
                onReset();
                setOpen(false);
              }}
              className="text-[12.5px] font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer dark:hover:text-slate-200"
            >
              Reset all
            </button>
          </div>

          <div className="space-y-3">
            {fields.map((field) => (
              <div key={field.id}>
                <label className="mb-1 block text-[12px] font-medium text-[#64748B] dark:text-slate-400">
                  {field.label}
                </label>
                <select
                  value={draft[field.id] ?? field.value}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, [field.id]: e.target.value }))
                  }
                  className="h-9 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[13px] font-normal text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {field.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F1F5F9] pt-3 dark:border-slate-800">
            <Button variant="tertiary" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onApply(draft);
                setOpen(false);
              }}
            >
              Apply filters
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function FilterDrawer({
  open,
  onOpenChange,
  fields,
  onApply,
  onReset,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  fields: FilterFieldConfig[];
  onApply: (values: Record<string, string>) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const f of fields) next[f.id] = f.value;
    setDraft(next);
  }, [fields, open]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[75] bg-slate-950/35 backdrop-blur-[1px]" />
        <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-[76] flex w-full max-w-sm flex-col bg-white p-5 shadow-2xl focus:outline-none dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3.5 dark:border-slate-800">
            <DialogPrimitive.Title className="text-[16px] font-medium text-[#0F172A] dark:text-slate-100">
              Filters
            </DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <button
                type="button"
                aria-label="Close filters"
                className="rounded-full p-1 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </DialogPrimitive.Close>
          </div>
          <div className="mt-4 flex-1 space-y-4 overflow-y-auto">
            {fields.map((field) => (
              <div key={field.id}>
                <label className="mb-1 block text-[12.5px] font-medium text-[#64748B]">
                  {field.label}
                </label>
                <select
                  value={draft[field.id] ?? field.value}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, [field.id]: e.target.value }))
                  }
                  className="h-9 w-full rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[13.5px] dark:border-slate-700 dark:bg-slate-800"
                >
                  {field.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-3.5 dark:border-slate-800">
            <Button
              variant="tertiary"
              size="sm"
              onClick={() => {
                onReset();
                onOpenChange(false);
              }}
            >
              Reset all
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onApply(draft);
                onOpenChange(false);
              }}
            >
              Apply filters
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function ActiveFilters({
  fields,
  onRemove,
  onResetAll,
}: {
  fields: FilterFieldConfig[];
  onRemove: (fieldId: string) => void;
  onResetAll: () => void;
}) {
  const active = fields.filter((f) => f.value !== (f.defaultValue ?? 'all'));
  if (active.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[#F1F5F9] px-4 py-2.5 dark:border-slate-800/80">
      <span className="text-[12px] text-[#64748B]">Active:</span>
      {active.map((f) => {
        const labelVal = f.options.find((o) => o.value === f.value)?.label ?? f.value;
        return (
          <button
            key={f.id}
            type="button"
            onClick={() => onRemove(f.id)}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#F1F5F9] px-2.5 py-1 text-[12px] font-normal text-[#0F172A] hover:bg-slate-200 cursor-pointer dark:bg-slate-800 dark:text-slate-200"
          >
            <span>
              {f.label}: {labelVal}
            </span>
            <X size={12} className="opacity-70" />
          </button>
        );
      })}
      <button
        type="button"
        onClick={onResetAll}
        className="text-[12px] font-medium text-[#1E3A8A] hover:underline cursor-pointer dark:text-blue-400"
      >
        Clear all
      </button>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (next: number) => void;
}) {
  if (totalItems <= pageSize) return null;
  return (
    <div className="flex items-center justify-between border-t border-[#F1F5F9] px-4 py-3 text-[13px] font-normal text-[#64748B] dark:border-slate-800 dark:text-slate-400">
      <span>
        Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalItems)} of {totalItems}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          aria-label="Previous page"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E2E8F0] transition-colors hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer dark:border-slate-700"
        >
          <ChevronLeft size={16} strokeWidth={1.6} />
        </button>
        <span className="px-2 font-medium tabular-nums text-[#0F172A] dark:text-slate-200">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          aria-label="Next page"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E2E8F0] transition-colors hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer dark:border-slate-700"
        >
          <ChevronRight size={16} strokeWidth={1.6} />
        </button>
      </div>
    </div>
  );
}

export function AdminDataTable<T extends { id: string }>({
  rows,
  columns,
  searchPlaceholder = 'Search…',
  searchFilter,
  filterOptions,
  activeFilter,
  onFilterChange,
  filterFields,
  onApplyFilters,
  onResetFilters,
  onRemoveFilter,
  useFilterDrawer = false,
  toolbarExtra,
  exportFilename,
  canExport = true,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search query or filters.',
  pageSize = 6,
  defaultSortColId = null,
  defaultSortDir = 'desc',
  defaultHiddenColumns = [],
  onRowClick,
}: {
  rows: T[];
  columns: AdminColumn<T>[];
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  filterOptions?: Array<{ id: string; label: string }>;
  activeFilter?: string;
  onFilterChange?: (filterId: string) => void;
  filterFields?: FilterFieldConfig[];
  onApplyFilters?: (values: Record<string, string>) => void;
  onResetFilters?: () => void;
  onRemoveFilter?: (fieldId: string) => void;
  useFilterDrawer?: boolean;
  toolbarExtra?: ReactNode;
  exportFilename?: string;
  canExport?: boolean;
  variant?: 'default' | 'borderless';
  rowClassName?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  pageSize?: number;
  defaultSortColId?: string | null;
  defaultSortDir?: 'asc' | 'desc';
  defaultHiddenColumns?: string[];
  onRowClick?: (row: T) => void;
}) {
  const [query, setQuery] = useState('');
  const [sortColId, setSortColId] = useState<string | null>(defaultSortColId);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSortDir);
  const [hiddenCols, setHiddenCols] = useState<string[]>(defaultHiddenColumns);
  const [moreOpen, setMoreOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [page, setPage] = useState(1);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [moreOpen]);

  const effectiveFilterFields: FilterFieldConfig[] | undefined = filterFields
    ? filterFields
    : filterOptions && onFilterChange
      ? [
          {
            id: '_status',
            label: 'Status',
            value: activeFilter ?? 'all',
            defaultValue: 'all',
            options: filterOptions.map((o) => ({ value: o.id, label: o.label })),
          },
        ]
      : undefined;

  const visibleColumns = columns.filter((c) => !hiddenCols.includes(c.id));

  const filtered = rows.filter((row) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    if (searchFilter) return searchFilter(row, q);
    return JSON.stringify(row).toLowerCase().includes(q);
  });

  const sorted = [...filtered].sort((a, b) => {
    if (!sortColId) return 0;
    const col = columns.find((c) => c.id === sortColId);
    if (!col?.sortValue) return 0;
    const va = col.sortValue(a);
    const vb = col.sortValue(b);
    if (va < vb) return sortDir === 'asc' ? -1 : 1;
    if (va > vb) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (colId: string) => {
    if (sortColId === colId) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColId(colId);
      setSortDir('asc');
    }
  };

  const handleApplyFields = (values: Record<string, string>) => {
    setPage(1);
    if (filterFields && onApplyFilters) {
      onApplyFilters(values);
    } else if (onFilterChange && values._status !== undefined) {
      onFilterChange(values._status);
    }
  };

  const handleResetFields = () => {
    setPage(1);
    if (filterFields && onResetFilters) {
      onResetFilters();
    } else if (onFilterChange) {
      onFilterChange('all');
    }
  };

  const handleRemoveField = (fieldId: string) => {
    setPage(1);
    if (filterFields && onRemoveFilter) {
      onRemoveFilter(fieldId);
    } else if (fieldId === '_status' && onFilterChange) {
      onFilterChange('all');
    }
  };

  return (
    <div className="adm-table-surface rounded-[8px] bg-white shadow-[0_1px_6px_rgba(15,23,42,0.04)] transition-shadow duration-200 dark:bg-slate-900">
      {/* Compact Enterprise DataTableToolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] px-4 py-3.5 dark:border-slate-800/80">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <SearchInput
            value={query}
            onChange={(q) => {
              setQuery(q);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
          />
          {toolbarExtra}
        </div>

        <div className="flex items-center gap-2">
          {effectiveFilterFields && effectiveFilterFields.length > 0 && (
            useFilterDrawer ? (
              <>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ListFilter size={15} strokeWidth={1.65} />
                  <span>Filters</span>
                </button>
                <FilterDrawer
                  open={drawerOpen}
                  onOpenChange={setDrawerOpen}
                  fields={effectiveFilterFields}
                  onApply={handleApplyFields}
                  onReset={handleResetFields}
                />
              </>
            ) : (
              <FilterPopover
                fields={effectiveFilterFields}
                onApply={handleApplyFields}
                onReset={handleResetFields}
              />
            )
          )}

          <div ref={moreRef} className="relative">
            <button
              type="button"
              title="More actions & columns"
              aria-label="More table actions"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <MoreHorizontal size={16} strokeWidth={1.6} />
            </button>
            {moreOpen && (
              <div className="absolute right-0 top-full z-40 mt-1.5 w-56 rounded-[10px] bg-white p-2 shadow-[0_12px_32px_rgba(15,23,42,0.14)] ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-700">
                {exportFilename && canExport && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        exportRowsToCsv(exportFilename, visibleColumns, sorted);
                      }}
                      className="flex w-full items-center gap-2 rounded-[6px] px-2 py-2 text-[13px] font-normal text-[#0F172A] hover:bg-[#F6F7FA] cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Download size={15} strokeWidth={1.6} />
                      <span>Export CSV</span>
                    </button>
                    <div className="my-1.5 h-px bg-slate-100 dark:bg-slate-800" />
                  </>
                )}
                <p className="px-2 pb-1 text-[11.5px] font-medium text-[#64748B]">
                  Visible columns
                </p>
                {columns.map((col) => {
                  const visible = !hiddenCols.includes(col.id);
                  return (
                    <label
                      key={col.id}
                      className="flex cursor-pointer items-center gap-2 rounded-[6px] px-2 py-1.5 text-[13px] font-normal text-[#0F172A] hover:bg-[#F6F7FA] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <input
                        type="checkbox"
                        checked={visible}
                        onChange={() =>
                          setHiddenCols((prev) =>
                            prev.includes(col.id)
                              ? prev.filter((x) => x !== col.id)
                              : prev.length < columns.length - 1
                                ? [...prev, col.id]
                                : prev,
                          )
                        }
                        className="accent-[#1E3A8A]"
                      />
                      <span>{col.header}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Removable Active Filters */}
      {effectiveFilterFields && (
        <ActiveFilters
          fields={effectiveFilterFields}
          onRemove={handleRemoveField}
          onResetAll={handleResetFields}
        />
      )}

      {/* Responsive Table */}
      {paged.length === 0 ? (
        <AdminEmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="h-[40px] border-b border-[#F1F5F9] text-[13px] font-semibold text-[#475467] dark:border-slate-800 dark:text-slate-300">
                {visibleColumns.map((col, colIdx) => (
                  <th
                    key={col.id}
                    className={cn(
                      'py-2 whitespace-nowrap font-semibold',
                      colIdx === 0 ? 'pl-4 pr-3' : colIdx === visibleColumns.length - 1 ? 'pl-3 pr-4' : 'px-3',
                      col.align === 'right' && 'text-right',
                    )}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.id)}
                        className="group inline-flex items-center gap-1 hover:text-[#0F172A] focus-visible:text-[#0F172A] focus-visible:outline-none dark:hover:text-white cursor-pointer"
                      >
                        <span>{col.header}</span>
                        {sortColId === col.id ? (
                          sortDir === 'asc' ? (
                            <ArrowUp size={13} className="text-[#1E3A8A] dark:text-blue-400" />
                          ) : (
                            <ArrowDown size={13} className="text-[#1E3A8A] dark:text-blue-400" />
                          )
                        ) : (
                          <ArrowUpDown
                            size={13}
                            className="opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-60"
                          />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-slate-800/70">
              {paged.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'h-[62px] transition-colors duration-150 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {visibleColumns.map((col, colIdx) => (
                    <td
                      key={col.id}
                      className={cn(
                        'py-2.5 text-[14px] font-normal text-[#101828] dark:text-slate-200',
                        colIdx === 0 ? 'pl-4 pr-3' : colIdx === visibleColumns.length - 1 ? 'pl-3 pr-4' : 'px-3',
                        col.align === 'right' && 'text-right',
                      )}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={sorted.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </div>
  );
}

export {
  AdminDataTable as DataTable,
  AdminStatusPill as StatusIndicator,
  AdminKpiCard as MetricCard,
  AdminEmptyState as EmptyState,
  AdminSkeletonBlock as LoadingSkeleton,
  AdminConfirmDialog as ConfirmationDialog,
};

export function AdminEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1E3A8A] dark:bg-slate-800 dark:text-blue-400">
        <Inbox size={20} />
      </span>
      <p className="mt-3 text-[15px] font-semibold text-[#0F172A] dark:text-slate-100">{title}</p>
      <p className="mt-1 max-w-sm text-[13.5px] text-[#64748B] dark:text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function AdminErrorState({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#DC2626] dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
    >
      <AlertTriangle size={17} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function AdminSkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-[8px] bg-slate-200/75 dark:bg-slate-800', className)}
    />
  );
}

export function AdminConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  requireReason = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  requireReason?: boolean;
  onConfirm: (reason: string) => void | Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (requireReason && reason.trim().length < 4) {
      setError('Please enter a reason (at least 4 characters).');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onConfirm(reason.trim());
      setReason('');
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-slate-950/50 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="admin-portal-root fixed left-1/2 top-1/2 z-[81] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[14px] border border-[#E2E8F0] bg-white p-5 shadow-xl focus:outline-none dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {destructive ? (
                <AlertTriangle size={24} strokeWidth={1.65} className="mt-0.5 shrink-0 text-[#DC2626] dark:text-rose-400" />
              ) : (
                <ShieldCheck size={24} strokeWidth={1.65} className="mt-0.5 shrink-0 text-[#1E3A8A] dark:text-blue-400" />
              )}
              <div>
                <DialogPrimitive.Title className="text-[16px] font-semibold text-[#101828] dark:text-slate-100">
                  {title}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-[13.5px] text-[#667085] dark:text-slate-400">
                  {description}
                </DialogPrimitive.Description>
              </div>
            </div>
            <DialogPrimitive.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="rounded-full p-1 text-[#64748B] hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </DialogPrimitive.Close>
          </div>

          <div className="mt-4 space-y-3">
            {requireReason && (
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#0F172A] dark:text-slate-200">
                  Audit Reason
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter reason recorded in admin activity logs…"
                  className="w-full rounded-[10px] border border-[#E2E8F0] bg-[#F6F7FA] p-2.5 text-[13.5px] text-[#0F172A] focus:border-[#1E3A8A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            )}

            {error && <AdminErrorState message={error} />}

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" autoFocus={destructive} onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                variant={destructive ? 'destructive' : 'primary'}
                size="sm"
                loading={loading}
                onClick={() => void handleConfirm()}
              >
                {confirmLabel}
              </Button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function AdminDetailDrawer({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[75] bg-slate-950/40 backdrop-blur-[1px]" />
        <DialogPrimitive.Content className="admin-portal-root fixed inset-y-0 right-0 z-[76] flex w-full max-w-lg flex-col border-l border-[#E2E8F0] bg-white shadow-2xl focus:outline-none dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
            <div className="min-w-0">
              <DialogPrimitive.Title className="truncate text-[16px] font-semibold text-[#101828] dark:text-slate-100">
                {title}
              </DialogPrimitive.Title>
              {subtitle && (
                <DialogPrimitive.Description className="truncate text-[13px] text-[#64748B] dark:text-slate-400">
                  {subtitle}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close asChild>
              <button
                type="button"
                aria-label="Close drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748B] hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto p-5">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
