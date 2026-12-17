import { create } from 'zustand';
import type { SupportedLanguage } from '@/types/domain';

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

export const useVoiceStore = create<VoiceState>((set, get) => ({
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
}));
