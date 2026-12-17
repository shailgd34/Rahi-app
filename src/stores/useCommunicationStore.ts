import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface CommunicationState {
  activeConversationId: string | null;
  messageDrafts: Record<string, string>;
  readReceiptsEnabled: boolean;
  showServicePreview: boolean;
  setActiveConversationId: (id: string | null) => void;
  setMessageDraft: (conversationId: string, text: string) => void;
  clearMessageDraft: (conversationId: string) => void;
  setReadReceiptsEnabled: (enabled: boolean) => void;
  setShowServicePreview: (show: boolean) => void;
}

export const useCommunicationStore = create<CommunicationState>()(
  persist(
    (set, get) => ({
      activeConversationId: null,
      messageDrafts: {},
      readReceiptsEnabled: true,
      showServicePreview: true,
      setActiveConversationId: (activeConversationId) => set({ activeConversationId }),
      setMessageDraft: (conversationId, text) =>
        set({
          messageDrafts: {
            ...get().messageDrafts,
            [conversationId]: text,
          },
        }),
      clearMessageDraft: (conversationId) => {
        const next = { ...get().messageDrafts };
        delete next[conversationId];
        set({ messageDrafts: next });
      },
      setReadReceiptsEnabled: (readReceiptsEnabled) => set({ readReceiptsEnabled }),
      setShowServicePreview: (showServicePreview) => set({ showServicePreview }),
    }),
    {
      name: 'rahi-communication-store',
      version: 2,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
