import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isToday, isYesterday } from 'date-fns';
import { Bell, Check, Settings, Trash2 } from 'lucide-react';
import { AppHeader, HeaderIconButton } from '@/components/navigation/AppHeader';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { useUIStore } from '@/stores/useUIStore';
import type { Notification } from '@/types/domain';
import { NotificationFilters, type NotificationFilterTab } from './NotificationFilters';
import { NotificationGroup } from './NotificationGroup';
import { BottomSheet } from '@/components/ui/Overlay';
import { SkeletonLoader } from '@/components/ui/Feedback';

export function NotificationsPage({
  exportActionSheetOpen = false,
}: {
  exportActionSheetOpen?: boolean;
} = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const language = usePreferencesStore((s) => s.language);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<NotificationFilterTab>('all');
  const [actionItem, setActionItem] = useState<Notification | null>(null);

  const query = useQuery({
    queryKey: ['notifications', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listNotifications(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const allNotifications = useMemo(() => query.data ?? [], [query.data]);

  useEffect(() => {
    if (exportActionSheetOpen && !actionItem && allNotifications.length > 0) {
      setActionItem(allNotifications[0]!);
    }
  }, [exportActionSheetOpen, actionItem, allNotifications]);

  const filtered = useMemo(() => {
    if (activeTab === 'all') return allNotifications;
    return allNotifications.filter((n) => n.category === activeTab);
  }, [allNotifications, activeTab]);

  const grouped = useMemo(() => {
    const today: Notification[] = [];
    const yesterday: Notification[] = [];
    const earlier: Notification[] = [];

    for (const item of filtered) {
      const date = new Date(item.createdAt);
      if (isToday(date)) today.push(item);
      else if (isYesterday(date)) yesterday.push(item);
      else earlier.push(item);
    }

    return { today, yesterday, earlier };
  }, [filtered]);

  const visibleHasUnread = filtered.some((n) => !n.isRead);

  const handleMarkAllRead = async () => {
    if (!currentUser) return;
    await rahiService.markAllNotificationsRead(currentUser.id);
    await queryClient.invalidateQueries({ queryKey: ['notifications', currentUser.id] });
    addToast({ title: 'All notifications marked as read', variant: 'success' });
  };

  const handleOpenNotification = async (n: Notification) => {
    if (!n.isRead) {
      await rahiService.markNotificationRead(n.id);
      await queryClient.invalidateQueries({ queryKey: ['notifications', currentUser?.id] });
    }

    if (n.actionRoute?.startsWith('/app/listings/') && n.relatedId) {
      const detail = await rahiService.getListingDetail(
        n.relatedId,
        currentLocation,
        currentUser?.id,
      );
      if (!detail || detail.listing.status !== 'active') {
        addToast({
          title: 'Listing no longer available',
          description: 'This service has ended or is currently paused.',
          variant: 'default',
        });
        return;
      }
    }

    if (n.actionRoute) {
      navigate(n.actionRoute);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    await rahiService.deleteNotification(id);
    await queryClient.invalidateQueries({ queryKey: ['notifications', currentUser?.id] });
    addToast({ title: 'Notification removed', variant: 'default' });
  };

  const markAllAction = visibleHasUnread ? (
    <button
      type="button"
      onClick={() => void handleMarkAllRead()}
      className="min-h-[32px] text-[13.5px] font-semibold text-[#1E3A8A] hover:underline dark:text-[#93C5FD] cursor-pointer"
    >
      Mark all as read
    </button>
  ) : undefined;

  return (
    <div className="min-h-full bg-[var(--rahi-surface-elevated)] pb-10">
      {/* Header: Standardized Back left, "Notifications", Settings right */}
      <AppHeader
        variant="internal"
        title="Notifications"
        rightSlot={
          <HeaderIconButton
            onClick={() => navigate(`${basePrefix}/notifications/settings`)}
            aria-label="Notification settings"
            className="-mr-2"
          >
            <Settings size={20} strokeWidth={2} />
          </HeaderIconButton>
        }
      />

      {/* Compact Pill Category Filters */}
      <NotificationFilters value={activeTab} onChange={setActiveTab} />

      {/* Content */}
      {query.isLoading ? (
        <div className="space-y-4 p-4">
          <SkeletonLoader className="h-16 rounded-[12px]" />
          <SkeletonLoader className="h-16 rounded-[12px]" />
          <SkeletonLoader className="h-16 rounded-[12px]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--rahi-surface)] text-[var(--rahi-fg-muted)]">
            <Bell size={26} strokeWidth={1.75} />
          </span>
          <h2 className="mt-4 text-[18px] font-bold text-[var(--rahi-fg)]">
            No notifications yet
          </h2>
          <p className="mt-1 text-[14px] text-[var(--rahi-fg-muted)]">
            Your latest updates will appear here.
          </p>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <NotificationGroup
            title="Today"
            items={grouped.today}
            language={language}
            headerAction={markAllAction}
            onOpen={(item) => void handleOpenNotification(item)}
            onOpenActions={setActionItem}
            onDelete={(id) => void handleDeleteNotification(id)}
          />
          <NotificationGroup
            title="Yesterday"
            items={grouped.yesterday}
            language={language}
            headerAction={grouped.today.length === 0 ? markAllAction : undefined}
            onOpen={(item) => void handleOpenNotification(item)}
            onOpenActions={setActionItem}
            onDelete={(id) => void handleDeleteNotification(id)}
          />
          <NotificationGroup
            title="Earlier"
            items={grouped.earlier}
            language={language}
            headerAction={
              grouped.today.length === 0 && grouped.yesterday.length === 0
                ? markAllAction
                : undefined
            }
            onOpen={(item) => void handleOpenNotification(item)}
            onOpenActions={setActionItem}
            onDelete={(id) => void handleDeleteNotification(id)}
          />
        </div>
      )}

      {/* Long-Press / More Options Sheet */}
      <BottomSheet
        open={Boolean(actionItem)}
        onOpenChange={(open) => !open && setActionItem(null)}
        title={actionItem?.title || 'Notification'}
      >
        {actionItem && (
          <div className="space-y-1">
            {!actionItem.isRead ? (
              <button
                type="button"
                onClick={async () => {
                  const target = actionItem;
                  setActionItem(null);
                  await rahiService.markNotificationRead(target.id);
                  await queryClient.invalidateQueries({
                    queryKey: ['notifications', currentUser?.id],
                  });
                }}
                className="flex min-h-[46px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer"
              >
                <Check size={18} strokeWidth={2} className="text-[#1E3A8A] dark:text-[#93C5FD]" />
                Mark as read
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const target = actionItem;
                  setActionItem(null);
                  await rahiService.markNotificationUnread(target.id);
                  await queryClient.invalidateQueries({
                    queryKey: ['notifications', currentUser?.id],
                  });
                }}
                className="flex min-h-[46px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer"
              >
                <Bell size={18} strokeWidth={2} className="text-[#1E3A8A] dark:text-[#93C5FD]" />
                Mark as unread
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const targetId = actionItem.id;
                setActionItem(null);
                void handleDeleteNotification(targetId);
              }}
              className="flex min-h-[46px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] dark:hover:bg-rose-950/35 cursor-pointer"
            >
              <Trash2 size={18} strokeWidth={2} />
              Delete notification
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
