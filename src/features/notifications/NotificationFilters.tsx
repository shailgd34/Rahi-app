import type { ServiceCategory } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { cn } from '@/utils/cn';

export type NotificationFilterTab = 'all' | ServiceCategory;

interface NotificationFiltersProps {
  value: NotificationFilterTab;
  onChange: (next: NotificationFilterTab) => void;
}

const TABS: Array<{ id: NotificationFilterTab; label: string; gradientCss: string }> = [
  { id: 'all', label: 'All', gradientCss: 'var(--raahi-primary-gradient)' },
  { id: 'food', label: 'Food', gradientCss: SERVICE_THEMES.food.gradientCss },
  { id: 'ride', label: 'Ride', gradientCss: SERVICE_THEMES.ride.gradientCss },
  { id: 'stay', label: 'Stay', gradientCss: SERVICE_THEMES.stay.gradientCss },
];

export function NotificationFilters({ value, onChange }: NotificationFiltersProps) {
  return (
    <div
      role="tablist"
      aria-label="Notification category filters"
      className="flex items-center gap-2 bg-[var(--rahi-surface-elevated)] px-4 pb-3 pt-1.5"
    >
      {TABS.map((tab) => {
        const selected = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.id)}
            style={selected ? { backgroundImage: tab.gradientCss } : undefined}
            className={cn(
              'min-h-[34px] rounded-full px-3.5 text-[13.5px] transition-colors cursor-pointer',
              selected
                ? 'bg-[#1E3A8A] font-semibold text-white shadow-[0_2px_6px_rgba(15,23,42,0.14)]'
                : 'bg-[var(--rahi-surface)] font-medium text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
