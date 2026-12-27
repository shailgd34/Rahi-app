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
import { GradientIcon } from '@/components/ui/GradientIcon';
import { formatCompactRelativeTime } from '@/utils/format';
import { cn } from '@/utils/cn';

interface NotificationItemProps {
  notification: Notification;
  language: SupportedLanguage;
  onOpen: (notification: Notification) => void;
  onOpenActions: (notification: Notification) => void;
  onDelete: (id: string) => void;
}

/** Strips technical booking codes, OTP/QR instructions, and private details from preview strings. */
function cleanPreviewText(raw: string): string {
  return raw
    .replace(/\s*\(RHI-[A-Z0-9-]+\)/gi, '')
    .replace(/\bRHI-[A-Z0-9-]+\b/gi, '')
    .replace(/\bOTP\b.*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function getIconTintClass(n: Notification): string {
  if (n.type === 'payment_success') return 'bg-[#ECFDF5] dark:bg-emerald-950/50';
  if (n.type === 'payment_failure' || n.type === 'ride_cancelled' || n.type === 'booking_cancelled')
    return 'bg-[#FEF2F2] dark:bg-rose-950/50';
  if (n.category === 'ride') return 'bg-[#F5F3FF] dark:bg-[#4C1D95]/30';
  if (n.category === 'stay') return 'bg-[#FFF1F2] dark:bg-[#BE185D]/25';
  return 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/25';
}

function renderNotificationIcon(n: Notification) {
  const iconProps = { size: 20, strokeWidth: 1.9 };
  if (n.type === 'payment_success') return <CheckCircle2 {...iconProps} className="text-[#15803D] dark:text-emerald-400" />;
  if (n.type === 'payment_failure' || n.type === 'ride_cancelled' || n.type === 'booking_cancelled')
    return <XCircle {...iconProps} className="text-[#DC2626] dark:text-rose-400" />;
  if (n.type === 'wallet_credit' || n.type === 'settlement_credited')
    return <GradientIcon icon={Wallet} variant="primary" {...iconProps} />;
  if (n.type === 'verification_update' || n.type === 'listing_approved')
    return <GradientIcon icon={ShieldCheck} variant="primary" {...iconProps} />;
  if (n.type === 'new_message') return <GradientIcon icon={MessageCircle} variant={n.category ?? 'primary'} {...iconProps} />;
  if (n.category === 'food') return <GradientIcon icon={Utensils} variant="food" {...iconProps} />;
  if (n.category === 'ride') return <GradientIcon icon={Car} variant="ride" {...iconProps} />;
  if (n.category === 'stay') return <GradientIcon icon={Home} variant="stay" {...iconProps} />;
  if (n.type.includes('payment')) return <GradientIcon icon={CreditCard} variant="primary" {...iconProps} />;
  return <GradientIcon icon={Bell} variant="primary" {...iconProps} />;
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
  const [dragging, setDragging] = useState(false);
  const longPressTimer = useRef<number | null>(null);

  const clearLongPress = () => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const titleText = cleanPreviewText(notification.title);
  const bodyText = cleanPreviewText(notification.body);
  const timeText = formatCompactRelativeTime(notification.createdAt, language);

  return (
    <div className="relative overflow-hidden bg-[var(--rahi-surface-elevated)]">
      {/* Revealed Swipe-to-Delete Backdrop (hidden until dragged/swiped so it never bleeds through row tint) */}
      {(swiped || dragging) && (
        <div
          aria-hidden={!swiped}
          className="absolute inset-y-0 right-0 flex items-center bg-[#FEF2F2] pr-4 dark:bg-rose-950/50"
        >
          <button
            type="button"
            onClick={() => onDelete(notification.id)}
            aria-label={`Remove ${titleText}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[#DC2626] px-3 text-[13.5px] font-semibold text-white cursor-pointer"
          >
            <Trash2 size={15} />
            Delete
          </button>
        </div>
      )}

      {/* Compact Notification Row (solid background prevents any under-layer bleed) */}
      <motion.div
        drag={reducedMotion ? false : 'x'}
        dragConstraints={{ left: -92, right: 0 }}
        dragElastic={0.12}
        animate={{ x: swiped ? -92 : 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.18 }}
        onDragStart={() => setDragging(true)}
        onDragEnd={(_, info) => {
          setDragging(false);
          if (info.offset.x < -48) {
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
        className={cn(
          'relative z-10 flex items-center gap-2 px-4 py-3 transition-colors',
          notification.isRead
            ? 'bg-[var(--rahi-surface-elevated)] hover:bg-[var(--rahi-canvas)]'
            : 'bg-[#F3F7FF] hover:bg-[#EBF2FF] dark:bg-[#172852] dark:hover:bg-[#1D3264]',
        )}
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
          className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
        >
          {/* 44px Category Icon or Thumbnail */}
          {notification.imageUrl ? (
            <img
              src={notification.imageUrl}
              alt=""
              className={cn(
                'h-[44px] w-[44px] shrink-0 object-cover',
                notification.isAvatar ? 'rounded-full object-top' : 'rounded-[12px]',
              )}
            />
          ) : (
            <span
              className={cn(
                'flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[12px]',
                getIconTintClass(notification),
              )}
            >
              {renderNotificationIcon(notification)}
            </span>
          )}

          {/* Compact Title + Single Supporting Line + Right Timestamp */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p
                className={cn(
                  'truncate text-[16px] leading-[22px] text-[var(--rahi-fg)]',
                  notification.isRead ? 'font-medium' : 'font-semibold',
                )}
              >
                {titleText}
              </p>

              <div className="flex shrink-0 items-center gap-1.5">
                <span className="text-[13px] leading-[18px] font-medium text-[var(--rahi-fg-muted)] tabular-nums">
                  {timeText}
                </span>
                {!notification.isRead && (
                  <span
                    aria-label="Unread notification"
                    style={{ backgroundImage: 'var(--raahi-primary-gradient)' }}
                    className="h-2 w-2 shrink-0 rounded-full bg-[#1E3A8A]"
                  />
                )}
              </div>
            </div>

            {bodyText && (
              <p className="mt-0.5 truncate text-[14.5px] leading-[21px] font-normal text-[var(--rahi-fg-muted)]">
                {bodyText}
                {!notification.isRead && <span className="sr-only"> (Unread)</span>}
              </p>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenActions(notification)}
          aria-label={`Notification options for ${titleText}`}
          className="inline-flex h-8 w-8 -mr-1.5 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] hover:bg-[var(--rahi-surface)] hover:text-[var(--rahi-fg)] cursor-pointer"
        >
          <MoreHorizontal size={17} strokeWidth={1.85} />
        </button>
      </motion.div>
    </div>
  );
}
