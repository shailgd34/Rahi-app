import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/utils/cn';

export interface AdminChartTooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
}

export function AdminChartTooltip({
  active,
  payload,
  label,
  format = 'number',
  showTotal = false,
}: {
  active?: boolean;
  payload?: AdminChartTooltipEntry[];
  label?: string;
  format?: 'currency' | 'number' | 'percent';
  showTotal?: boolean;
}) {
  const sysReduced = useReducedMotion();
  if (!active || !payload?.length) return null;

  const formatVal = (raw: number) => {
    if (format === 'currency') return `₹${Math.round(raw).toLocaleString('en-IN')}`;
    if (format === 'percent') return `${raw.toFixed(1)}%`;
    return Math.round(raw).toLocaleString('en-IN');
  };

  const total = payload.reduce((sum, entry) => sum + Number(entry.value ?? 0), 0);

  return (
    <motion.div
      initial={sysReduced ? false : { opacity: 0, y: 4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
      className="admin-portal-root pointer-events-none z-40 max-w-[240px] rounded-[8px] border border-[#E2E8F0] bg-white/98 px-3 py-2 text-[12px] shadow-[0_6px_20px_rgba(15,23,42,0.1)] backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/98"
    >
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-[#F1F5F9] pb-1 dark:border-slate-800">
        <span className="truncate font-semibold text-[#101828] dark:text-slate-100">
          {label}
        </span>
        {showTotal && payload.length > 1 && (
          <span className="shrink-0 font-semibold text-[#1E3A8A] tabular-nums dark:text-blue-300">
            {formatVal(total)}
          </span>
        )}
      </div>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${entry.name ?? idx}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#475467] dark:text-slate-300">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color || '#1E3A8A' }}
              />
              <span className="truncate">{entry.name}</span>
            </span>
            <span className="shrink-0 font-semibold text-[#101828] tabular-nums dark:text-white">
              {formatVal(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function AdminChartLegend({
  items,
  onToggle,
  ariaLabel = 'Toggle series visibility',
}: {
  items: Array<{ key: string; label: string; color: string; active: boolean }>;
  onToggle: (key: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium"
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          aria-pressed={item.active}
          onClick={() => onToggle(item.key)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 transition-all cursor-pointer focus:outline-none',
            item.active
              ? 'bg-[#F8FAFC] text-[#334155] hover:bg-[#F1F5F9] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              : 'text-[#94A3B8] opacity-50 line-through hover:opacity-75',
          )}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}
