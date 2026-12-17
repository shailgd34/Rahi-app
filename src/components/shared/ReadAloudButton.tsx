import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SpeakerHigh, StopCircle } from '@phosphor-icons/react';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { isSpeechSynthesisSupported, speakText, stopSpeaking } from '@/utils/speech';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

interface ReadAloudButtonProps {
  text: string;
  label?: string;
  stopLabel?: string;
  size?: 'sm' | 'md';
  variant?: 'inline' | 'floating';
  alwaysVisible?: boolean;
  accentColor?: string;
  className?: string;
}

export function ReadAloudButton({
  text,
  label = 'Read aloud',
  stopLabel = 'Stop reading',
  size = 'sm',
  variant = 'inline',
  alwaysVisible = false,
  accentColor,
  className,
}: ReadAloudButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const a11y = usePreferencesStore((s) => s.accessibility);
  const addToast = useUIStore((s) => s.addToast);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  if (!alwaysVisible && !a11y.readAloudEnabled) return null;

  const activeColor = accentColor ?? '#1E3A8A';

  const handleToggle = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }

    if (!isSpeechSynthesisSupported()) {
      addToast({
        title: 'Voice unavailable',
        description: 'Voice playback is not supported in this browser.',
        variant: 'default',
      });
      return;
    }

    setSpeaking(true);
    const ok = speakText(text, {
      lang: a11y.preferredVoiceLang,
      rate: a11y.speechRate,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
    if (!ok) {
      setSpeaking(false);
    }
  };

  if (variant === 'floating') {
    return (
      <div className={cn('relative inline-flex items-center justify-center', className)}>
        {speaking && !a11y.reducedMotion && (
          <motion.span
            aria-hidden="true"
            initial={{ scale: 1, opacity: 0.45 }}
            animate={{ scale: [1, 1.42], opacity: [0.45, 0] }}
            transition={{ duration: 1.35, repeat: Infinity, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{ backgroundColor: activeColor }}
          />
        )}

        <motion.button
          type="button"
          onClick={handleToggle}
          aria-pressed={speaking}
          aria-label={speaking ? stopLabel : label}
          whileTap={a11y.reducedMotion ? undefined : { scale: 0.88 }}
          whileHover={a11y.reducedMotion ? undefined : { scale: 1.05 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          style={
            speaking
              ? { backgroundColor: activeColor, borderColor: 'rgba(255, 255, 255, 0.35)' }
              : undefined
          }
          className={cn(
            'relative inline-flex h-12 w-12 items-center justify-center rounded-full border shadow-[0_6px_20px_rgba(15,23,42,0.16)] backdrop-blur-md transition-colors cursor-pointer',
            speaking
              ? 'text-white'
              : 'border-[var(--rahi-border)] bg-white/95 text-[#111827] hover:bg-white',
          )}
        >
          <AnimatePresence mode="wait" initial={false}>
            {speaking ? (
              <motion.span
                key="speaking-waves"
                initial={a11y.reducedMotion ? false : { opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={a11y.reducedMotion ? undefined : { opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.16 }}
                className="flex h-5 items-center justify-center gap-[3px]"
              >
                {a11y.reducedMotion ? (
                  <StopCircle className="h-[22px] w-[22px] text-white" weight="fill" />
                ) : (
                  [0, 1, 2].map((bar) => (
                    <motion.span
                      key={bar}
                      animate={{
                        height: bar === 1 ? ['8px', '18px', '10px'] : ['12px', '6px', '15px'],
                      }}
                      transition={{
                        duration: 0.65,
                        repeat: Infinity,
                        repeatType: 'mirror',
                        ease: 'easeInOut',
                        delay: bar * 0.14,
                      }}
                      className="w-[3px] rounded-full bg-white"
                    />
                  ))
                )}
              </motion.span>
            ) : (
              <motion.span
                key="idle-speaker"
                initial={a11y.reducedMotion ? false : { opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={a11y.reducedMotion ? undefined : { opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.16 }}
                className="inline-flex items-center justify-center"
              >
                <SpeakerHigh
                  className="h-[22px] w-[22px]"
                  style={{ color: activeColor }}
                  weight="fill"
                />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    );
  }

  return (
    <Button
      variant="secondary"
      size={size}
      onClick={handleToggle}
      aria-pressed={speaking}
      className={className}
    >
      {speaking ? (
        <>
          <StopCircle className="h-4 w-4 text-[var(--rahi-error)]" weight="fill" />
          {stopLabel}
        </>
      ) : (
        <>
          <SpeakerHigh className="h-4 w-4" style={accentColor ? { color: accentColor } : undefined} />
          {label}
        </>
      )}
    </Button>
  );
}
