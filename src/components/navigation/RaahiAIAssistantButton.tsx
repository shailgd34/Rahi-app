import { memo, useEffect, useRef, useState } from 'react';
import { LottieSvg, type LottieHandle } from 'lottie-react';
import { AnimatePresence, motion } from 'motion/react';
import aiAssistantAnimation from '@/assets/animations/ai-assistant.json';
import { cn } from '@/utils/cn';

interface RaahiAIAssistantButtonProps {
  onClick: () => void;
  isVisible?: boolean;
  disableMotion?: boolean;
}

export const RaahiAIAssistantButton = memo(function RaahiAIAssistantButton({
  onClick,
  isVisible = true,
  disableMotion = false,
}: RaahiAIAssistantButtonProps) {
  const lottieRef = useRef<LottieHandle>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inViewport, setInViewport] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden',
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => setTabVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setInViewport(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldPlay = !disableMotion && isVisible && inViewport && tabVisible;
  const shouldPlayRef = useRef(shouldPlay);
  shouldPlayRef.current = shouldPlay;

  useEffect(() => {
    const handle = lottieRef.current;
    if (!handle) return;
    handle.setSpeed(1);
    handle.setLoop(!disableMotion);
    if (disableMotion) {
      handle.pause();
      handle.seek({ percent: 50 });
      return;
    }
    if (shouldPlay) {
      handle.play();
    } else {
      handle.pause();
    }
  }, [shouldPlay, disableMotion]);

  const showTooltip = hovered || focused;

  return (
    <div
      ref={containerRef}
      className="pointer-events-auto relative shrink-0"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <AnimatePresence>
        {showTooltip && (
          <motion.div
            role="tooltip"
            initial={disableMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={disableMotion ? undefined : { opacity: 0, y: 4 }}
            transition={{ duration: disableMotion ? 0 : 0.18, ease: 'easeOut' }}
            className={cn(
              'pointer-events-none absolute left-0 bottom-full mb-2.5 flex items-center rounded-full border px-3.5 py-2 shadow-[0_6px_18px_rgba(15,23,42,0.12)]',
              'border-[#E2E8F0] bg-white text-[#111827]',
              'dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:shadow-[0_10px_24px_rgba(2,6,23,0.45)]',
            )}
          >
            <span className="whitespace-nowrap text-[13.5px] leading-[18px] font-medium">
              How can I help you?
            </span>
            <span
              aria-hidden="true"
              className="absolute -bottom-[5px] left-[20px] h-2.5 w-2.5 rotate-45 border-r border-b border-[#E2E8F0] bg-white dark:border-[#334155] dark:bg-[#1E293B]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={onClick}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-label="Open Raahi AI Assistant"
        whileTap={disableMotion ? undefined : { scale: 0.94 }}
        className={cn(
          'relative flex h-[52px] w-[52px] items-center justify-center overflow-hidden rounded-full bg-white p-0 cursor-pointer transition-shadow',
          'border border-[#E2E8F0]/80 shadow-[0_6px_18px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] hover:shadow-[0_10px_24px_rgba(15,23,42,0.15)]',
          'dark:border-white/15 dark:shadow-[0_8px_22px_rgba(2,6,23,0.48),0_2px_8px_rgba(2,6,23,0.3)]',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]',
        )}
      >
        <div aria-hidden="true" className="pointer-events-none flex h-[44px] w-[44px] items-center justify-center">
          <LottieSvg
            lottieRef={lottieRef}
            src={aiAssistantAnimation}
            autoplay={!disableMotion}
            speed={1}
            subscriptions={{
              ready: () => {
                const handle = lottieRef.current;
                if (!handle) return;
                handle.setSpeed(1);
                handle.setLoop(!disableMotion);
                if (disableMotion) {
                  handle.pause();
                  handle.seek({ percent: 50 });
                } else if (!shouldPlayRef.current) {
                  handle.pause();
                } else {
                  handle.play();
                }
              },
            }}
            className="h-full w-full"
          />
        </div>
      </motion.button>
    </div>
  );
});
