import type { ServiceCategory } from '@/types/domain';
import { cn } from '@/utils/cn';

export type NotificationFilterTab = 'all' | ServiceCategory;

interface NotificationFiltersProps {
  value: NotificationFilterTab;
  onChange: (next: NotificationFilterTab) => void;
}

const TABS: Array<{ id: NotificationFilterTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'food', label: 'Food' },
  { id: 'ride', label: 'Travel' },
  { id: 'stay', label: 'Stay' },
];

export function NotificationFilters({ value, onChange }: NotificationFiltersProps) {
  return (
    <div
      role="tablist"
      aria-label="Notification category filters"
      className="flex items-center gap-2 bg-white px-4 pb-2.5 pt-1"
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
            className={cn(
              'min-h-[34px] rounded-full px-3.5 text-[14px] transition-colors cursor-pointer',
              selected
                ? 'bg-[#1E3A8A] font-semibold text-white'
                : 'bg-[#F5F6F8] font-medium text-[#475569] hover:text-[#111827]',
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
