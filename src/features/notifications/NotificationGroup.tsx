import type { Notification, SupportedLanguage } from '@/types/domain';
import { NotificationItem } from './NotificationItem';

interface NotificationGroupProps {
  title: string;
  items: Notification[];
  language: SupportedLanguage;
  headerAction?: React.ReactNode;
  onOpen: (notification: Notification) => void;
  onOpenActions: (notification: Notification) => void;
  onDelete: (id: string) => void;
}

export function NotificationGroup({
  title,
  items,
  language,
  headerAction,
  onOpen,
  onOpenActions,
  onDelete,
}: NotificationGroupProps) {
  if (items.length === 0) return null;

  return (
    <section aria-label={title} className="bg-[var(--rahi-surface-elevated)] pt-3">
      <div className="flex items-center justify-between gap-2 px-4 pb-1.5">
        <h2 className="text-[13px] leading-[18px] font-semibold uppercase tracking-[0.04em] text-[var(--rahi-fg-muted)]">
          {title}
        </h2>
        {headerAction}
      </div>
      <div className="divide-y divide-[var(--rahi-divider)]">
        {items.map((item) => (
          <NotificationItem
            key={item.id}
            notification={item}
            language={language}
            onOpen={onOpen}
            onOpenActions={onOpenActions}
            onDelete={onDelete}
          />
        ))}
      </div>
    </section>
  );
}
