import { Check } from 'lucide-react';
import type { ServiceCategory } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { PROVIDER_PLANS } from './providerPlans';

export function ListingPlanCard({
  category,
  actionType = 'publish',
}: {
  category: ServiceCategory;
  actionType?: 'publish' | 'renew' | 'paid_edit';
}) {
  const plan = PROVIDER_PLANS[category];
  const theme = SERVICE_THEMES[category];

  return (
    <div className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[14px] font-semibold uppercase tracking-wide text-[#475569]">
            {actionType === 'renew' ? 'Operational Schedule Renewal' : plan.headline}
          </p>
          <p className="mt-1 text-[26px] font-bold leading-tight text-[#15803D]">
            Free to {actionType === 'renew' ? 'renew' : 'publish'}
          </p>
          <p className="mt-0.5 text-[14px] text-[#475569]">
            Operational schedule active for {plan.validityDays} days
          </p>
        </div>
        <span
          className="rounded-full px-3 py-1 text-[14px] font-semibold text-white"
          style={{ backgroundColor: theme.primaryHex }}
        >
          {category.toUpperCase()}
        </span>
      </div>

      <ul className="space-y-2 border-t border-[#E5E7EB] pt-3 text-[14px] text-[#374151]">
        <li className="flex items-start gap-2">
          <Check size={16} className="mt-0.5 shrink-0 text-[#15803D]" />
          <span>Listed publicly across Rahi discovery &amp; voice search</span>
        </li>
        <li className="flex items-start gap-2">
          <Check size={16} className="mt-0.5 shrink-0 text-[#15803D]" />
          <span>{plan.freeEditsNote}</span>
        </li>
        <li className="flex items-start gap-2">
          <Check size={16} className="mt-0.5 shrink-0 text-[#15803D]" />
          <span>{plan.paidEditsNote}</span>
        </li>
      </ul>
    </div>
  );
}
