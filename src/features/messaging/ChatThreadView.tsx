import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArrowClockwise,
  ArrowLeft,
  ArrowUUpLeft,
  CaretDown,
  CaretUp,
  ChatCircleText,
  Check,
  Checks,
  Copy,
  DotsThreeVertical,
  Flag,
  GearSix,
  Image as ImageIcon,
  Microphone,
  Paperclip,
  PaperPlaneRight,
  PencilSimple,
  Phone,
  PhoneCall,
  Prohibit,
  ShieldCheck,
  Star,
  Trash,
  VideoCamera,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import type { Conversation, Message, ProviderProfile } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { useCommunicationStore } from '@/stores/useCommunicationStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { formatCurrencyMinor, formatDateTime } from '@/utils/format';
import {
  formatConversationTime,
  formatMessageDayLabel,
  getStarterPrompts,
  SAMPLE_CHAT_PHOTOS,
} from './chatUtils';
import { VoiceRecorderSheet } from './VoiceRecorderSheet';
import { VoiceMessageBubble } from './VoiceMessageBubble';
import { AttachmentPreviewModal, ChatImageViewer } from './AttachmentPreviewModal';
import type { CallScreenMode } from './CallScreensOverlay';
import { BottomSheet } from '@/components/ui/Overlay';
import { cn } from '@/utils/cn';

export type ChatThreadExportOverlay =
  | 'messageAction'
  | 'attachmentSheet'
  | 'attachmentPreview'
  | 'moreMenu'
  | 'providerProfile'
  | 'voiceRecorder';

interface ChatThreadViewProps {
  conversation: Conversation;
  messages: Message[];
  loading: boolean;
  currentUserId: string;
  draftText: string;
  providerProfile: ProviderProfile | null;
  onBack: () => void;
  onDraftChange: (text: string) => void;
  onSendMessage: (payload: {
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
  }) => Promise<void>;
  onEditMessage: (messageId: string, text: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
  onOpenCall: (mode: CallScreenMode) => void;
  onToggleArchive: () => void;
  onToggleBlock: () => void;
  onOpenReport: () => void;
  onOpenSettings: () => void;
  onCopyText: (text: string) => void;
  showBackOnDesktop?: boolean;
  exportThreadOverlay?: ChatThreadExportOverlay;
}

export function ChatThreadView({
  conversation,
  messages,
  loading,
  currentUserId,
  draftText,
  providerProfile,
  onBack,
  onDraftChange,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onOpenCall,
  onToggleArchive,
  onToggleBlock,
  onOpenReport,
  onOpenSettings,
  onCopyText,
  showBackOnDesktop = false,
  exportThreadOverlay,
}: ChatThreadViewProps) {
  const { isPhoneFrame } = useMobileFrame();
  const readReceiptsEnabled = useCommunicationStore((s) => s.readReceiptsEnabled);
  const showServicePreview = useCommunicationStore((s) => s.showServicePreview);

  const [voiceMode, setVoiceMode] = useState(exportThreadOverlay === 'voiceRecorder');
  const [quickActionsExpanded, setQuickActionsExpanded] = useState(true);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [editingMsg, setEditingMsg] = useState<Message | null>(null);
  const [selectedMsg, setSelectedMsg] = useState<Message | null>(() =>
    exportThreadOverlay === 'messageAction' ? (messages[0] ?? null) : null,
  );
  const [attachmentSheetOpen, setAttachmentSheetOpen] = useState(
    exportThreadOverlay === 'attachmentSheet',
  );
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(
    exportThreadOverlay === 'attachmentPreview' ? '/assets/food/special-thali.webp' : null,
  );
  const [viewingImage, setViewingImage] = useState<{ url: string; caption?: string } | null>(null);
  const [moreMenuOpen, setMoreMenuOpen] = useState(exportThreadOverlay === 'moreMenu');
  const [profileSheetOpen, setProfileSheetOpen] = useState(
    exportThreadOverlay === 'providerProfile',
  );
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (exportThreadOverlay === 'messageAction' && !selectedMsg && messages.length > 0) {
      setSelectedMsg(messages[0]!);
    }
  }, [exportThreadOverlay, selectedMsg, messages]);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const theme = SERVICE_THEMES[conversation.category];
  const accentColor = theme.primaryHex;

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [conversation.id, messages.length]);

  useEffect(() => {
    setVoiceMode(false);
    setReplyingTo(null);
    setEditingMsg(null);
    setSelectedMsg(null);
  }, [conversation.id]);

  const groupedMessages = useMemo(() => {
    const groups: Array<{ dayLabel: string; items: Message[] }> = [];
    for (const msg of messages) {
      const label = formatMessageDayLabel(msg.createdAt);
      const lastGroup = groups[groups.length - 1];
      if (!lastGroup || lastGroup.dayLabel !== label) {
        groups.push({ dayLabel: label, items: [msg] });
      } else {
        lastGroup.items.push(msg);
      }
    }
    return groups;
  }, [messages]);

  const handleSubmitText = async (e?: React.FormEvent, directText?: string) => {
    e?.preventDefault();
    if (conversation.isBlocked || sending) return;
    const text = (directText ?? draftText).trim();
    if (!text) return;

    setSending(true);
    try {
      if (editingMsg && !directText) {
        await onEditMessage(editingMsg.id, text);
        setEditingMsg(null);
        onDraftChange('');
      } else {
        await onSendMessage({
          text,
          type: 'text',
          replyToId: replyingTo?.id,
          replyToSenderName: replyingTo
            ? replyingTo.senderId === currentUserId
              ? 'You'
              : conversation.participantName
            : undefined,
          replyToText: replyingTo
            ? replyingTo.type === 'voice'
              ? 'Voice message'
              : replyingTo.type === 'image'
                ? replyingTo.imageCaption || 'Photo'
                : replyingTo.text
            : undefined,
        });
        setReplyingTo(null);
        if (!directText) onDraftChange('');
      }
    } finally {
      setSending(false);
    }
  };

  const handlePickDeviceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
    setAttachmentSheetOpen(false);
  };

  const statusText = conversation.isBlocked
    ? 'Blocked'
    : conversation.isOnline
      ? 'Online'
      : `Last seen ${formatConversationTime(conversation.lastSeenAt ?? conversation.lastMessageAt)}`;

  const starterPrompts = getStarterPrompts(conversation.category);

  return (
    <div
      className={cn(
        'relative flex h-full flex-1 min-h-0 flex-col overflow-hidden bg-[#F5F6F8]',
        !isPhoneFrame && 'md:h-full',
      )}
    >
      {/* Sticky Conversation Header (Aligned to Master Chats Header) */}
      <header
        className={cn(
          'z-20 flex shrink-0 items-center justify-between gap-2 bg-[var(--rahi-surface-elevated)] px-4 shadow-[0_1px_4px_rgba(15,23,42,0.05)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.4)]',
          isPhoneFrame ? 'py-2.5' : 'py-2.5 safe-top',
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chats"
            className={cn(
              'inline-flex h-11 w-11 -ml-2 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer',
              !showBackOnDesktop && !isPhoneFrame && 'md:hidden',
            )}
          >
            <ArrowLeft className="h-5 w-5" weight="bold" />
          </button>

          <button
            type="button"
            onClick={() => setProfileSheetOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] px-1 py-1 text-left hover:bg-[#F8FAFC] cursor-pointer"
          >
            <div className="relative shrink-0">
              {conversation.participantAvatar ? (
                <img
                  src={conversation.participantAvatar}
                  alt={conversation.participantName}
                  className="h-10 w-10 rounded-full object-cover object-top"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F6F8] text-[14px] font-semibold text-[#111827]">
                  {conversation.participantName.slice(0, 2).toUpperCase()}
                </div>
              )}
              {conversation.isOnline && !conversation.isBlocked && (
                <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full bg-[#15803D] ring-2 ring-white" />
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate text-[16px] leading-[20px] font-semibold text-[#111827]">
                {conversation.participantName}
              </p>
              <p
                className={cn(
                  'truncate text-[14px] leading-[20px]',
                  conversation.isOnline && !conversation.isBlocked
                    ? 'font-medium text-[#15803D]'
                    : 'text-[#475569]',
                )}
              >
                {statusText}
              </p>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMoreMenuOpen(true)}
          aria-label="Conversation options"
          className="inline-flex h-11 w-11 -mr-2 shrink-0 items-center justify-center rounded-full text-[var(--rahi-fg)] hover:bg-[var(--rahi-surface)] cursor-pointer"
        >
          <DotsThreeVertical className="h-5 w-5" weight="bold" />
        </button>
      </header>

      {/* Scrollable Conversation Area */}
      <div
        ref={scrollContainerRef}
        className="relative min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-4 space-y-4"
      >
        {/* Compact Service Context Card shown ONCE at top of conversation */}
        {showServicePreview && (
          <div className="flex items-center justify-between gap-3 rounded-[14px] bg-white p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
            <div className="flex min-w-0 items-center gap-3">
              {conversation.listingImage && (
                <img
                  src={conversation.listingImage}
                  alt={conversation.listingTitle}
                  className="h-12 w-12 shrink-0 rounded-[10px] object-cover"
                />
              )}
              <div className="min-w-0">
                <p className="truncate text-[14px] leading-[19px] font-semibold text-[#111827]">
                  {conversation.listingTitle}
                </p>
                {conversation.listingPriceMinor !== undefined && (
                  <p className="text-[14px] leading-[20px] font-medium text-[#475569]">
                    {formatCurrencyMinor(conversation.listingPriceMinor, 'INR')}{' '}
                    {conversation.listingPriceSuffix ?? ''}
                  </p>
                )}
              </div>
            </div>
            <Link
              to={`/app/listings/${conversation.listingId}`}
              className="inline-flex min-h-[36px] shrink-0 items-center rounded-[8px] bg-[#F5F6F8] px-3 text-[14px] font-semibold text-[#111827] hover:bg-[#E5E7EB]"
            >
              View Details
            </Link>
          </div>
        )}

        {/* Messages / Empty Chat State */}
        {loading ? (
          <div className="py-12 text-center text-[14px] text-[#475569]">Loading messages…</div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#475569] shadow-xs">
              <ChatCircleText className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-[16px] font-bold text-[#111827]">Start the conversation</h2>
            <p className="mt-1 max-w-[260px] text-[14px] leading-[19px] text-[#475569]">
              {conversation.category === 'food'
                ? `Ask ${conversation.participantName} about meal availability, spice level, or pickup timing.`
                : conversation.category === 'ride'
                  ? `Ask ${conversation.participantName} about available seats, pickup spot, or luggage.`
                  : `Ask ${conversation.participantName} about room availability, rent, or visit timing.`}
            </p>
            {!conversation.isBlocked && (
              <div className="mt-4 flex max-w-[272px] flex-col items-center gap-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void handleSubmitText(undefined, prompt)}
                    className="min-h-[38px] w-full rounded-full bg-white px-4 py-2 text-[14px] font-medium text-[#111827] shadow-[0_1px_4px_rgba(15,23,42,0.06)] hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          groupedMessages.map((group) => (
            <div key={group.dayLabel} className="space-y-3">
              {/* Day Separator */}
              <div className="flex justify-center">
                <span className="rounded-full bg-white px-3 py-1 text-[14px] font-medium text-[#475569] shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
                  {group.dayLabel}
                </span>
              </div>

              {group.items.map((msg) => {
                const isMine = msg.senderId === currentUserId;
                const isFailed = msg.status === 'failed';
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex flex-col max-w-[82%]',
                      isMine ? 'ml-auto items-end' : 'items-start',
                    )}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedMsg(msg)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedMsg(msg);
                        }
                      }}
                      style={isMine && !isFailed ? { backgroundColor: accentColor } : undefined}
                      className={cn(
                        'rounded-[16px] px-3.5 py-2.5 text-left transition-opacity focus-visible:outline-2 cursor-pointer',
                        isFailed
                          ? 'bg-[#FEF2F2] text-[#B91C1C]'
                          : isMine
                            ? 'rounded-tr-[4px] text-white'
                            : 'rounded-tl-[4px] bg-white text-[#111827] shadow-[0_1px_4px_rgba(15,23,42,0.06)]',
                      )}
                    >
                      {/* Reply Quote */}
                      {msg.replyToText && (
                        <div
                          className={cn(
                            'mb-2 rounded-[8px] border-l-2 px-2.5 py-1.5 text-[14px] leading-[20px]',
                            isMine
                              ? 'border-white/75 bg-white/14 text-white/95'
                              : 'border-[#1E3A8A] bg-[#F5F6F8] text-[#475569]',
                          )}
                        >
                          <p className="font-semibold">{msg.replyToSenderName || 'Message'}</p>
                          <p className="line-clamp-1">{msg.replyToText}</p>
                        </div>
                      )}

                      {/* Image Attachment */}
                      {msg.type === 'image' && msg.imageUrl ? (
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingImage({ url: msg.imageUrl!, caption: msg.imageCaption });
                            }}
                            aria-label="Open shared image"
                            className="block overflow-hidden rounded-[10px] cursor-pointer"
                          >
                            <img
                              src={msg.imageUrl}
                              alt={msg.imageCaption || 'Shared image'}
                              className="max-h-56 w-56 object-cover"
                            />
                          </button>
                          {msg.imageCaption && (
                            <p className="text-[15px] leading-[21px] break-words">{msg.imageCaption}</p>
                          )}
                        </div>
                      ) : msg.type === 'voice' ? (
                        <VoiceMessageBubble
                          durationSec={msg.voiceDurationSec}
                          waveform={msg.voiceWaveform}
                          voiceUrl={msg.voiceUrl}
                          isMine={isMine}
                          accentColor={accentColor}
                        />
                      ) : (
                        <p className="text-[15px] leading-[21px] break-words whitespace-pre-wrap">
                          {msg.text}
                        </p>
                      )}
                    </div>

                    {/* Timestamp & Delivery Status */}
                    <div className="mt-1 flex items-center gap-1.5 px-0.5 text-[14px] leading-[20px] text-[#475569]">
                      {msg.editedAt && <span>Edited ·</span>}
                      <span>{formatDateTime(msg.createdAt, 'h:mm a')}</span>
                      {isMine && !isFailed && (
                        <span aria-label={`Message ${msg.status}`} className="inline-flex items-center">
                          {msg.status === 'read' && readReceiptsEnabled ? (
                            <Checks className="h-3.5 w-3.5 text-[#1E3A8A]" weight="bold" />
                          ) : msg.status === 'delivered' || msg.status === 'read' ? (
                            <Checks className="h-3.5 w-3.5 text-[#475569]" weight="bold" />
                          ) : (
                            <Check className="h-3.5 w-3.5 text-[#475569]" weight="bold" />
                          )}
                        </span>
                      )}
                      {isFailed && (
                        <button
                          type="button"
                          onClick={() => void handleSubmitText(undefined, msg.text)}
                          className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] hover:underline cursor-pointer"
                        >
                          <ArrowClockwise className="h-3.5 w-3.5" />
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )}

        <div ref={bottomRef} />
      </div>

      {/* Vertical Floating Quick Call Actions (Video & Audio Call) */}
      {!conversation.isBlocked && !voiceMode && (
        <div className="pointer-events-none absolute right-3 bottom-[74px] z-20 flex flex-col items-center gap-2">
          {quickActionsExpanded && (
            <>
              <button
                type="button"
                onClick={() => onOpenCall('video')}
                aria-label="Start video call"
                className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#111827] shadow-[0_3px_12px_rgba(15,23,42,0.12)] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <VideoCamera className="h-[18px] w-[18px]" weight="regular" />
              </button>
              <button
                type="button"
                onClick={() => onOpenCall('audio')}
                aria-label="Start audio call"
                className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#111827] shadow-[0_3px_12px_rgba(15,23,42,0.12)] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <Phone className="h-[18px] w-[18px]" weight="regular" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setQuickActionsExpanded((v) => !v)}
            aria-label={quickActionsExpanded ? 'Collapse quick call actions' : 'Expand quick call actions'}
            className="pointer-events-auto inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#475569] shadow-[0_2px_8px_rgba(15,23,42,0.1)] hover:text-[#111827] cursor-pointer"
          >
            {quickActionsExpanded ? <CaretDown className="h-3.5 w-3.5" /> : <CaretUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}

      {/* Flush Bottom Composer / Voice Recorder / Blocked Banner */}
      {conversation.isBlocked ? (
        <div
          className={cn(
            'shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3 text-center space-y-2',
            !isPhoneFrame && 'safe-bottom',
          )}
        >
          <p className="text-[14px] font-medium text-[#B91C1C]">
            <WarningCircle className="mr-1 inline h-4 w-4" weight="fill" />
            You blocked {conversation.participantName}.
          </p>
          <button
            type="button"
            onClick={onToggleBlock}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#F5F6F8] px-4 text-[14px] font-semibold text-[#111827] hover:bg-[#E5E7EB] cursor-pointer"
          >
            Unblock to message
          </button>
        </div>
      ) : voiceMode ? (
        <div className={cn('shrink-0 bg-white', !isPhoneFrame && 'safe-bottom')}>
          <VoiceRecorderSheet
            accentColor={accentColor}
            onCancel={() => setVoiceMode(false)}
            onSend={async ({ durationSec, waveform, voiceUrl }) => {
              setVoiceMode(false);
              await onSendMessage({
                text: `Voice message (${Math.floor(durationSec / 60)}:${(durationSec % 60).toString().padStart(2, '0')})`,
                type: 'voice',
                voiceDurationSec: durationSec,
                voiceWaveform: waveform,
                voiceUrl,
              });
            }}
          />
        </div>
      ) : (
        <div
          className={cn(
            'shrink-0 border-t border-[#E5E7EB] bg-white px-3 py-2.5',
            !isPhoneFrame && 'safe-bottom',
          )}
        >
          {/* Active Reply or Edit Context Strip */}
          {(replyingTo || editingMsg) && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-[10px] bg-[#F5F6F8] px-3 py-2">
              <div className="min-w-0">
                <p style={{ color: accentColor }} className="text-[14px] font-semibold">
                  {editingMsg
                    ? 'Editing message'
                    : `Replying to ${replyingTo?.senderId === currentUserId ? 'yourself' : conversation.participantName}`}
                </p>
                <p className="truncate text-[14px] text-[#475569]">
                  {editingMsg ? editingMsg.text : replyingTo?.text}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReplyingTo(null);
                  if (editingMsg) {
                    setEditingMsg(null);
                    onDraftChange('');
                  }
                }}
                aria-label="Cancel reply or edit"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:text-[#111827] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmitText(e)} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAttachmentSheetOpen(true)}
              aria-label="Attach photo"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#475569] hover:bg-[#F5F6F8] hover:text-[#111827] cursor-pointer"
            >
              <Paperclip className="h-5 w-5" />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={draftText}
              onChange={(e) => onDraftChange(e.target.value)}
              placeholder="Type a message"
              aria-label="Type a message"
              className="h-11 min-w-0 flex-1 rounded-full bg-[#F5F6F8] px-4 text-[15px] text-[#111827] placeholder:text-[#475569] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            />

            {draftText.trim() ? (
              <button
                type="submit"
                disabled={sending}
                aria-label="Send message"
                style={{ backgroundColor: accentColor }}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-xs transition-opacity hover:opacity-95 cursor-pointer"
              >
                <PaperPlaneRight className="h-5 w-5" weight="fill" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setVoiceMode(true)}
                aria-label="Record voice message"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5F6F8] text-[#111827] hover:bg-[#E5E7EB] cursor-pointer"
              >
                <Microphone className="h-5 w-5" />
              </button>
            )}
          </form>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePickDeviceFile}
        className="hidden"
      />

      {/* Message Action Bottom Sheet (Reply, Copy, Edit, Delete) */}
      <BottomSheet
        open={Boolean(selectedMsg)}
        onOpenChange={(open) => !open && setSelectedMsg(null)}
        title="Message Actions"
      >
        {selectedMsg && (
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setEditingMsg(null);
                setReplyingTo(selectedMsg);
                setSelectedMsg(null);
                inputRef.current?.focus();
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
            >
              <ArrowUUpLeft className="h-5 w-5 text-[#475569]" />
              Reply
            </button>

            <button
              type="button"
              onClick={() => {
                onCopyText(selectedMsg.text);
                setSelectedMsg(null);
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
            >
              <Copy className="h-5 w-5 text-[#475569]" />
              Copy message
            </button>

            {selectedMsg.senderId === currentUserId && (!selectedMsg.type || selectedMsg.type === 'text') && (
              <button
                type="button"
                onClick={() => {
                  setReplyingTo(null);
                  setEditingMsg(selectedMsg);
                  onDraftChange(selectedMsg.text);
                  setSelectedMsg(null);
                  inputRef.current?.focus();
                }}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
              >
                <PencilSimple className="h-5 w-5 text-[#475569]" />
                Edit message
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const targetId = selectedMsg.id;
                setSelectedMsg(null);
                void onDeleteMessage(targetId);
              }}
              className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
            >
              <Trash className="h-5 w-5" />
              Delete message
            </button>
          </div>
        )}
      </BottomSheet>

      {/* Attachment Picker Sheet */}
      <BottomSheet
        open={attachmentSheetOpen}
        onOpenChange={setAttachmentSheetOpen}
        title="Send Image"
        description="Choose a photo from your device or select a sample preview."
      >
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{ backgroundColor: accentColor }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] px-4 text-[15px] font-semibold text-white cursor-pointer"
          >
            <ImageIcon className="h-5 w-5" />
            Choose photo from device
          </button>

          <div>
            <p className="mb-2 text-[14px] font-medium text-[#475569]">Quick demo photos</p>
            <div className="grid grid-cols-3 gap-2.5">
              {SAMPLE_CHAT_PHOTOS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setAttachmentSheetOpen(false);
                    setPendingImageUrl(sample.url);
                  }}
                  className="overflow-hidden rounded-[10px] bg-[#F5F6F8] text-left hover:opacity-90 cursor-pointer"
                >
                  <img src={sample.url} alt={sample.label} className="h-20 w-full object-cover" />
                  <p className="truncate px-2 py-1 text-[14px] font-medium text-[#111827]">
                    {sample.label}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>

      {/* Header More Options Sheet */}
      <BottomSheet open={moreMenuOpen} onOpenChange={setMoreMenuOpen} title="Conversation Options">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              setProfileSheetOpen(true);
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <ShieldCheck className="h-5 w-5 text-[#475569]" />
            View provider profile
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              onOpenCall('audio');
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <PhoneCall className="h-5 w-5 text-[#475569]" />
            Audio call
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              onOpenCall('video');
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <VideoCamera className="h-5 w-5 text-[#475569]" />
            Video call
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              onOpenSettings();
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <GearSix className="h-5 w-5 text-[#475569]" />
            Chat settings & incoming call preview
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              onToggleArchive();
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
          >
            <Archive className="h-5 w-5 text-[#475569]" />
            {conversation.isArchived ? 'Unarchive chat' : 'Archive chat'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              onToggleBlock();
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
          >
            <Prohibit className="h-5 w-5" />
            {conversation.isBlocked ? 'Unblock user' : 'Block user'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreMenuOpen(false);
              onOpenReport();
            }}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
          >
            <Flag className="h-5 w-5" />
            Report user
          </button>
        </div>
      </BottomSheet>

      {/* Provider Profile Sheet (tapped from Header) */}
      <BottomSheet
        open={profileSheetOpen}
        onOpenChange={setProfileSheetOpen}
        title={conversation.participantName}
        description={providerProfile?.city || 'Indore'}
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3.5">
            {conversation.participantAvatar ? (
              <img
                src={conversation.participantAvatar}
                alt={conversation.participantName}
                className="h-14 w-14 rounded-full object-cover object-top"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F6F8] text-[16px] font-semibold text-[#111827]">
                {conversation.participantName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-[17px] font-semibold text-[#111827]">
                {conversation.participantName}
              </p>
              <div className="mt-0.5 flex items-center gap-2 text-[14px] text-[#475569]">
                {providerProfile?.verificationStatus === 'approved' && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                    <ShieldCheck className="h-4 w-4" weight="fill" />
                    Verified
                  </span>
                )}
                {providerProfile && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#111827]">
                    <Star className="h-4 w-4 text-[#F59E0B]" weight="fill" />
                    {providerProfile.ratingAverage.toFixed(1)} ({providerProfile.reviewCount})
                  </span>
                )}
              </div>
            </div>
          </div>

          {providerProfile?.bio && (
            <p className="text-[14px] leading-[21px] text-[#374151]">{providerProfile.bio}</p>
          )}

          <div className="flex gap-2.5 pt-1">
            <Link
              to={`/app/listings/${conversation.listingId}`}
              onClick={() => setProfileSheetOpen(false)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[10px] bg-[#F5F6F8] px-4 text-[14px] font-semibold text-[#111827] hover:bg-[#E5E7EB]"
            >
              View Listing
            </Link>
            <button
              type="button"
              onClick={() => {
                setProfileSheetOpen(false);
                onOpenCall('audio');
              }}
              style={{ backgroundColor: accentColor }}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[10px] px-4 text-[14px] font-semibold text-white cursor-pointer"
            >
              <PhoneCall className="h-4 w-4" weight="fill" />
              Call
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Screen #8: Attachment Preview before Sending */}
      {pendingImageUrl && (
        <AttachmentPreviewModal
          imageUrl={pendingImageUrl}
          accentColor={accentColor}
          onCancel={() => setPendingImageUrl(null)}
          onSend={async (caption) => {
            const urlToSend = pendingImageUrl;
            setPendingImageUrl(null);
            await onSendMessage({
              text: caption.trim() || 'Photo',
              type: 'image',
              imageUrl: urlToSend,
              imageCaption: caption.trim() || undefined,
            });
          }}
        />
      )}

      {/* Fullscreen Photo Viewer */}
      {viewingImage && (
        <ChatImageViewer
          imageUrl={viewingImage.url}
          caption={viewingImage.caption}
          onClose={() => setViewingImage(null)}
        />
      )}
    </div>
  );
}
