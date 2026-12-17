import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Mic } from 'lucide-react';
import { usePreferencesStore } from '@/stores/usePreferencesStore';

interface FloatingAIButtonProps {
  accentHex: string;
  onClick: () => void;
  listening?: boolean;
}

export function FloatingAIButton({
  accentHex,
  onClick,
  listening = false,
}: FloatingAIButtonProps) {
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;

    const updateOffset = () => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(inset > 80 ? Math.round(inset) : 0);
    };

    vv.addEventListener('resize', updateOffset);
    vv.addEventListener('scroll', updateOffset);
    return () => {
      vv.removeEventListener('resize', updateOffset);
      vv.removeEventListener('scroll', updateOffset);
    };
  }, []);

  return (
    <div
      style={{ bottom: `calc(env(safe-area-inset-bottom, 0px) + 88px + ${keyboardOffset}px)` }}
      className="pointer-events-none fixed inset-x-0 z-20 px-4 transition-[bottom] duration-150"
    >
      <div className="mx-auto flex max-w-2xl justify-end">
        <motion.button
          type="button"
          onClick={onClick}
          aria-label="Add with AI"
          title="Speak in Hindi or English to fill details"
          whileTap={reducedMotion ? undefined : { scale: 0.94 }}
          style={{ backgroundColor: accentHex }}
          className="pointer-events-auto relative flex h-[54px] w-[54px] items-center justify-center rounded-full text-white shadow-[0_8px_22px_rgba(15,23,42,0.22)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A8A]"
        >
          {listening && !reducedMotion ? (
            <div className="flex items-center gap-[3px]" aria-hidden="true">
              {[0, 1, 2].map((bar) => (
                <motion.span
                  key={bar}
                  animate={{ height: ['8px', '18px', '8px'] }}
                  transition={{
                    duration: 0.75,
                    delay: bar * 0.14,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="w-[3px] rounded-full bg-white"
                />
              ))}
            </div>
          ) : (
            <Mic size={22} />
          )}
        </motion.button>
      </div>
    </div>
  );
}
