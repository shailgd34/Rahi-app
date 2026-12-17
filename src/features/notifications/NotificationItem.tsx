import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Car,
  CheckCircle2,
  CreditCard,
  Home,
  MessageCircle,
  MoreHorizontal,
  ShieldCheck,
  Trash2,
  Utensils,
  Wallet,
  XCircle,
} from 'lucide-react';
import type { Notification, SupportedLanguage } from '@/types/domain';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { formatRelativeTime } from '@/utils/format';
import { cn } from '@/utils/cn';

interface NotificationItemProps {
  notification: Notification;
  language: SupportedLanguage;
  onOpen: (notification: Notification) => void;
  onOpenActions: (notification: Notification) => void;
  onDelete: (id: string) => void;
}

function renderNotificationIcon(n: Notification) {
  const iconProps = { size: 24, strokeWidth: 1.75 };
  if (n.type === 'payment_success') return <CheckCircle2 {...iconProps} className="text-[#15803D]" />;
  if (n.type === 'payment_failure' || n.type === 'ride_cancelled')
    return <XCircle {...iconProps} className="text-[#DC2626]" />;
  if (n.type === 'wallet_credit') return <Wallet {...iconProps} className="text-[#1E3A8A]" />;
  if (n.type === 'verification_update' || n.type === 'listing_approved')
    return <ShieldCheck {...iconProps} className="text-[#1E3A8A]" />;
  if (n.type === 'new_message') return <MessageCircle {...iconProps} className="text-[#1E3A8A]" />;
  if (n.category === 'food') return <Utensils {...iconProps} className="text-[#1E3A8A]" />;
  if (n.category === 'ride') return <Car {...iconProps} className="text-[#7C3AED]" />;
  if (n.category === 'stay') return <Home {...iconProps} className="text-[#DB2777]" />;
  if (n.type.includes('payment')) return <CreditCard {...iconProps} className="text-[#111827]" />;
  return <Bell {...iconProps} className="text-[#111827]" />;
}

export function NotificationItem({
  notification,
  language,
  onOpen,
  onOpenActions,
  onDelete,
}: NotificationItemProps) {
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const [swiped, setSwiped] = useState(false);
  const longPressTimer = useRef<number | null>(null);

  const clearLongPress = () => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  return (
    <div className="relative overflow-hidden bg-white">
      {/* Revealed Swipe-to-Delete Backdrop */}
      <div
        aria-hidden={!swiped}
        className="absolute inset-y-0 right-0 flex items-center bg-[#FEF2F2] pr-4"
      >
        <button
          type="button"
          onClick={() => onDelete(notification.id)}
          aria-label={`Remove ${notification.title}`}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[#DC2626] px-3 text-[14px] font-semibold text-white cursor-pointer"
        >
          <Trash2 size={16} />
          Delete
        </button>
      </div>

      {/* Main Notification Row (No heavy borders, no visible row delete trash icon) */}
      <motion.div
        drag={reducedMotion ? false : 'x'}
        dragConstraints={{ left: -96, right: 0 }}
        dragElastic={0.12}
        animate={{ x: swiped ? -96 : 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.18 }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -52) {
            setSwiped(true);
          } else {
            setSwiped(false);
          }
        }}
        onPointerDown={() => {
          longPressTimer.current = window.setTimeout(() => {
            onOpenActions(notification);
          }, 550);
        }}
        onPointerUp={clearLongPress}
        onPointerCancel={clearLongPress}
        onPointerMove={clearLongPress}
        onContextMenu={(e) => {
          e.preventDefault();
          onOpenActions(notification);
        }}
        className="relative z-10 flex items-start gap-3.5 bg-white px-4 py-4"
      >
        <button
          type="button"
          onClick={() => {
            if (swiped) {
              setSwiped(false);
              return;
            }
            onOpen(notification);
          }}
          className="flex min-w-0 flex-1 items-start gap-3.5 text-left cursor-pointer"
        >
          {/* 50px Thumbnail / Avatar / Unboxed Icon */}
          {notification.imageUrl ? (
            <img
              src={notification.imageUrl}
              alt=""
              className={cn(
                'h-[50px] w-[50px] shrink-0 object-cover',
                notification.isAvatar ? 'rounded-full object-top' : 'rounded-[12px]',
              )}
            />
          ) : (
            <span className="flex h-[50px] w-[50px] shrink-0 items-center justify-center">
              {renderNotificationIcon(notification)}
            </span>
          )}

          {/* Short Title, Description & Timestamp */}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p
                className={cn(
                  'text-[15px] leading-[21px] text-[#111827] break-words',
                  notification.isRead ? 'font-medium' : 'font-semibold',
                )}
              >
                {notification.title}
              </p>
              {!notification.isRead && (
                <span
                  aria-label="Unread notification"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#1E3A8A]"
                />
              )}
            </div>

            <p className="line-clamp-2 text-[14px] leading-[20px] font-normal text-[#475569]">
              {notification.body}
            </p>

            <p className="text-[14px] leading-[20px] font-normal text-[#475569]">
              {formatRelativeTime(notification.createdAt, language)}
              {!notification.isRead && <span className="sr-only"> (Unread)</span>}
            </p>
          </div>
        </button>

        {/* Accessible More Options Trigger (replaces cluttering Trash button) */}
        <button
          type="button"
          onClick={() => onOpenActions(notification)}
          aria-label={`Notification options for ${notification.title}`}
          className="inline-flex h-10 w-10 -mr-2 shrink-0 items-center justify-center rounded-full text-[#475569] hover:bg-[#F5F6F8] hover:text-[#111827] cursor-pointer"
        >
          <MoreHorizontal size={18} strokeWidth={1.75} />
        </button>
      </motion.div>
    </div>
  );
}
