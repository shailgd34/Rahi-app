import { create, type StateCreator } from 'zustand';
import { createStore } from 'zustand/vanilla';
import type { SupportedLanguage } from '@/types/domain';
import { withExportScope } from './exportSupport';

export interface VoiceHistoryItem {
  id: string;
  query: string;
  responseText: string;
  intentSummary: string;
  routeTarget?: string;
  requiresConfirmation?: boolean;
  createdAt: string;
}

interface VoiceState {
  isOpen: boolean;
  status: 'idle' | 'listening' | 'processing' | 'responded' | 'error';
  transcript: string;
  errorReason: string | null;
  selectedLanguage: SupportedLanguage;
  history: VoiceHistoryItem[];
  openAssistant: () => void;
  closeAssistant: () => void;
  setStatus: (status: VoiceState['status']) => void;
  setTranscript: (transcript: string) => void;
  setErrorReason: (reason: string | null) => void;
  setSelectedLanguage: (lang: SupportedLanguage) => void;
  addHistoryItem: (item: VoiceHistoryItem) => void;
  clearHistory: () => void;
}

const createVoiceSlice: StateCreator<VoiceState> = (set, get) => ({
  isOpen: false,
  status: 'idle',
  transcript: '',
  errorReason: null,
  selectedLanguage: 'en',
  history: [],
  openAssistant: () => set({ isOpen: true, errorReason: null }),
  closeAssistant: () => set({ isOpen: false, status: 'idle' }),
  setStatus: (status) => set({ status }),
  setTranscript: (transcript) => set({ transcript }),
  setErrorReason: (errorReason) => set({ errorReason }),
  setSelectedLanguage: (selectedLanguage) => set({ selectedLanguage }),
  addHistoryItem: (item) => set({ history: [item, ...get().history].slice(0, 12) }),
  clearHistory: () => set({ history: [] }),
});

const useRawVoiceStore = create<VoiceState>(createVoiceSlice);

export const useVoiceStore = withExportScope(useRawVoiceStore, 'voice');

export function createIsolatedVoiceStore(patch?: Partial<VoiceState>) {
  const store = createStore<VoiceState>()(createVoiceSlice);
  if (patch) store.setState(patch);
  return store;
}
