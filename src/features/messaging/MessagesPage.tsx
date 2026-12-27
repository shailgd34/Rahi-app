import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useCommunicationStore } from '@/stores/useCommunicationStore';
import { useUIStore } from '@/stores/useUIStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import type { Message } from '@/types/domain';
import { generatePrototypeReply } from './chatUtils';
import { ChatListView } from './ChatListView';
import { ChatThreadView, type ChatThreadExportOverlay } from './ChatThreadView';
import { ChatSettingsSheet } from './ChatSettingsSheet';
import { CallScreensOverlay, type CallScreenMode } from './CallScreensOverlay';
import { ModalDialog } from '@/components/ui/Overlay';
import { TextAreaField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { Button } from '@/components/ui/Button';

export function MessagesPage({
  exportSettingsOpen = false,
  exportCallMode = null,
  exportReportOpen = false,
  exportThreadOverlay,
}: {
  exportSettingsOpen?: boolean;
  exportCallMode?: CallScreenMode | null;
  exportReportOpen?: boolean;
  exportThreadOverlay?: ChatThreadExportOverlay;
} = {}) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { conversationId: paramConvId } = useParams<{ conversationId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const { isPhoneFrame } = useMobileFrame();

  const {
    activeConversationId,
    setActiveConversationId,
    messageDrafts,
    setMessageDraft,
    clearMessageDraft,
  } = useCommunicationStore();

  const [settingsOpen, setSettingsOpen] = useState(exportSettingsOpen);
  const [callMode, setCallMode] = useState<CallScreenMode | null>(exportCallMode);
  const [reportOpen, setReportOpen] = useState(exportReportOpen);
  const [reportReason, setReportReason] = useState('Harassment or inappropriate behaviour');
  const [reportNote, setReportNote] = useState('');

  const queryConvId = paramConvId || searchParams.get('conversation');

  const convsQuery = useQuery({
    queryKey: ['conversations', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listConversations(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const allConversations = convsQuery.data ?? [];

  useEffect(() => {
    if (queryConvId) {
      setActiveConversationId(queryConvId);
    }
  }, [queryConvId, setActiveConversationId]);

  const activeConv =
    allConversations.find((c) => c.id === (queryConvId || activeConversationId)) ?? null;

  // On desktop non-frame view, default-select first conversation in split pane if none open
  const desktopSelectedConv = activeConv ?? (!isPhoneFrame ? allConversations[0] ?? null : null);
  const openThreadConv = isPhoneFrame
    ? queryConvId
      ? activeConv
      : null
    : queryConvId
      ? activeConv
      : null;

  const displayedThread = isPhoneFrame ? openThreadConv : openThreadConv ?? desktopSelectedConv;

  useEffect(() => {
    if (!displayedThread || displayedThread.unreadCount <= 0) return;
    void rahiService.markConversationRead(displayedThread.id).then(() => {
      void queryClient.invalidateQueries({ queryKey: ['conversations', currentUser?.id] });
    });
  }, [displayedThread, currentUser?.id, queryClient]);

  const messagesQuery = useQuery({
    queryKey: ['messages', displayedThread?.id],
    queryFn: () => (displayedThread ? rahiService.listMessages(displayedThread.id) : []),
    enabled: Boolean(displayedThread),
  });

  const providerQuery = useQuery({
    queryKey: ['provider-profile', displayedThread?.providerId],
    queryFn: () =>
      displayedThread ? rahiService.getProviderById(displayedThread.providerId) : null,
    enabled: Boolean(displayedThread),
  });

  const baseMessagesPath =
    currentUser?.activeRole === 'provider' ? '/provider/messages' : '/app/messages';

  const handleSelectConversation = (convId: string) => {
    setActiveConversationId(convId);
    if (isPhoneFrame || window.innerWidth < 768) {
      setSearchParams({ conversation: convId });
    } else {
      setSearchParams({ conversation: convId }, { replace: true });
    }
  };

  const handleBackToList = () => {
    if (paramConvId) {
      navigate(baseMessagesPath);
    } else {
      setSearchParams({});
    }
  };

  const handleSendMessage = async (payload: {
    text: string;
    type?: Message['type'];
    imageUrl?: string;
    imageCaption?: string;
    voiceUrl?: string;
    voiceDurationSec?: number;
    voiceWaveform?: number[];
    replyToId?: string;
    replyToSenderName?: string;
    replyToText?: string;
  }) => {
    if (!currentUser || !displayedThread || displayedThread.isBlocked) return;

    await rahiService.sendMessage({
      conversationId: displayedThread.id,
      senderId: currentUser.id,
      ...payload,
    });
    clearMessageDraft(displayedThread.id);
    await queryClient.invalidateQueries({ queryKey: ['messages', displayedThread.id] });
    await queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });

    // Simulated realistic prototype reply when customer writes
    if (displayedThread.customerId === currentUser.id && (!payload.type || payload.type === 'text')) {
      const targetConv = displayedThread;
      const replySeedText = payload.text;
      window.setTimeout(() => {
        void (async () => {
          const providerProfile = await rahiService.getProviderById(targetConv.providerId);
          const replySenderId = providerProfile?.userId ?? targetConv.providerId;
          await rahiService.sendMessage({
            conversationId: targetConv.id,
            senderId: replySenderId,
            text: generatePrototypeReply(targetConv, replySeedText),
            type: 'text',
          });
          await queryClient.invalidateQueries({ queryKey: ['messages', targetConv.id] });
          await queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });
        })();
      }, 1100);
    }
  };

  const handleEditMessage = async (messageId: string, text: string) => {
    if (!displayedThread || !currentUser) return;
    await rahiService.editMessage(messageId, text);
    await queryClient.invalidateQueries({ queryKey: ['messages', displayedThread.id] });
    await queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });
    addToast({ title: 'Message updated', variant: 'success' });
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!displayedThread || !currentUser) return;
    await rahiService.deleteMessage(messageId);
    await queryClient.invalidateQueries({ queryKey: ['messages', displayedThread.id] });
    await queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });
    addToast({ title: 'Message deleted', variant: 'default' });
  };

  const handleToggleBlock = async (convId?: string) => {
    const targetId = convId ?? displayedThread?.id;
    if (!targetId || !currentUser) return;
    const updated = await rahiService.toggleConversationBlock(targetId, currentUser.id);
    await queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });
    addToast({
      title: updated.isBlocked ? 'User blocked' : 'User unblocked',
      variant: 'default',
    });
  };

  const handleToggleArchive = async () => {
    if (!displayedThread || !currentUser) return;
    const updated = await rahiService.toggleConversationArchive(displayedThread.id);
    await queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });
    addToast({
      title: updated.isArchived ? 'Chat archived' : 'Moved to active chats',
      variant: 'default',
    });
  };

  const handleToggleMute = async () => {
    if (!displayedThread || !currentUser) return;
    const updated = await rahiService.toggleConversationMute(displayedThread.id);
    await queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });
    addToast({
      title: updated.isMuted ? 'Notifications muted' : 'Notifications unmuted',
      variant: 'default',
    });
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Ignore clipboard permissions
    }
    addToast({ title: 'Message copied', variant: 'success' });
  };

  const blockedConversations = allConversations.filter((c) => c.isBlocked);
  const showFullScreenMobileThread = Boolean(queryConvId && displayedThread);

  return (
    <div
      className={
        showFullScreenMobileThread
          ? 'flex h-full flex-1 min-h-0 flex-col overflow-hidden bg-[#F5F6F8]'
          : 'min-h-full bg-[#F5F6F8]'
      }
    >
      {showFullScreenMobileThread && displayedThread ? (
        <div className="mx-auto flex h-full w-full max-w-2xl flex-1 min-h-0 flex-col">
          <ChatThreadView
            conversation={displayedThread}
            messages={messagesQuery.data ?? []}
            loading={messagesQuery.isLoading}
            currentUserId={currentUser?.id ?? ''}
            draftText={messageDrafts[displayedThread.id] ?? ''}
            providerProfile={providerQuery.data ?? null}
            onBack={handleBackToList}
            onDraftChange={(txt) => setMessageDraft(displayedThread.id, txt)}
            onSendMessage={handleSendMessage}
            onEditMessage={handleEditMessage}
            onDeleteMessage={handleDeleteMessage}
            onOpenCall={setCallMode}
            onToggleArchive={() => void handleToggleArchive()}
            onToggleBlock={() => void handleToggleBlock()}
            onOpenReport={() => setReportOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onCopyText={(txt) => void handleCopyText(txt)}
            showBackOnDesktop
          />
        </div>
      ) : isPhoneFrame ? (
        <ChatListView
          conversations={allConversations}
          loading={convsQuery.isLoading}
          activeConversationId={displayedThread?.id ?? null}
          onSelectConversation={handleSelectConversation}
          onMarkAllRead={() => {
            if (!currentUser) return;
            void rahiService.markAllConversationsRead(currentUser.id).then(() => {
              void queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });
              addToast({ title: 'All chats marked as read', variant: 'success' });
            });
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onDiscoverListings={() => navigate('/app/food')}
        />
      ) : (
        /* Responsive Web Desktop Split View + Mobile Stack */
        <div className="mx-auto grid w-full min-w-0 max-w-6xl overflow-x-hidden md:h-[calc(100dvh-76px)] md:grid-cols-[340px_1fr] md:overflow-hidden md:bg-white md:shadow-[var(--rahi-shadow-card)]">
          <div className="min-w-0 md:border-r md:border-[#E5E7EB] md:overflow-y-auto">
            <ChatListView
              conversations={allConversations}
              loading={convsQuery.isLoading}
              activeConversationId={displayedThread?.id ?? null}
              onSelectConversation={handleSelectConversation}
              onMarkAllRead={() => {
                if (!currentUser) return;
                void rahiService.markAllConversationsRead(currentUser.id).then(() => {
                  void queryClient.invalidateQueries({ queryKey: ['conversations', currentUser.id] });
                  addToast({ title: 'All chats marked as read', variant: 'success' });
                });
              }}
              onOpenSettings={() => setSettingsOpen(true)}
              onDiscoverListings={() => navigate('/app/food')}
            />
          </div>

          <div className="hidden md:block md:h-full md:overflow-hidden">
            {displayedThread ? (
              <ChatThreadView
                conversation={displayedThread}
                messages={messagesQuery.data ?? []}
                loading={messagesQuery.isLoading}
                currentUserId={currentUser?.id ?? ''}
                draftText={messageDrafts[displayedThread.id] ?? ''}
                providerProfile={providerQuery.data ?? null}
                onBack={handleBackToList}
                onDraftChange={(txt) => setMessageDraft(displayedThread.id, txt)}
                onSendMessage={handleSendMessage}
                onEditMessage={handleEditMessage}
                onDeleteMessage={handleDeleteMessage}
                onOpenCall={setCallMode}
                onToggleArchive={() => void handleToggleArchive()}
                onToggleBlock={() => void handleToggleBlock()}
                onOpenReport={() => setReportOpen(true)}
                onOpenSettings={() => setSettingsOpen(true)}
                onCopyText={(txt) => void handleCopyText(txt)}
                exportThreadOverlay={exportThreadOverlay}
              />
            ) : null}
          </div>
        </div>
      )}

      {/* Screens #5, #6, #7: Incoming Call, Audio Call, Video Call */}
      {callMode && displayedThread && (
        <CallScreensOverlay
          mode={callMode}
          participantName={displayedThread.participantName}
          participantAvatar={displayedThread.participantAvatar}
          listingTitle={displayedThread.listingTitle}
          userAvatar={currentUser?.avatarUrl}
          onModeChange={setCallMode}
          onClose={() => setCallMode(null)}
        />
      )}

      {/* Screen #10: Chat Settings */}
      <ChatSettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        conversation={displayedThread}
        blockedConversations={blockedConversations}
        onToggleMute={displayedThread ? () => void handleToggleMute() : undefined}
        onToggleArchive={displayedThread ? () => void handleToggleArchive() : undefined}
        onToggleBlock={(id) => void handleToggleBlock(id)}
        onOpenReport={() => setReportOpen(true)}
        onSimulateIncomingCall={displayedThread ? (kind) => setCallMode(kind) : undefined}
      />

      {/* Report User / Conversation Modal */}
      <ModalDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        title="Report Conversation"
        description="Help keep Rahi safe by flagging spam, abusive messages, or fake listings."
      >
        <div className="space-y-4">
          <SelectField
            label="Reason"
            value={reportReason}
            onValueChange={setReportReason}
            options={[
              { value: 'Harassment or inappropriate behaviour', label: 'Harassment or inappropriate behaviour' },
              { value: 'Spam or misleading message', label: 'Spam or misleading message' },
              { value: 'Asking payment outside Rahi', label: 'Asking payment outside Rahi' },
              { value: 'Fake listing or contact', label: 'Fake listing or contact' },
            ]}
          />
          <TextAreaField
            label="Additional details"
            value={reportNote}
            onChange={(e) => setReportNote(e.target.value)}
            placeholder="Describe what happened…"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={reportNote.trim().length < 5}
              onClick={async () => {
                if (!currentUser || !displayedThread) return;
                await rahiService.submitReport({
                  reporterId: currentUser.id,
                  targetType: 'conversation',
                  targetId: displayedThread.id,
                  targetLabel: `${displayedThread.participantName} · ${displayedThread.listingTitle}`,
                  reason: reportReason,
                  details: reportNote.trim(),
                });
                setReportOpen(false);
                setReportNote('');
                addToast({
                  title: 'Report submitted',
                  description: 'Moderators will review this conversation.',
                  variant: 'success',
                });
              }}
            >
              Submit Report
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
