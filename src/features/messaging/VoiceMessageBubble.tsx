import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';
import { formatDurationSeconds } from './chatUtils';
import { cn } from '@/utils/cn';

interface VoiceMessageBubbleProps {
  durationSec?: number;
  waveform?: number[];
  voiceUrl?: string;
  isMine: boolean;
  accentColor: string;
}

const DEFAULT_WAVE = [32, 58, 76, 44, 88, 62, 70, 38, 84, 52, 68, 42, 74, 56, 40, 62, 48, 30];

export function VoiceMessageBubble({
  durationSec = 10,
  waveform,
  voiceUrl,
  isMine,
  accentColor,
}: VoiceMessageBubbleProps) {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bars = waveform && waveform.length > 0 ? waveform : DEFAULT_WAVE;
  const totalSec = Math.max(1, durationSec);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 0.15 >= totalSec) {
          setPlaying(false);
          return 0;
        }
        return prev + 0.15;
      });
    }, 150);
    return () => window.clearInterval(id);
  }, [playing, totalSec]);

  const togglePlay = () => {
    if (voiceUrl) {
      if (!audioRef.current) {
        audioRef.current = new Audio(voiceUrl);
        audioRef.current.onended = () => {
          setPlaying(false);
          setElapsed(0);
        };
      }
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        void audioRef.current.play().catch(() => undefined);
        setPlaying(true);
      }
      return;
    }
    setPlaying((p) => !p);
  };

  const progress = Math.min(1, elapsed / totalSec);

  return (
    <div className="flex min-w-[205px] items-center gap-2.5">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          togglePlay();
        }}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        style={isMine ? undefined : { backgroundColor: accentColor }}
        className={cn(
          'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full cursor-pointer transition-transform active:scale-95',
          isMine ? 'bg-white/20 text-white' : 'text-white',
        )}
      >
        {playing ? (
          <Pause className="h-4.5 w-4.5" weight="fill" />
        ) : (
          <Play className="h-4.5 w-4.5 ml-0.5" weight="fill" />
        )}
      </button>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex h-6 items-center gap-[2px]" aria-hidden="true">
          {bars.map((pct, idx) => {
            const filled = idx / bars.length <= progress;
            return (
              <span
                key={idx}
                style={{
                  height: `${Math.max(20, Math.min(95, pct))}%`,
                  backgroundColor: isMine
                    ? filled
                      ? '#FFFFFF'
                      : 'rgba(255,255,255,0.45)'
                    : filled
                      ? accentColor
                      : '#CBD5E1',
                }}
                className="flex-1 rounded-full transition-colors"
              />
            );
          })}
        </div>
        <p
          className={cn(
            'text-[14px] leading-[20px] font-medium tabular-nums',
            isMine ? 'text-white/90' : 'text-[#475569]',
          )}
        >
          {playing ? formatDurationSeconds(elapsed) : formatDurationSeconds(totalSec)}
        </p>
      </div>
    </div>
  );
}
