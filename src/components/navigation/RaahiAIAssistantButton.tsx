import { memo, useEffect, useRef, useState } from 'react';
import { LottieSvg, type LottieHandle } from 'lottie-react';
import { motion } from 'motion/react';
import tataNeuAiAssistAnimation from '@/assets/animations/tata-neu-ai-assist.json';

interface RaahiAIAssistantButtonProps {
  onClick: () => void;
  isVisible?: boolean;
  disableMotion?: boolean;
  showWelcomeToast?: boolean;
}

export const RaahiAIAssistantButton = memo(function RaahiAIAssistantButton({
  onClick,
  isVisible = true,
  disableMotion = false,
}: RaahiAIAssistantButtonProps) {
  const lottieRef = useRef<LottieHandle>(null);
  const containerRef = useRef<HTMLDivElement>(null);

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
      handle.seek({ percent: 10 });
      return;
    }
    if (shouldPlay) {
      handle.play();
    } else {
      handle.pause();
    }
  }, [shouldPlay, disableMotion]);

  return (
    <div ref={containerRef} className="pointer-events-auto relative shrink-0">
      <motion.button
        type="button"
        onClick={onClick}
        aria-label="Open Raahi AI Assistant"
        whileTap={disableMotion ? undefined : { scale: 0.92, y: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className="relative flex h-[52px] w-[52px] items-center justify-center overflow-hidden rounded-full border border-[#E2E8F0] bg-white p-0 shadow-[0_6px_18px_rgba(15,23,42,0.10)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:border-white/80 dark:bg-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none flex h-[48px] w-[48px] items-center justify-center"
        >
          <LottieSvg
            lottieRef={lottieRef}
            src={tataNeuAiAssistAnimation}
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
                  handle.seek({ percent: 10 });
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
