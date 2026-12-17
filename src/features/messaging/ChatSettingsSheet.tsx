import {
  Archive,
  BellSlash,
  Check,
  Flag,
  Phone,
  Prohibit,
  VideoCamera,
} from '@phosphor-icons/react';
import type { Conversation } from '@/types/domain';
import { useCommunicationStore } from '@/stores/useCommunicationStore';
import { BottomSheet } from '@/components/ui/Overlay';
import { SwitchField } from '@/components/ui/Controls';
import { cn } from '@/utils/cn';

interface ChatSettingsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation?: Conversation | null;
  blockedConversations: Conversation[];
  onToggleMute?: () => void;
  onToggleArchive?: () => void;
  onToggleBlock?: (convId?: string) => void;
  onOpenReport?: () => void;
  onSimulateIncomingCall?: (kind: 'incoming-audio' | 'incoming-video') => void;
}

export function ChatSettingsSheet({
  open,
  onOpenChange,
  conversation,
  blockedConversations,
  onToggleMute,
  onToggleArchive,
  onToggleBlock,
  onOpenReport,
  onSimulateIncomingCall,
}: ChatSettingsSheetProps) {
  const {
    readReceiptsEnabled,
    showServicePreview,
    setReadReceiptsEnabled,
    setShowServicePreview,
  } = useCommunicationStore();

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Chat Settings"
      description="Privacy, conversation controls, and message preferences."
    >
      <div className="space-y-5">
        <div className="space-y-3">
          <SwitchField
            label="Read receipts"
            description="Show and receive blue read checkmarks"
            checked={readReceiptsEnabled}
            onCheckedChange={setReadReceiptsEnabled}
          />
          <SwitchField
            label="Show service context banner"
            description="Keep listing preview visible inside chat"
            checked={showServicePreview}
            onCheckedChange={setShowServicePreview}
          />
        </div>

        {conversation && (
          <div className="space-y-1.5 border-t border-[#E5E7EB] pt-4">
            <p className="text-[14px] font-semibold text-[#475569]">
              This conversation ({conversation.participantName})
            </p>

            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                className="flex min-h-[44px] w-full items-center justify-between rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <BellSlash className="h-5 w-5 text-[#475569]" />
                  {conversation.isMuted ? 'Unmute notifications' : 'Mute notifications'}
                </span>
                {conversation.isMuted && <Check className="h-4 w-4 text-[#15803D]" weight="bold" />}
              </button>
            )}

            {onToggleArchive && (
              <button
                type="button"
                onClick={onToggleArchive}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
              >
                <Archive className="h-5 w-5 text-[#475569]" />
                {conversation.isArchived ? 'Move back to Active chats' : 'Archive conversation'}
              </button>
            )}

            {onSimulateIncomingCall && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onSimulateIncomingCall('incoming-audio');
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#F5F6F8] px-3 text-[14px] font-medium text-[#111827] hover:bg-[#E5E7EB] cursor-pointer"
                >
                  <Phone className="h-4 w-4" />
                  Preview Voice Call
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onSimulateIncomingCall('incoming-video');
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#F5F6F8] px-3 text-[14px] font-medium text-[#111827] hover:bg-[#E5E7EB] cursor-pointer"
                >
                  <VideoCamera className="h-4 w-4" />
                  Preview Video Call
                </button>
              </div>
            )}

            {onToggleBlock && (
              <button
                type="button"
                onClick={() => onToggleBlock(conversation.id)}
                className={cn(
                  'flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium cursor-pointer',
                  conversation.isBlocked
                    ? 'text-[#15803D] hover:bg-[#F0FDF4]'
                    : 'text-[#DC2626] hover:bg-[#FEF2F2]',
                )}
              >
                <Prohibit className="h-5 w-5" />
                {conversation.isBlocked ? 'Unblock user' : 'Block user'}
              </button>
            )}

            {onOpenReport && (
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onOpenReport();
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-2 text-[15px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
              >
                <Flag className="h-5 w-5" />
                Report user
              </button>
            )}
          </div>
        )}

        {blockedConversations.length > 0 && (
          <div className="space-y-2 border-t border-[#E5E7EB] pt-4">
            <p className="text-[14px] font-semibold text-[#475569]">
              Blocked contacts ({blockedConversations.length})
            </p>
            <div className="divide-y divide-[#E5E7EB]">
              {blockedConversations.map((bc) => (
                <div key={bc.id} className="flex items-center justify-between py-2">
                  <span className="text-[14px] font-medium text-[#111827]">{bc.participantName}</span>
                  {onToggleBlock && (
                    <button
                      type="button"
                      onClick={() => onToggleBlock(bc.id)}
                      className="min-h-[36px] px-2.5 text-[14px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                    >
                      Unblock
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="rounded-[10px] bg-[#F5F6F8] px-3 py-2.5 text-[14px] leading-[20px] text-[#475569]">
          Prototype mode: messages, voice notes, and calls are simulated locally and are not sent over external networks.
        </p>
      </div>
    </BottomSheet>
  );
}
