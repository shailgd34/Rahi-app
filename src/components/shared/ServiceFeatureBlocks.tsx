import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface FeatureEntry {
  id: string;
  label: string;
  icon: LucideIcon;
  tone?: 'neutral' | 'positive' | 'warning';
}

export interface RuleEntry {
  id: string;
  label: string;
  icon: LucideIcon;
  tone?: 'neutral' | 'positive' | 'caution' | 'warning';
}

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  accentColor?: string;
  className?: string;
}

export function SectionHeader({
  title,
  subtitle,
  accentColor,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn('flex items-baseline justify-between gap-2', className)}>
      <div className="flex items-center gap-2">
        {accentColor && (
          <span
            aria-hidden="true"
            style={{ backgroundColor: accentColor }}
            className="h-4 w-[3px] shrink-0 rounded-full"
          />
        )}
        <h2 className="text-[20px] leading-[26px] font-bold text-[var(--rahi-fg)]">
          {title}
        </h2>
      </div>
      {subtitle && (
        <span className="text-[14px] leading-[20px] font-medium text-[var(--rahi-fg-muted)]">
          {subtitle}
        </span>
      )}
    </div>
  );
}

interface DetailRowProps {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: 'neutral' | 'positive';
}

export function DetailRow({ label, value, icon: Icon, tone = 'neutral' }: DetailRowProps) {
  return (
    <div className="flex items-start gap-3">
      {Icon && (
        <Icon
          aria-hidden="true"
          size={20}
          strokeWidth={1.75}
          className="mt-0.5 shrink-0 text-[var(--rahi-fg-muted)]"
        />
      )}
      <div className="min-w-0 flex-1">
        <dt className="text-[14px] leading-[20px] font-normal text-[var(--rahi-fg-muted)]">
          {label}
        </dt>
        <dd
          className={cn(
            'mt-0.5 text-[16px] leading-[22px] font-medium break-words',
            tone === 'positive' ? 'text-[var(--rahi-success)]' : 'text-[var(--rahi-fg)]',
          )}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}

export function FeatureItem({ label, icon: Icon, tone = 'neutral' }: FeatureEntry) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <Icon
        aria-hidden="true"
        size={20}
        strokeWidth={1.75}
        className={cn(
          'shrink-0',
          tone === 'positive' ? 'text-[var(--rahi-success)]' : 'text-[var(--rahi-fg)]',
        )}
      />
      <span className="text-[15px] leading-[22px] font-normal text-[var(--rahi-fg)] break-words">
        {label}
      </span>
    </div>
  );
}

interface FeatureGridProps {
  items: FeatureEntry[];
  className?: string;
}

export function FeatureGrid({ items, className }: FeatureGridProps) {
  if (items.length === 0) return null;
  return (
    <div className={cn('grid grid-cols-2 gap-x-5 gap-y-4', className)}>
      {items.map((item) => (
        <FeatureItem key={item.id} {...item} />
      ))}
    </div>
  );
}

interface RulesListProps {
  items: RuleEntry[];
  className?: string;
}

export function RulesList({ items, className }: RulesListProps) {
  if (items.length === 0) return null;
  return (
    <ul className={cn('space-y-3.5', className)}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.id} className="flex items-start gap-3">
            <Icon
              aria-hidden="true"
              size={20}
              strokeWidth={1.75}
              className={cn(
                'mt-0.5 shrink-0',
                item.tone === 'caution'
                  ? 'text-[var(--rahi-warning)]'
                  : item.tone === 'warning'
                    ? 'text-[var(--rahi-error)]'
                    : 'text-[var(--rahi-fg-muted)]',
              )}
            />
            <span className="text-[15.5px] leading-[23px] font-normal text-[var(--rahi-fg)] break-words">
              {item.label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
