import { useMemo, useState } from 'react';
import {
  BellSlash,
  ChatCircleText,
  Checks,
  DotsThreeVertical,
  FadersHorizontal,
  GearSix,
  MagnifyingGlass,
  X,
} from '@phosphor-icons/react';
import type { Conversation, ServiceCategory } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { formatConversationTime } from './chatUtils';
import { EmptyState, SkeletonLoader } from '@/components/ui/Feedback';
import { BottomSheet } from '@/components/ui/Overlay';
import { AppHeader, HeaderIconButton } from '@/components/navigation/AppHeader';
import { cn } from '@/utils/cn';

type ChatFilter = 'all' | 'unread' | 'archived' | ServiceCategory;

interface ChatListViewProps {
  conversations: Conversation[];
  loading: boolean;
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenSettings: () => void;
  onDiscoverListings?: () => void;
}

export function ChatListView({
  conversations,
  loading,
  activeConversationId,
  onSelectConversation,
  onMarkAllRead,
  onOpenSettings,
  onDiscoverListings,
}: ChatListViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ChatFilter>('all');
  const [menuOpen, setMenuOpen] = useState(false);

  const unreadTotal = useMemo(
    () => conversations.filter((c) => !c.isArchived).reduce((sum, c) => sum + c.unreadCount, 0),
    [conversations],
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (activeFilter === 'archived') {
        if (!conv.isArchived) return false;
      } else {
        if (conv.isArchived) return false;
        if (activeFilter === 'unread' && conv.unreadCount <= 0) return false;
        if (
          (activeFilter === 'food' || activeFilter === 'ride' || activeFilter === 'stay') &&
          conv.category !== activeFilter
        ) {
          return false;
        }
      }

      if (!q) return true;
      return (
        conv.participantName.toLowerCase().includes(q) ||
        conv.listingTitle.toLowerCase().includes(q) ||
        conv.lastMessageText.toLowerCase().includes(q)
      );
    });
  }, [conversations, searchQuery, activeFilter]);

  const filterOptions: Array<{ id: ChatFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'unread', label: unreadTotal > 0 ? `Unread (${unreadTotal})` : 'Unread' },
    { id: 'food', label: 'Food' },
    { id: 'ride', label: 'Ride' },
    { id: 'stay', label: 'Stay' },
    { id: 'archived', label: 'Archived' },
  ];

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-[var(--rahi-canvas)] pb-24">
      {/* Header: Standardized "Chats" Header + Search & Filter Bar */}
      <AppHeader
        variant="main"
        title="Chats"
        titleBadge={
          unreadTotal > 0 ? (
            <span className="rounded-full bg-[#1E3A8A] px-2 py-0.5 text-[14px] font-semibold text-white">
              {unreadTotal}
            </span>
          ) : undefined
        }
        rightSlot={
          <HeaderIconButton
            onClick={() => setMenuOpen(true)}
            aria-label="More chat options"
            className="-mr-2"
          >
            <DotsThreeVertical className="h-5 w-5" weight="bold" />
          </HeaderIconButton>
        }
      >
        <div className="space-y-2.5">
          {/* Search bar + Filter icon button beside it */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <MagnifyingGlass className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[var(--rahi-fg-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats or services"
                aria-label="Search chats"
                className="h-11 w-full rounded-[10px] bg-[var(--rahi-surface)] pl-10 pr-9 text-[15px] text-[var(--rahi-fg)] placeholder:text-[var(--rahi-fg-muted)] focus:bg-[var(--rahi-surface-elevated)] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear chat search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFilterOpen((o) => !o)}
              aria-label="Filter chats"
              aria-expanded={filterOpen}
              className={cn(
                'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] transition-colors cursor-pointer',
                filterOpen || activeFilter !== 'all'
                  ? 'bg-[#1E3A8A] text-white'
                  : 'bg-[var(--rahi-surface)] text-[var(--rahi-fg)] hover:opacity-90',
              )}
            >
              <FadersHorizontal className="h-5 w-5" />
            </button>
          </div>

          {(filterOpen || activeFilter !== 'all') && (
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pt-0.5">
              {filterOptions.map((opt) => {
                const selected = activeFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setActiveFilter(opt.id)}
                    className={cn(
                      'shrink-0 rounded-full px-3.5 py-1.5 text-[14px] font-medium transition-colors cursor-pointer min-h-[36px]',
                      selected
                        ? 'bg-[#1E3A8A] text-white'
                        : 'bg-[var(--rahi-surface)] text-[var(--rahi-fg-muted)] hover:text-[var(--rahi-fg)]',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </AppHeader>

      {/* Flat Conversation Rows */}
      <div className="mt-2 bg-white">
        {loading ? (
          <div className="space-y-3 p-4">
            <SkeletonLoader className="h-16 rounded-[10px]" />
            <SkeletonLoader className="h-16 rounded-[10px]" />
            <SkeletonLoader className="h-16 rounded-[10px]" />
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="px-4 py-8">
            <EmptyState
              icon={<ChatCircleText className="h-8 w-8" />}
              title={
                activeFilter === 'unread'
                  ? 'No unread messages'
                  : activeFilter === 'archived'
                    ? 'No archived chats'
                    : searchQuery
                      ? 'No matching conversations'
                      : 'No conversations yet'
              }
              description={
                searchQuery
                  ? 'Try searching by provider name, listing, or message text.'
                  : 'Book any Food, Ride, or Stay listing to message providers directly.'
              }
              actionLabel={
                activeFilter !== 'all' || searchQuery
                  ? 'Show all chats'
                  : onDiscoverListings
                    ? 'Explore services'
                    : undefined
              }
              onAction={
                activeFilter !== 'all' || searchQuery
                  ? () => {
                      setActiveFilter('all');
                      setSearchQuery('');
                    }
                  : onDiscoverListings
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E7EB]">
            {filteredConversations.map((conv) => {
              const isSelected = activeConversationId === conv.id;
              const accent = SERVICE_THEMES[conv.category].primaryHex;
              return (
                <li key={conv.id}>
                  <button
                    type="button"
                    onClick={() => onSelectConversation(conv.id)}
                    className={cn(
                      'flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors cursor-pointer',
                      isSelected ? 'bg-[#F8FAFC]' : 'bg-white hover:bg-[#F8FAFC]',
                    )}
                  >
                    {/* Avatar + Online Indicator */}
                    <div className="relative shrink-0">
                      {conv.participantAvatar ? (
                        <img
                          src={conv.participantAvatar}
                          alt={conv.participantName}
                          className="h-12 w-12 rounded-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F6F8] text-[15px] font-semibold text-[#111827]">
                          {conv.participantName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      {conv.isOnline && !conv.isBlocked && (
                        <span
                          aria-label="Online"
                          className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-[#15803D] ring-2 ring-white"
                        />
                      )}
                    </div>

                    {/* Details & Preview */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-[16px] leading-[22px] font-semibold text-[#111827]">
                          {conv.participantName}
                        </p>
                        <span
                          className={cn(
                            'shrink-0 text-[14px] leading-[20px]',
                            conv.unreadCount > 0
                              ? 'font-semibold text-[#111827]'
                              : 'text-[#475569]',
                          )}
                        >
                          {formatConversationTime(conv.lastMessageAt)}
                        </span>
                      </div>

                      <p className="mt-0.5 truncate text-[14px] leading-[20px] font-medium text-[#475569]">
                        {conv.listingTitle}
                      </p>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p
                          className={cn(
                            'truncate text-[14px] leading-[20px]',
                            conv.unreadCount > 0 ? 'font-medium text-[#111827]' : 'text-[#475569]',
                          )}
                        >
                          {conv.isBlocked ? 'Conversation blocked' : conv.lastMessageText}
                        </p>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {conv.isMuted && <BellSlash className="h-3.5 w-3.5 text-[#475569]" />}
                          {conv.unreadCount > 0 && (
                            <span
                              style={{ backgroundColor: accent }}
                              className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[13px] font-semibold text-white tabular-nums"
                            >
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Header More Options Sheet */}
      <BottomSheet
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title="Chat Options"
      >
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onMarkAllRead();
              setMenuOpen(false);
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <Checks className="h-5 w-5 text-[#475569]" />
            Mark all chats as read
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveFilter((f) => (f === 'archived' ? 'all' : 'archived'));
              setMenuOpen(false);
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <ChatCircleText className="h-5 w-5 text-[#475569]" />
            {activeFilter === 'archived' ? 'View active chats' : 'View archived chats'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenSettings();
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <GearSix className="h-5 w-5 text-[#475569]" />
            Chat settings
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
