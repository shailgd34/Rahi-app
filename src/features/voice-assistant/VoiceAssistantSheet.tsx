import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  AudioLines,
  BedDouble,
  Bookmark,
  Car,
  Languages,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  Utensils,
  X,
} from 'lucide-react';
import type { DiscoveryListingResult, VoiceIntentResult } from '@/services/interfaces';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDiscoveryStore } from '@/stores/useDiscoveryStore';
import { useLocationStore } from '@/stores/useLocationStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { useVoiceStore } from '@/stores/useVoiceStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { isSpeechRecognitionSupported, speakText, stopSpeaking } from '@/utils/speech';
import { ListingCard } from '@/components/shared/ListingCard';
import { cn } from '@/utils/cn';

const BAR_COUNT = 9;
const IDLE_BARS = [10, 14, 10, 16, 10, 14, 10];
const PROCESSING_BARS = [12, 22, 32, 22, 12];

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  onresult: (e: {
    results: ArrayLike<{ isFinal?: boolean; 0?: { transcript?: string } }>;
  }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

const SUGGESTED_TILES = [
  {
    id: 'food',
    label: 'Find food nearby',
    query: 'Find vegetarian food near me',
    icon: Utensils,
  },
  {
    id: 'ride',
    label: 'Find a ride',
    query: 'Find a ride from Indore to Bhopal',
    icon: Car,
  },
  {
    id: 'stay',
    label: 'Find a room',
    query: 'Show rooms under ₹5,000',
    icon: BedDouble,
  },
  {
    id: 'saved',
    label: 'Saved listings',
    query: 'Open my saved listings',
    icon: Bookmark,
  },
] as const;

export function VoiceAssistantSheet() {
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.currentUser);
  const currentLocation = useLocationStore((s) => s.currentLocation);
  const { isPhoneFrame, portalContainer } = useMobileFrame();

  const {
    isOpen,
    closeAssistant,
    status,
    setStatus,
    transcript,
    setTranscript,
    errorReason,
    setErrorReason,
    addHistoryItem,
  } = useVoiceStore();

  const { language, setLanguage, accessibility } = usePreferencesStore();
  const {
    updateFilters,
    setActiveCategory,
    savedListingIds,
    toggleSavedListing,
  } = useDiscoveryStore();
  const addToast = useUIStore((s) => s.addToast);

  const reducedMotion = accessibility.reducedMotion;
  const speechSupported = isSpeechRecognitionSupported();

  const [lastQuery, setLastQuery] = useState('');
  const [replyText, setReplyText] = useState('');
  const [matchedListings, setMatchedListings] = useState<DiscoveryListingResult[]>([]);
  const [intentResult, setIntentResult] = useState<VoiceIntentResult | null>(null);
  const [liveWave, setLiveWave] = useState<number[]>(Array.from({ length: BAR_COUNT }, () => 18));
  const [hasLiveMicAudio, setHasLiveMicAudio] = useState(false);

  const recognitionRef = useRef<SpeechRecInstance | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopAudioMonitor = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close().catch(() => undefined);
    }
    audioCtxRef.current = null;
    setHasLiveMicAudio(false);
  };

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore cleanup errors
    }
    recognitionRef.current = null;
    stopAudioMonitor();
  };

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      stopSpeaking();
    }
    return () => {
      stopListening();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const executeIntent = async (queryText: string) => {
    const clean = queryText.trim();
    if (!clean) return;
    stopListening();
    setLastQuery(clean);
    setStatus('processing');
    setErrorReason(null);
    setIntentResult(null);
    setMatchedListings([]);

    try {
      const result = await rahiService.interpretVoiceQuery(clean, language);
      setIntentResult(result);
      setReplyText(result.replyText);

      // Load actual listing results when searching or asking for saved items
      if (result.intent === 'open_saved') {
        const all = await rahiService.discoverListings({
          userLocation: currentLocation,
          filters: { query: '', maxDistanceKm: 500, sortBy: 'distance', verifiedOnly: false },
          userId: currentUser?.id,
        });
        setMatchedListings(all.filter((item) => savedListingIds.includes(item.listing.id)).slice(0, 4));
      } else if (result.filters) {
        if (result.filters.category) setActiveCategory(result.filters.category);
        updateFilters(result.filters);
        const found = await rahiService.discoverListings({
          userLocation: currentLocation,
          filters: {
            category: result.filters.category,
            query: result.filters.query ?? '',
            maxDistanceKm: result.filters.maxDistanceKm ?? 250,
            sortBy: result.filters.sortBy ?? 'distance',
            maxPriceMinor: result.filters.maxPriceMinor,
            verifiedOnly: result.filters.verifiedOnly ?? false,
            dietary: result.filters.dietary,
            rideOrigin: result.filters.rideOrigin,
            rideDestination: result.filters.rideDestination,
            rideDate: result.filters.rideDate,
            minSeats: result.filters.minSeats,
            stayArea: result.filters.stayArea,
          },
          userId: currentUser?.id,
        });
        setMatchedListings(found.slice(0, 4));
      }

      setStatus('responded');
      addHistoryItem({
        id: `vh-${Date.now()}`,
        query: clean,
        responseText: result.replyText,
        intentSummary: result.intent,
        routeTarget: result.targetRoute,
        createdAt: new Date().toISOString(),
      });

      if (accessibility.readAloudEnabled) {
        speakText(result.replyText, {
          lang: result.languageChange ?? accessibility.preferredVoiceLang,
          rate: accessibility.speechRate,
        });
      }
    } catch (err) {
      setStatus('error');
      setErrorReason(err instanceof Error ? err.message : 'Unable to process your request.');
    }
  };

  const startLiveAudioBars = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      if (typeof AudioContext !== 'undefined') {
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 32;
        source.connect(analyser);
        setHasLiveMicAudio(true);

        const renderFrame = () => {
          const buf = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteFrequencyData(buf);
          const next = Array.from({ length: BAR_COUNT }, (_, idx) => {
            const amp = buf[idx % buf.length] ?? 0;
            return Math.max(14, Math.min(54, Math.round((amp / 255) * 44) + 12));
          });
          setLiveWave(next);
          rafRef.current = requestAnimationFrame(renderFrame);
        };
        rafRef.current = requestAnimationFrame(renderFrame);
      }
    } catch {
      setHasLiveMicAudio(false);
    }
  };

  const handleStartListening = () => {
    setErrorReason(null);
    setTranscript('');
    if (!speechSupported) {
      setStatus('error');
      setErrorReason('Voice recognition is not supported in this browser. Type your question below.');
      return;
    }

    try {
      const w = window as unknown as {
        SpeechRecognition?: new () => SpeechRecInstance;
        webkitSpeechRecognition?: new () => SpeechRecInstance;
      };
      const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!RecognitionCtor) {
        setStatus('error');
        setErrorReason('Voice recognition is unavailable here. Type your question below.');
        return;
      }

      const rec = new RecognitionCtor();
      rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = true;
      recognitionRef.current = rec;
      setStatus('listening');
      void startLiveAudioBars();

      rec.onresult = (event) => {
        const lastIdx = event.results.length - 1;
        const entry = event.results[lastIdx];
        const spoken = entry?.[0]?.transcript ?? '';
        setTranscript(spoken);
        if (entry?.isFinal && spoken.trim()) {
          void executeIntent(spoken);
        }
      };

      rec.onerror = (event) => {
        stopListening();
        setStatus('error');
        setErrorReason(
          event.error === 'not-allowed'
            ? 'Microphone permission was denied. Allow mic access or type below.'
            : 'Could not catch speech clearly. Please try again or type below.',
        );
      };

      rec.onend = () => {
        stopAudioMonitor();
      };

      rec.start();
    } catch {
      stopListening();
      setStatus('error');
      setErrorReason('Could not start voice input. Please type your question below.');
    }
  };

  const handleResetToIdle = () => {
    stopListening();
    setStatus('idle');
    setErrorReason(null);
    setIntentResult(null);
    setMatchedListings([]);
    setReplyText('');
  };

  const handleToggleLanguage = () => {
    const next = language === 'en' ? 'hi' : 'en';
    setLanguage(next);
    addToast({
      title: next === 'hi' ? 'Voice language: हिन्दी' : 'Voice language: English',
      variant: 'default',
    });
  };

  return (
    <DialogPrimitive.Root open={isOpen} modal={!isFigmaExportActive()} onOpenChange={(open) => !open && closeAssistant()}>
      <DialogPrimitive.Portal container={portalContainer ?? undefined}>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[2px]" />

        <DialogPrimitive.Content
          onOpenAutoFocus={(e) => {
            if (isFigmaExportActive()) e.preventDefault();
          }}
          aria-label="Rahi Assistant"
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 mx-auto flex w-full max-w-lg flex-col overflow-hidden rounded-t-[24px] bg-white text-[#111827] shadow-[0_-12px_40px_rgba(15,23,42,0.18)] focus:outline-none',
            isPhoneFrame ? 'h-[92%] max-h-[92%]' : 'h-[90dvh] max-h-[90dvh]',
          )}
        >
          {/* Drag Handle + Header */}
          <div className="shrink-0 px-4 pt-2.5 pb-2">
            <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-[#D1D5DB]" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <DialogPrimitive.Title className="text-[22px] leading-[28px] font-semibold text-[#111827]">
                  Rahi Assistant
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="sr-only">
                  Ask in English or Hindi to find food, rides, stays, or open saved listings.
                </DialogPrimitive.Description>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleLanguage}
                  aria-label="Switch assistant language"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#F5F6F8] px-3 text-[14px] font-medium text-[#111827] hover:bg-[#E5E7EB] cursor-pointer"
                >
                  <Languages size={16} strokeWidth={1.75} className="text-[#1E3A8A]" />
                  <span>{language === 'hi' ? 'हिन्दी' : 'English'}</span>
                </button>

                <DialogPrimitive.Close asChild>
                  <button
                    type="button"
                    aria-label="Close Rahi Assistant"
                    className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-full text-[#475569] hover:bg-[#F5F6F8] hover:text-[#111827] cursor-pointer"
                  >
                    <X size={22} strokeWidth={1.75} />
                  </button>
                </DialogPrimitive.Close>
              </div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-5">
            {/* Hero Microphone Interaction Hub (Idle / Listening / Processing / Error) */}
            {status !== 'responded' && (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  backgroundImage: [
                    'radial-gradient(circle at 50% 34%, rgba(219, 234, 254, 0.72) 0%, transparent 62%)',
                    'radial-gradient(circle at 20% 20%, rgba(239, 246, 255, 0.85) 0%, transparent 55%)',
                    'radial-gradient(circle at 80% 70%, rgba(224, 231, 255, 0.6) 0%, transparent 60%)',
                  ].join(', '),
                }}
                className={cn(
                  'relative flex flex-col items-center justify-center rounded-[24px] px-4 py-8 text-center',
                  !reducedMotion && 'rahi-success-mesh',
                )}
              >
                <span className="mb-5 rounded-full bg-white/90 px-3 py-1 text-[14px] font-medium text-[#475569] shadow-[0_1px_4px_rgba(15,23,42,0.06)]">
                  Demo assistant
                </span>

                {/* Circular Royal Sapphire Action Orb + Concentric Halos */}
                <div className="relative flex items-center justify-center">
                  {status === 'listening' && !reducedMotion && (
                    <>
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: [1, 1.45], opacity: [0.35, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
                        className="absolute h-24 w-24 rounded-full bg-[#DBEAFE]"
                      />
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: [1, 1.28], opacity: [0.5, 0] }}
                        transition={{ duration: 1.5, delay: 0.45, repeat: Infinity, ease: 'easeOut' }}
                        className="absolute h-24 w-24 rounded-full bg-[#BFDBFE]"
                      />
                    </>
                  )}

                  {status === 'idle' && !reducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [1, 1.12, 1] }}
                      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute h-24 w-24 rounded-full bg-[#DBEAFE]/90"
                    />
                  )}

                  {status !== 'idle' && status !== 'listening' && (
                    <span
                      aria-hidden="true"
                      className="absolute h-24 w-24 rounded-full bg-[#DBEAFE]"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (status === 'listening') {
                        stopListening();
                        if (transcript.trim()) {
                          void executeIntent(transcript);
                        } else {
                          setStatus('idle');
                        }
                      } else {
                        handleStartListening();
                      }
                    }}
                    aria-label={status === 'listening' ? 'Stop listening' : 'Tap the mic to speak'}
                    className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-[#1E3A8A] text-white shadow-[0_12px_28px_rgba(30, 58, 138,0.3)] transition-transform active:scale-95 hover:bg-[#1E40AF] cursor-pointer"
                  >
                    {status === 'listening' ? (
                      <AudioLines size={30} strokeWidth={2} />
                    ) : status === 'processing' ? (
                      <Sparkles size={28} strokeWidth={1.85} />
                    ) : (
                      <Mic size={30} strokeWidth={1.85} />
                    )}
                  </button>
                </div>

                {/* State Waveform Bars (matches reference state diagram) */}
                <div className="mt-6 flex h-12 items-center justify-center gap-1.5" aria-hidden="true">
                  {status === 'listening' ? (
                    liveWave.map((heightPx, idx) => (
                      <span
                        key={idx}
                        style={{ height: `${hasLiveMicAudio ? heightPx : 18}px` }}
                        className="w-1.5 rounded-full bg-[#1E3A8A] transition-[height] duration-75"
                      />
                    ))
                  ) : status === 'processing' ? (
                    PROCESSING_BARS.map((heightPx, idx) => (
                      <motion.span
                        key={idx}
                        animate={
                          reducedMotion
                            ? undefined
                            : { height: [`${heightPx}px`, `${Math.max(10, heightPx - 10)}px`, `${heightPx}px`] }
                        }
                        transition={{
                          duration: 0.9,
                          delay: idx * 0.12,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        style={{ height: `${heightPx}px` }}
                        className="w-1.5 rounded-full bg-[#1E3A8A]"
                      />
                    ))
                  ) : (
                    IDLE_BARS.map((sizePx, idx) => (
                      <span
                        key={idx}
                        style={{ height: `${sizePx}px` }}
                        className="w-1.5 rounded-full bg-[#1E3A8A]/85"
                      />
                    ))
                  )}
                </div>

                {/* Primary State Messaging */}
                {status === 'idle' && (
                  <div className="mt-4 space-y-1">
                    <h2 className="text-[22px] leading-[28px] font-bold text-[#111827]">
                      How can I help you?
                    </h2>
                    <p className="text-[14px] text-[#475569]">Tap the mic to speak</p>
                  </div>
                )}

                {status === 'listening' && (
                  <div className="mt-4 space-y-3">
                    <p className="text-[17px] font-semibold text-[#1E3A8A]">Listening...</p>
                    {transcript && (
                      <p className="mx-auto max-w-xs text-[15px] font-medium text-[#111827]">
                        “{transcript}”
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        stopListening();
                        if (transcript.trim()) void executeIntent(transcript);
                        else setStatus('idle');
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold text-[#DC2626] shadow-xs hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Square size={14} fill="currentColor" />
                      Stop
                    </button>
                  </div>
                )}

                {status === 'processing' && (
                  <div className="mt-4 space-y-1">
                    <p className="text-[17px] font-semibold text-[#111827]">One moment...</p>
                    {lastQuery && (
                      <p className="text-[14px] text-[#475569]">“{lastQuery}”</p>
                    )}
                  </div>
                )}

                {status === 'error' && (
                  <div role="alert" className="mt-4 space-y-3 max-w-xs">
                    <div className="flex items-start justify-center gap-2 text-[#B91C1C]">
                      <AlertCircle size={18} className="mt-0.5 shrink-0" />
                      <p className="text-[14px] leading-[20px] font-medium">
                        {errorReason || 'Could not understand speech. Try again or type below.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartListening}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#1E3A8A] px-5 text-[14px] font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
                    >
                      <RotateCcw size={16} />
                      Try Again
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Suggested Action Tiles (2-Column Uniform Grid) */}
            {status === 'idle' && (
              <section aria-label="Suggested commands" className="space-y-3">
                <p className="text-[14px] font-medium text-[#475569]">Try asking</p>
                <div className="grid grid-cols-2 gap-3">
                  {SUGGESTED_TILES.map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => {
                          setTranscript(tile.query);
                          void executeIntent(tile.query);
                        }}
                        className="flex items-center gap-3 rounded-[16px] bg-[#F5F6F8] p-3.5 text-left transition-colors hover:bg-[#EEF2FF] cursor-pointer min-h-[56px]"
                      >
                        <Icon size={22} strokeWidth={1.75} className="shrink-0 text-[#1E3A8A]" />
                        <span className="text-[14px] leading-[19px] font-medium text-[#111827]">
                          {tile.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Assistant Response & Dynamic Service Listing Cards */}
            {status === 'responded' && (
              <div className="space-y-4">
                {/* Compact Query & Response Header */}
                <div className="rounded-[16px] bg-[#F5F6F8] p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[14px] font-medium text-[#475569]">“{lastQuery}”</p>
                    <button
                      type="button"
                      onClick={handleResetToIdle}
                      className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                    >
                      <Mic size={14} />
                      Ask again
                    </button>
                  </div>
                  <p className="text-[15px] leading-[22px] font-medium text-[#111827]">
                    {replyText}
                  </p>
                </div>

                {/* Action Confirmation (Language switch / Route shortcut) */}
                {(intentResult?.languageChange || intentResult?.targetRoute) && (
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (intentResult.languageChange) {
                          setLanguage(intentResult.languageChange);
                        }
                        if (intentResult.targetRoute) {
                          navigate(intentResult.targetRoute);
                          closeAssistant();
                        }
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#1E3A8A] px-4 text-[14px] font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
                    >
                      <span>{matchedListings.length > 0 ? 'View All' : 'Open Now'}</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                )}

                {/* Reused Food / Travel / Stay Listing Cards */}
                {(intentResult?.filters || intentResult?.intent === 'open_saved') &&
                  (matchedListings.length === 0 ? (
                    <div className="rounded-[16px] bg-[#F5F6F8] p-6 text-center space-y-2">
                      <p className="text-[15px] font-semibold text-[#111827]">
                        No matching listings found nearby
                      </p>
                      <p className="text-[14px] text-[#475569]">
                        Try widening your price or distance filter, or browse all services.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {matchedListings.map((item) => (
                        <div
                          key={item.listing.id}
                          role="presentation"
                          onClick={() => closeAssistant()}
                        >
                          <ListingCard
                            item={item}
                            layout="sideImage"
                            isSaved={savedListingIds.includes(item.listing.id)}
                            onToggleSave={(id) => toggleSavedListing(id)}
                          />
                        </div>
                      ))}
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Persistent Modern Bottom Text Composer (min 52px) */}
          <div
            className={cn(
              'shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3',
              !isPhoneFrame && 'safe-bottom',
            )}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void executeIntent(transcript);
              }}
              className="flex min-h-[52px] items-center gap-2 rounded-[16px] border border-[#D1D5DB] bg-white pl-4 pr-1.5 focus-within:border-[#1E3A8A]"
            >
              <input
                type="text"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Type your question..."
                aria-label="Type your question"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-[#111827] placeholder:text-[#475569] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!transcript.trim() || status === 'processing'}
                aria-label="Send question"
                className={cn(
                  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] transition-colors cursor-pointer',
                  transcript.trim() && status !== 'processing'
                    ? 'bg-[#1E3A8A] text-white hover:bg-[#1E40AF]'
                    : 'bg-[#F5F6F8] text-[#9CA3AF] cursor-not-allowed',
                )}
              >
                <ArrowUp size={20} strokeWidth={2} />
              </button>
            </form>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
