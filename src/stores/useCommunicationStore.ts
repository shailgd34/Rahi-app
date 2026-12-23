import { create, type StateCreator } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { persist, createJSONStorage } from 'zustand/middleware';
import { withExportScope } from './exportSupport';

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

const createCommunicationSlice: StateCreator<CommunicationState> = (set, get) => ({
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
});

const useRawCommunicationStore = create<CommunicationState>()(
  persist(createCommunicationSlice, {
    name: 'rahi-communication-store',
    version: 2,
    storage: createJSONStorage(() => localStorage),
  }),
);

export const useCommunicationStore = withExportScope(
  useRawCommunicationStore,
  'communication',
);

export function createIsolatedCommunicationStore(patch?: Partial<CommunicationState>) {
  const store = createStore<CommunicationState>()(createCommunicationSlice);
  if (patch) store.setState(patch);
  return store;
}
