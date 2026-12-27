import { useQuery } from '@tanstack/react-query';
import type { ServiceCategory } from '@/types/domain';
import { rahiService } from '@/services/mock/rahiService';
import { calculateCustomerPriceBreakdown } from '@/utils/pricing';
import { formatCurrencyMinor } from '@/utils/format';

export function CommissionPricingPreviewCard({
  category,
  basePriceRupees,
  showCommissionPct = true,
  align = 'between',
}: {
  category: ServiceCategory;
  basePriceRupees: number | string;
  unitLabel?: string;
  showCommissionPct?: boolean;
  align?: 'between' | 'start';
}) {
  const settingsQuery = useQuery({
    queryKey: ['app-settings'],
    queryFn: () => rahiService.getAppSettings(),
  });

  const raw = String(basePriceRupees ?? '').replace(/,/g, '').trim();
  const parsed = raw === '' ? Number.NaN : Number(raw);
  const hasValidPositivePrice = Number.isFinite(parsed) && parsed > 0;
  const numericRupees = hasValidPositivePrice ? parsed : 0;
  const baseMinor = Math.round(numericRupees * 100);
  const breakdown = calculateCustomerPriceBreakdown({
    unitBasePriceMinor: baseMinor,
    category,
    commissionConfig: settingsQuery.data?.commissionConfig,
    taxPct: settingsQuery.data?.platformTaxPercentage ?? 0,
  });

  return (
    <div
      className={`flex items-center gap-3 pt-1 text-[13px] leading-[18px] ${
        align === 'between' && showCommissionPct ? 'justify-between' : 'justify-start'
      }`}
    >
      {showCommissionPct && (
        <span className="text-[var(--rahi-fg-muted)] tabular-nums">
          Raahi commission: {breakdown.commissionPct}%
        </span>
      )}
      {hasValidPositivePrice ? (
        <span className="font-medium text-[#15803D] dark:text-emerald-400 tabular-nums">
          You&apos;ll receive {formatCurrencyMinor(breakdown.providerEarningMinor, 'INR', 'en')}
        </span>
      ) : (
        <span className="text-[#64748B] dark:text-slate-400">
          Enter a price to calculate earnings
        </span>
      )}
    </div>
  );
}
