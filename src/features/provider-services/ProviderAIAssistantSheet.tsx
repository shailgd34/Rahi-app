import { useEffect, useMemo, useRef, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Languages,
  Mic,
  MicOff,
  MoreVertical,
  RotateCcw,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import type { ServiceCategory, SupportedLanguage } from '@/types/domain';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { Button } from '@/components/ui/Button';
import { AuroraOrbIcon } from './FloatingAIButton';
import { cn } from '@/utils/cn';

export interface AIDraftPatch {
  category?: ServiceCategory;
  title?: string;
  description?: string;
  priceRupees?: string;
  quantity?: string; // food servings or ride seats
  mealType?: 'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'tiffin';
  isVeg?: boolean;
  locationArea?: string;
  originArea?: string;
  destinationArea?: string;
  vehicleType?: 'auto' | 'car' | 'taxi' | 'two_wheeler';
  propertyType?: 'private_room' | 'shared_room' | 'pg' | '1bhk' | '2bhk' | 'studio';
  billingPeriod?: 'month' | 'night';
  missingFields: string[];
}

export interface ProviderAIExportState {
  lang?: SupportedLanguage;
  listening?: boolean;
  sensitiveAlert?: boolean;
  draft?: Partial<AIDraftPatch>;
  lastHeard?: string | null;
  menuOpen?: boolean;
  voiceError?: string | null;
}

interface ProviderAIAssistantSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoryHint?: ServiceCategory;
  onApplyDraft: (patch: AIDraftPatch) => void;
  exportInitialState?: ProviderAIExportState;
}

const SENSITIVE_PATTERN = /\b\d{12}\b|\botp\b|aadhaar\s*\d{4}/i;

function detectCategoryFromText(text: string): ServiceCategory | undefined {
  const lower = text.toLowerCase();
  if (
    /poha|jalebi|thali|dosa|samosa|roti|dal|rice|chawal|paratha|tiffin|khana|meal|lunch|dinner|breakfast|bhature|chole|पोहा|थाली|खाना|समोसा/.test(
      lower,
    )
  ) {
    return 'food';
  }
  if (
    /ride|taxi|auto|car|swift|dzire|city|indore\s*(to|se)|bhopal|dewas|ujjain|seat|सवारी|ऑटो|टैक्सी|कार/.test(
      lower,
    )
  ) {
    return 'ride';
  }
  if (
    /room|flat|1bhk|2bhk|pg|hostel|stay|house|rent|kiraya|कमरा|फ्लैट|किराया/.test(lower)
  ) {
    return 'stay';
  }
  return undefined;
}

function suggestShortTitle(raw: string, cat: ServiceCategory): string {
  const cleaned = raw
    .replace(/\b(rs|rupees|rupaye|₹|per plate|plate|seat|month|kiraya|bechna|hai|chahiye|hum|ham)\b/gi, ' ')
    .replace(/\d+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return cat === 'food' ? 'Home Meal' : cat === 'ride' ? 'Shared Ride' : 'Single Room';
  }
  const words = cleaned.split(' ').slice(0, 4);
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function suggestSimpleDescription(patch: AIDraftPatch, lang: SupportedLanguage): string {
  if (patch.category === 'food') {
    const item = patch.title || 'Home meal';
    if (lang === 'hi') {
      return `${item} — साफ घर की रसोई से ताज़ा तैयार।`;
    }
    return `Freshly prepared ${item.toLowerCase()} ready for local pickup.`;
  }
  if (patch.category === 'ride') {
    const from = patch.originArea || 'Indore';
    const to = patch.destinationArea || 'Bhopal';
    return lang === 'hi'
      ? `${from} से ${to} के लिए साझा यात्रा। समय पर प्रस्थान।`
      : `Shared ride from ${from} to ${to}. On-time departure.`;
  }
  const prop = patch.title || 'Clean Room';
  return lang === 'hi'
    ? `${prop} — शांत और सुरक्षित इलाके में उपलब्ध।`
    : `${prop} available in a quiet, well-connected neighbourhood.`;
}

function parseFirstNumber(text: string): string | undefined {
  const match = text.match(/(\d+(?:\.\d+)?)/);
  return match ? String(Math.round(Number(match[1]))) : undefined;
}

function detectLocationArea(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (lower.includes('vijay nagar') || lower.includes('विजय नगर')) return 'Vijay Nagar';
  if (lower.includes('palasia') || lower.includes('पलासिया')) return 'New Palasia';
  if (lower.includes('bhawarkua') || lower.includes('भंवरकुआ')) return 'Bhawarkua';
  if (lower.includes('rajwada') || lower.includes('राजवाड़ा')) return 'Rajwada';
  if (lower.includes('bhopal') || lower.includes('भोपाल')) return 'Bhopal';
  return undefined;
}

export function ProviderAIAssistantSheet({
  open,
  onOpenChange,
  categoryHint,
  onApplyDraft,
  exportInitialState,
}: ProviderAIAssistantSheetProps) {
  const globalLang = usePreferencesStore((s) => s.language);
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const { portalContainer } = useMobileFrame();

  const [assistantLang, setAssistantLang] = useState<SupportedLanguage>(
    exportInitialState?.lang ?? globalLang ?? 'hi',
  );
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | undefined>(
    exportInitialState?.draft?.category ?? categoryHint,
  );
  const [draft, setDraft] = useState<AIDraftPatch>(() => ({
    category: categoryHint,
    missingFields: [],
    ...exportInitialState?.draft,
  }));
  const [lastHeard, setLastHeard] = useState<string | null>(
    exportInitialState?.lastHeard ?? null,
  );
  const [sensitiveAlert, setSensitiveAlert] = useState(
    Boolean(exportInitialState?.sensitiveAlert),
  );
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(Boolean(exportInitialState?.listening));
  const [voiceError, setVoiceError] = useState<string | null>(
    exportInitialState?.voiceError ?? null,
  );
  const [menuOpen, setMenuOpen] = useState(Boolean(exportInitialState?.menuOpen));
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [viewportMaxH, setViewportMaxH] = useState<number | null>(null);

  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const buildNextPrompt = (nextDraft: AIDraftPatch, lang: SupportedLanguage): string => {
    const cat = nextDraft.category;
    if (!cat) {
      return lang === 'hi'
        ? 'Namaste! Aap kya service dena chahte hain — Khana, Ride ya Stay?'
        : 'Namaste! What service would you like to add — Food, Ride, or Stay?';
    }

    if (cat === 'food') {
      if (!nextDraft.title) {
        return lang === 'hi'
          ? 'Aap kya bechna chahte hain?'
          : 'What food are you selling?';
      }
      if (!nextDraft.priceRupees) {
        return lang === 'hi'
          ? 'Ek plate ki keemat kitni hai?'
          : 'What is the price per plate?';
      }
      if (!nextDraft.quantity) {
        return lang === 'hi'
          ? 'Kitni plate available hain?'
          : 'How many plates are available?';
      }
      return lang === 'hi'
        ? 'Sab details taiyar hain! Form mein review karein.'
        : 'All essential details are ready to review in your form.';
    }

    if (cat === 'ride') {
      if (!nextDraft.originArea || !nextDraft.destinationArea) {
        return lang === 'hi'
          ? 'Ride kahan se kahan tak hai?'
          : 'Where is this ride going from and to?';
      }
      if (!nextDraft.priceRupees) {
        return lang === 'hi'
          ? 'Ek seat ka kiraya kitna hai?'
          : 'What is the price per seat?';
      }
      if (!nextDraft.quantity) {
        return lang === 'hi'
          ? 'Kitni seats khali hain?'
          : 'How many seats are available?';
      }
      return lang === 'hi'
        ? 'Ride details taiyar hain! Form mein review karein.'
        : 'Ride details are ready to review in your form.';
    }

    // Stay
    if (!nextDraft.title) {
      return lang === 'hi'
        ? 'Aap kaunsa room ya flat kiraye par dena chahte hain?'
        : 'What room or property are you listing?';
    }
    if (!nextDraft.priceRupees) {
      return lang === 'hi'
        ? 'Mahine ya din ka kiraya kitna hai?'
        : 'What is the monthly or daily rent?';
    }
    return lang === 'hi'
      ? 'Stay details taiyar hain! Form mein review karein.'
      : 'Stay details are ready to review in your form.';
  };

  // Reset cleanly when opened fresh for a category
  useEffect(() => {
    if (!open) {
      setMenuOpen(false);
      return;
    }
    const initial: AIDraftPatch = {
      category: categoryHint,
      missingFields: [],
    };
    setSelectedCategory(categoryHint);
    setDraft(initial);
    setLastHeard(null);
    setSensitiveAlert(false);
    setVoiceError(null);
    setInputText('');
    setMenuOpen(false);
  }, [open, categoryHint]);

  // Adjust sheet height & bottom spacing cleanly when mobile keyboard opens
  useEffect(() => {
    if (!open) return;
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;

    const updateViewport = () => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardInset(inset > 80 ? Math.round(inset) : 0);
      setViewportMaxH(Math.round(vv.height * 0.92));
    };

    updateViewport();
    vv.addEventListener('resize', updateViewport);
    vv.addEventListener('scroll', updateViewport);
    return () => {
      vv.removeEventListener('resize', updateViewport);
      vv.removeEventListener('scroll', updateViewport);
    };
  }, [open]);

  const currentPrompt = useMemo(() => {
    if (sensitiveAlert) {
      return assistantLang === 'hi'
        ? 'Kripya Aadhaar ya OTP yahan na batayein. Sirf service ki jaankari dein.'
        : 'Please do not share Aadhaar numbers or OTPs here. Tell me about your service instead.';
    }
    return buildNextPrompt(draft, assistantLang);
  }, [draft, assistantLang, sensitiveAlert]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = assistantLang === 'hi' ? 'hi-IN' : 'en-IN';
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
  };

  const toggleVoiceMic = () => {
    setVoiceError(null);
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      setVoiceError(
        assistantLang === 'hi'
          ? 'Is browser mein mic voice typing uplabdh nahi hai — aap suggestion ya niche type karke jawab de sakte hain.'
          : 'Live mic recognition is unavailable in this browser. Tap a suggestion or type below.',
      );
      return;
    }

    const recognition = new Rec();
    recognition.lang = assistantLang === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript;
      if (spoken) {
        handleUserReply(spoken);
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      setVoiceError(
        assistantLang === 'hi'
          ? 'Awaz saaf nahi sunayi di — dobara bolein ya niche type karein.'
          : 'Could not hear clearly. Please try again or type your reply.',
      );
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleUserReply = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    if (SENSITIVE_PATTERN.test(trimmed)) {
      setSensitiveAlert(true);
      setLastHeard('•••• (protected)');
      setInputText('');
      return;
    }

    setSensitiveAlert(false);
    const detectedCat = selectedCategory || detectCategoryFromText(trimmed) || draft.category;
    const nextDraft: AIDraftPatch = { ...draft, category: detectedCat };
    const lower = trimmed.toLowerCase();

    if (detectedCat === 'food') {
      if (!nextDraft.title) {
        nextDraft.title = suggestShortTitle(trimmed, 'food');
        if (lower.includes('poha') || lower.includes('idli') || lower.includes('dosa')) {
          nextDraft.mealType = 'breakfast';
        } else if (lower.includes('samosa') || lower.includes('chai')) {
          nextDraft.mealType = 'snacks';
        } else if (lower.includes('thali') || lower.includes('tiffin')) {
          nextDraft.mealType = 'lunch';
        }
        if (lower.includes('chicken') || lower.includes('egg') || lower.includes('non-veg')) {
          nextDraft.isVeg = false;
        }
      } else if (!nextDraft.priceRupees) {
        const num = parseFirstNumber(trimmed);
        if (num) nextDraft.priceRupees = num;
      } else if (!nextDraft.quantity) {
        const num = parseFirstNumber(trimmed);
        if (num) nextDraft.quantity = num;
      }
      const area = detectLocationArea(trimmed);
      if (area) nextDraft.locationArea = area;
      if (nextDraft.title && !nextDraft.priceRupees && /\d/.test(trimmed)) {
        const num = parseFirstNumber(trimmed);
        if (num) nextDraft.priceRupees = num;
      }
    } else if (detectedCat === 'ride') {
      const fromToMatch = trimmed.match(/(.+?)\s+(?:to|se)\s+(.+)/i);
      if (fromToMatch) {
        nextDraft.originArea = fromToMatch[1]!.trim();
        nextDraft.destinationArea = fromToMatch[2]!.trim();
        nextDraft.title = `${nextDraft.originArea} to ${nextDraft.destinationArea}`;
      } else if (!nextDraft.originArea) {
        nextDraft.originArea = trimmed;
      } else if (!nextDraft.destinationArea) {
        nextDraft.destinationArea = trimmed;
        nextDraft.title = `${nextDraft.originArea} to ${nextDraft.destinationArea}`;
      } else if (!nextDraft.priceRupees) {
        const num = parseFirstNumber(trimmed);
        if (num) nextDraft.priceRupees = num;
      } else if (!nextDraft.quantity) {
        const num = parseFirstNumber(trimmed);
        if (num) nextDraft.quantity = num;
      }
      if (lower.includes('auto')) nextDraft.vehicleType = 'auto';
      else if (lower.includes('taxi') || lower.includes('cab')) nextDraft.vehicleType = 'taxi';
      else if (lower.includes('bike')) nextDraft.vehicleType = 'two_wheeler';
    } else if (detectedCat === 'stay') {
      if (!nextDraft.title) {
        nextDraft.title = suggestShortTitle(trimmed, 'stay');
        if (lower.includes('1bhk')) nextDraft.propertyType = '1bhk';
        else if (lower.includes('2bhk')) nextDraft.propertyType = '2bhk';
        else if (lower.includes('pg')) nextDraft.propertyType = 'pg';
        else if (lower.includes('shared')) nextDraft.propertyType = 'shared_room';
        else nextDraft.propertyType = 'private_room';
      } else if (!nextDraft.priceRupees) {
        const num = parseFirstNumber(trimmed);
        if (num) nextDraft.priceRupees = num;
        nextDraft.billingPeriod = lower.includes('day') || lower.includes('night') ? 'night' : 'month';
      }
      const area = detectLocationArea(trimmed);
      if (area) nextDraft.locationArea = area;
    }

    if (nextDraft.category && nextDraft.title) {
      nextDraft.description = suggestSimpleDescription(nextDraft, assistantLang);
    }

    const missing: string[] = [];
    if (nextDraft.category === 'food') {
      if (!nextDraft.title) missing.push('Dish name');
      if (!nextDraft.priceRupees) missing.push('Price per plate');
      if (!nextDraft.quantity) missing.push('Available quantity');
    } else if (nextDraft.category === 'ride') {
      if (!nextDraft.destinationArea) missing.push('Destination');
      if (!nextDraft.priceRupees) missing.push('Price per seat');
      if (!nextDraft.quantity) missing.push('Seats left');
    } else if (nextDraft.category === 'stay') {
      if (!nextDraft.title) missing.push('Property name');
      if (!nextDraft.priceRupees) missing.push('Rent amount');
    }
    nextDraft.missingFields = missing;

    if (detectedCat) setSelectedCategory(detectedCat);
    setDraft(nextDraft);
    setLastHeard(trimmed);
    setInputText('');
  };

  const handleRestart = () => {
    const fresh: AIDraftPatch = { category: categoryHint, missingFields: [] };
    setSelectedCategory(categoryHint);
    setDraft(fresh);
    setLastHeard(null);
    setSensitiveAlert(false);
    setVoiceError(null);
    setInputText('');
    setMenuOpen(false);
  };

  const quickChips = useMemo(() => {
    const cat = selectedCategory || draft.category;
    if (!cat) {
      return assistantLang === 'hi'
        ? ['Poha bechna hai', 'Indore se Bhopal ride', '1BHK flat kiraye par']
        : ['Selling Poha', 'Ride Indore to Bhopal', 'Single Room for rent'];
    }
    if (cat === 'food') {
      if (!draft.title) return ['Poha', 'Veg Thali', 'Samosa'];
      if (!draft.priceRupees) return ['30 rupaye', '80 rupaye', '110 rupaye'];
      if (!draft.quantity) return ['20 plate', '10 plate', '15 plate'];
      return ['Vijay Nagar'];
    }
    if (cat === 'ride') {
      if (!draft.destinationArea) return ['Indore to Bhopal', 'Indore to Ujjain'];
      if (!draft.priceRupees) return ['320 rupaye', '150 rupaye'];
      if (!draft.quantity) return ['3 seats', '2 seats'];
      return ['Auto'];
    }
    if (!draft.title) return ['Single Room', '1BHK Flat', 'PG Room'];
    if (!draft.priceRupees) return ['5000 rupaye', '8500 rupaye'];
    return ['Vijay Nagar'];
  }, [selectedCategory, draft, assistantLang]);

  const capturedSummaryItems = useMemo(() => {
    const items: string[] = [];
    if (draft.title) items.push(draft.title);
    if (draft.priceRupees) items.push(`₹${draft.priceRupees}`);
    if (draft.quantity) {
      items.push(`${draft.quantity} ${draft.category === 'ride' ? 'seats' : 'plates'}`);
    }
    if (draft.locationArea) items.push(draft.locationArea);
    return items;
  }, [draft]);

  const readyToApply = Boolean(draft.category && draft.title && draft.missingFields.length === 0);
  const canApplyEarly = Boolean(draft.category && draft.title && !readyToApply);
  const keyboardOpen = keyboardInset > 0;

  return (
    <DialogPrimitive.Root open={open} modal={!isFigmaExportActive()} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal container={portalContainer ?? undefined}>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          onOpenAutoFocus={(e) => {
            if (isFigmaExportActive()) e.preventDefault();
          }}
          aria-describedby={undefined}
          style={{
            bottom: keyboardInset ? `${keyboardInset}px` : undefined,
            maxHeight: viewportMaxH ? `${viewportMaxH}px` : '88dvh',
          }}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-xl flex-col rounded-t-[28px] bg-white px-5 pb-5 pt-3 shadow-[0_-10px_36px_rgba(15,23,42,0.14)] focus:outline-none safe-bottom"
        >
          {/* Minimal Drag Handle */}
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D1D5DB]" aria-hidden="true" />

          {/* Clean Minimal Header */}
          <div className="relative flex items-center justify-between gap-2 pb-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)]">
                <AuroraOrbIcon
                  disableMotion={Boolean(reducedMotion || isFigmaExportActive())}
                  listening={isListening}
                  sizeClassName="h-[26px] w-[26px]"
                  gradientId="rahi-provider-header-orb"
                />
              </span>
              <DialogPrimitive.Title className="truncate whitespace-nowrap text-[18px] leading-[24px] font-bold text-[#111827]">
                Rahi Assistant
              </DialogPrimitive.Title>
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => setAssistantLang((l) => (l === 'hi' ? 'en' : 'hi'))}
                aria-label="Switch assistant language"
                className="inline-flex h-9 items-center gap-1 rounded-full bg-[#F5F6F8] px-2.5 text-[13.5px] font-semibold text-[#111827] hover:bg-[#EBEEF3] cursor-pointer"
              >
                <Languages size={14} className="text-[#1E3A8A]" />
                <span>{assistantLang === 'hi' ? 'हिन्दी' : 'EN'}</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-label="Assistant options"
                  aria-expanded={menuOpen}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#374151] hover:bg-[#F5F6F8] cursor-pointer"
                >
                  <MoreVertical size={18} />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-10 z-20 min-w-[180px] rounded-[14px] bg-white p-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.14)] ring-1 ring-black/5">
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left text-[14px] font-medium text-[#111827] hover:bg-[#F5F6F8] cursor-pointer"
                    >
                      <RotateCcw size={16} className="text-[#374151]" />
                      <span>Start over</span>
                    </button>
                  </div>
                )}
              </div>

              <DialogPrimitive.Close
                aria-label="Close AI assistant"
                className="inline-flex h-9 w-9 -mr-1 items-center justify-center rounded-full text-[#374151] hover:bg-[#F5F6F8] cursor-pointer"
              >
                <X size={20} />
              </DialogPrimitive.Close>
            </div>
          </div>

          {/* Open Voice-First Canvas (Zero Chat Bubbles) */}
          <div className="flex-1 overflow-y-auto pt-4 pb-2 space-y-5">
            {/* Subtle Captured Answer Summary Pills */}
            {capturedSummaryItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {capturedSummaryItems.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-3 py-1 text-[13.5px] font-medium text-[#1E3A8A]"
                  >
                    <Check size={13} strokeWidth={2.5} />
                    {item}
                  </span>
                ))}
              </div>
            )}

            {/* Prominent Question Typography (24–26px, zero bubble) */}
            <div className="space-y-3">
              {lastHeard && (
                <p className="text-[14px] font-medium text-[#475569]">
                  {assistantLang === 'hi' ? `Aapne kaha: “${lastHeard}”` : `You said: “${lastHeard}”`}
                </p>
              )}

              <AnimatePresence mode="wait">
                <motion.h3
                  key={currentPrompt}
                  initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: reducedMotion ? 0 : 0.18 }}
                  className="text-[25px] leading-[33px] font-bold tracking-[-0.02em] text-[#111827]"
                >
                  {currentPrompt}
                </motion.h3>
              </AnimatePresence>

              {/* Simple Audio Playback Action */}
              <div>
                <button
                  type="button"
                  onClick={() => speakText(currentPrompt)}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-[#EFF6FF] px-3.5 py-1.5 text-[14px] font-semibold text-[#1E3A8A] hover:bg-[#DBEAFE] cursor-pointer"
                >
                  <Volume2 size={17} strokeWidth={2} />
                  <span>{assistantLang === 'hi' ? 'Sunein' : 'Listen'}</span>
                </button>
              </div>
            </div>

            {/* Suggested Answers as Simple Selectable Chips */}
            {!readyToApply && quickChips.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {quickChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleUserReply(chip)}
                    className="inline-flex min-h-[42px] items-center rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-[15px] font-medium text-[#111827] transition-colors hover:border-[#1E3A8A] hover:bg-[#EFF6FF] hover:text-[#1E3A8A] active:scale-[0.97] cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {/* Primary Apply Action Once Details Ready (or Partial) */}
            {(readyToApply || canApplyEarly) && (
              <div className="pt-1 space-y-2">
                {readyToApply ? (
                  <Button
                    fullWidth
                    size="lg"
                    onClick={() => {
                      onApplyDraft(draft);
                      onOpenChange(false);
                    }}
                  >
                    <Check size={18} className="mr-1.5" />
                    Apply to Form
                  </Button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyDraft(draft);
                      onOpenChange(false);
                    }}
                    className="inline-flex min-h-[42px] items-center gap-1.5 text-[14.5px] font-semibold text-[#1E3A8A] hover:underline underline-offset-4 cursor-pointer"
                  >
                    <Check size={16} />
                    Apply to Form ({draft.title})
                  </button>
                )}
              </div>
            )}

            {voiceError && (
              <p className="text-[14px] leading-[20px] text-[#B45309]">{voiceError}</p>
            )}
          </div>

          {/* Voice-First Microphone Stage + Compact Typing Input */}
          <div className="pt-3 space-y-3.5">
            {!keyboardOpen && (
              <div className="flex flex-col items-center gap-2 py-1">
                <div className="relative flex items-center justify-center">
                  {isListening && !reducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ scale: 1, opacity: 0.45 }}
                      animate={{ scale: 1.38, opacity: 0 }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute h-[72px] w-[72px] rounded-full bg-[#1E3A8A]/25"
                    />
                  )}
                  <motion.button
                    type="button"
                    onClick={toggleVoiceMic}
                    aria-label={isListening ? 'Stop speaking' : 'Speak with microphone'}
                    whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                    className={cn(
                      'relative z-10 flex h-[72px] w-[72px] items-center justify-center rounded-full shadow-[0_10px_26px_rgba(30, 58, 138,0.28)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A8A]',
                      isListening
                        ? '[background-image:var(--raahi-primary-gradient)] bg-[#1E40AF] text-white'
                        : '[background-image:var(--raahi-primary-gradient)] bg-[#1E3A8A] text-white hover:opacity-95',
                    )}
                  >
                    {isListening ? (
                      <div className="flex items-center gap-1" aria-hidden="true">
                        {[0, 1, 2, 3].map((bar) => (
                          <motion.span
                            key={bar}
                            animate={reducedMotion ? undefined : { height: ['10px', '26px', '10px'] }}
                            transition={{
                              duration: 0.7,
                              delay: bar * 0.12,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                            className="w-[3.5px] rounded-full bg-white"
                          />
                        ))}
                        <MicOff className="sr-only" />
                      </div>
                    ) : (
                      <Mic size={28} strokeWidth={2} />
                    )}
                  </motion.button>
                </div>

                <span className="text-[14px] font-medium text-[#374151]">
                  {isListening
                    ? assistantLang === 'hi'
                      ? 'Sun raha hoon… bolte rahein'
                      : 'Listening… tap to stop'
                    : assistantLang === 'hi'
                      ? 'Bolne ke liye mic dabayein'
                      : 'Tap mic to speak'}
                </span>
              </div>
            )}

            {/* Compact Text Input for Typing */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUserReply(inputText);
              }}
              className="flex items-center gap-2"
            >
              {keyboardOpen && (
                <button
                  type="button"
                  onClick={toggleVoiceMic}
                  aria-label={isListening ? 'Stop speaking' : 'Speak with microphone'}
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer',
                    isListening
                      ? 'bg-[#1E40AF] text-white'
                      : 'bg-[#EFF6FF] text-[#1E3A8A] hover:bg-[#DBEAFE]',
                  )}
                >
                  {isListening ? <MicOff size={19} /> : <Mic size={19} />}
                </button>
              )}
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  assistantLang === 'hi'
                    ? 'Ya yahan likhein...'
                    : 'Or type your reply...'
                }
                className="h-11 flex-1 rounded-full bg-[#F5F6F8] px-4 text-[15px] text-[#111827] placeholder:text-[#475569] focus:bg-[#EFF6FF]/60 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
              />
              <button
                type="submit"
                aria-label="Send reply"
                disabled={!inputText.trim()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1E3A8A] [background-image:var(--raahi-primary-gradient)] text-white disabled:[background-image:none] disabled:opacity-40 cursor-pointer"
              >
                <Send size={17} />
              </button>
            </form>

            {/* Concise Disclaimer */}
            <p className="text-center text-[13px] leading-[18px] text-[#475569]">
              {assistantLang === 'hi'
                ? 'Publish se pehle listing check karein aur kisi bhi shulk ki pushti alag se karein.'
                : 'You will review your listing before publishing and confirm any charges separately.'}
            </p>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
