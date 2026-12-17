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
    <section aria-label={title} className="bg-white pt-4">
      <div className="flex items-center justify-between gap-2 px-4 pb-1">
        <h2 className="text-[14px] leading-[20px] font-bold text-[#475569]">
          {title}
        </h2>
        {headerAction}
      </div>
      <div className="space-y-0.5">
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
