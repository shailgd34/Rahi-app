import { useEffect, useRef, useState } from 'react';
import {
  Microphone,
  PaperPlaneRight,
  Pause,
  Play,
  Record,
  Trash,
} from '@phosphor-icons/react';
import { formatDurationSeconds } from './chatUtils';
import { cn } from '@/utils/cn';

interface VoiceRecorderSheetProps {
  accentColor: string;
  onCancel: () => void;
  onSend: (payload: { durationSec: number; waveform: number[]; voiceUrl?: string }) => void;
}

const BAR_COUNT = 28;
const INITIAL_BARS = Array.from({ length: BAR_COUNT }, () => 18);

export function VoiceRecorderSheet({ accentColor, onCancel, onSend }: VoiceRecorderSheetProps) {
  const [status, setStatus] = useState<'recording' | 'paused' | 'preview'>('recording');
  const [durationSec, setDurationSec] = useState(0);
  const [bars, setBars] = useState<number[]>(INITIAL_BARS);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | undefined>(undefined);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewProgress, setPreviewProgress] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const recordedWaveformRef = useRef<number[]>(INITIAL_BARS);

  const stopTracks = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close().catch(() => undefined);
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
  };

  useEffect(() => {
    let active = true;

    const startMic = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setMicNote('Live microphone unavailable — prototype demo recorder active.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        if (typeof AudioContext !== 'undefined') {
          const ctx = new AudioContext();
          audioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          analyserRef.current = analyser;
        }

        if (typeof MediaRecorder !== 'undefined') {
          const mr = new MediaRecorder(stream);
          recorderRef.current = mr;
          chunksRef.current = [];
          mr.ondataavailable = (evt) => {
            if (evt.data.size > 0) chunksRef.current.push(evt.data);
          };
          mr.onstop = () => {
            if (chunksRef.current.length > 0) {
              const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
              const url = URL.createObjectURL(blob);
              setRecordedUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return url;
              });
            }
          };
          mr.start(250);
        }
      } catch {
        if (active) {
          setMicNote('Microphone access declined — prototype demo waveform active.');
        }
      }
    };

    void startMic();

    return () => {
      active = false;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore recorder cleanup errors
        }
      }
      stopTracks();
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    if (status !== 'recording') return;
    const timer = window.setInterval(() => {
      setDurationSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (status !== 'recording') return;
    let frame = 0;

    const tick = () => {
      frame += 1;
      if (analyserRef.current) {
        const data = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(data);
        const nextBars = Array.from({ length: BAR_COUNT }, (_, idx) => {
          const val = data[idx % data.length] ?? 0;
          return Math.max(16, Math.min(96, Math.round((val / 255) * 84) + 16));
        });
        recordedWaveformRef.current = nextBars;
        setBars(nextBars);
      } else if (frame % 4 === 0) {
        // Gentle deterministic demo meter when browser has no mic hardware
        const nextBars = Array.from({ length: BAR_COUNT }, (_, idx) => {
          const wave = Math.abs(Math.sin(frame * 0.12 + idx * 0.48));
          return Math.round(22 + wave * 68);
        });
        recordedWaveformRef.current = nextBars;
        setBars(nextBars);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [status]);

  useEffect(() => {
    if (!isPreviewPlaying || status !== 'preview') return;
    const total = Math.max(1, durationSec);
    const interval = window.setInterval(() => {
      setPreviewProgress((prev) => {
        if (prev + 0.1 >= total) {
          setIsPreviewPlaying(false);
          return 0;
        }
        return prev + 0.1;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [isPreviewPlaying, status, durationSec]);

  const handlePauseOrStop = () => {
    if (status === 'recording') {
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      stopTracks();
      setStatus('preview');
    } else {
      setIsPreviewPlaying(false);
      setPreviewProgress(0);
      setStatus('recording');
    }
  };

  const togglePreviewPlay = () => {
    if (recordedUrl) {
      if (!previewAudioRef.current) {
        previewAudioRef.current = new Audio(recordedUrl);
        previewAudioRef.current.onended = () => {
          setIsPreviewPlaying(false);
          setPreviewProgress(0);
        };
      }
      if (isPreviewPlaying) {
        previewAudioRef.current.pause();
        setIsPreviewPlaying(false);
      } else {
        void previewAudioRef.current.play().catch(() => undefined);
        setIsPreviewPlaying(true);
      }
      return;
    }

    setIsPreviewPlaying((p) => !p);
  };

  const handleConfirmSend = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    stopTracks();
    previewAudioRef.current?.pause();
    onSend({
      durationSec: Math.max(1, durationSec),
      waveform: recordedWaveformRef.current,
      voiceUrl: recordedUrl,
    });
  };

  const progressRatio = durationSec > 0 ? Math.min(1, previewProgress / durationSec) : 0;

  return (
    <div
      role="region"
      aria-label="Voice Message recorder"
      className="border-t border-[#E5E7EB] bg-white px-4 pt-3 pb-4 shadow-[0_-6px_20px_rgba(15,23,42,0.06)] space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'h-2.5 w-2.5 rounded-full',
              status === 'recording' ? 'bg-[#DC2626] animate-pulse' : 'bg-[#475569]',
            )}
          />
          <h3 className="text-[15px] font-semibold text-[#111827]">Voice Message</h3>
        </div>
        <span className="text-[14px] font-semibold text-[#111827] tabular-nums">
          {formatDurationSeconds(durationSec)}
        </span>
      </div>

      {micNote && (
        <p className="text-[14px] leading-[20px] text-[#475569]">{micNote}</p>
      )}

      {/* Live Waveform / Preview Scrubber */}
      <div className="flex items-center gap-3 rounded-[14px] bg-[#F5F6F8] px-3 py-2.5">
        {status === 'preview' ? (
          <button
            type="button"
            onClick={togglePreviewPlay}
            aria-label={isPreviewPlaying ? 'Pause voice preview' : 'Play voice preview'}
            style={{ backgroundColor: accentColor }}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white cursor-pointer"
          >
            {isPreviewPlaying ? (
              <Pause className="h-5 w-5" weight="fill" />
            ) : (
              <Play className="h-5 w-5 ml-0.5" weight="fill" />
            )}
          </button>
        ) : (
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#DC2626] shadow-2xs">
            <Microphone className="h-5 w-5" weight="fill" />
          </span>
        )}

        <div className="flex h-9 flex-1 items-center gap-[3px]" aria-hidden="true">
          {bars.map((heightPct, idx) => {
            const barPos = idx / bars.length;
            const active = status === 'recording' || barPos <= progressRatio;
            return (
              <span
                key={idx}
                style={{
                  height: `${heightPct}%`,
                  backgroundColor: active ? accentColor : '#CBD5E1',
                }}
                className="flex-1 rounded-full transition-[height,background-color] duration-75"
              />
            );
          })}
        </div>
      </div>

      {/* Controls: Cancel / Pause-Preview / Send */}
      <div className="flex items-center justify-between gap-3 pt-0.5">
        <button
          type="button"
          onClick={() => {
            if (recordedUrl) URL.revokeObjectURL(recordedUrl);
            stopTracks();
            onCancel();
          }}
          aria-label="Cancel voice recording"
          className="inline-flex h-11 items-center gap-1.5 rounded-[10px] px-3 text-[14px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
        >
          <Trash className="h-5 w-5" />
          Cancel
        </button>

        <button
          type="button"
          onClick={handlePauseOrStop}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#F5F6F8] px-4 text-[14px] font-semibold text-[#111827] hover:bg-[#E5E7EB] cursor-pointer"
        >
          {status === 'recording' ? (
            <>
              <Pause className="h-4 w-4" weight="fill" />
              Pause & Preview
            </>
          ) : (
            <>
              <Record className="h-4 w-4 text-[#DC2626]" weight="fill" />
              Resume
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleConfirmSend}
          aria-label="Send voice message"
          style={{ backgroundColor: accentColor }}
          className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-white shadow-xs hover:opacity-95 cursor-pointer"
        >
          <PaperPlaneRight className="h-4 w-4" weight="fill" />
          Send
        </button>
      </div>
    </div>
  );
}
