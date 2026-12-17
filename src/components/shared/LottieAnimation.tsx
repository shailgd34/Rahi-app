import { useEffect, useRef } from 'react';
import { LottieSvg, type LottieHandle } from 'lottie-react';
import { usePreferencesStore } from '@/stores/usePreferencesStore';

interface LottieAnimationProps {
  animationData: object;
  loop?: boolean;
  className?: string;
}

export function LottieAnimation({
  animationData,
  loop = false,
  className,
}: LottieAnimationProps) {
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);
  const lottieRef = useRef<LottieHandle>(null);

  const prefersReduced =
    reducedMotion ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (prefersReduced) {
      lottieRef.current?.seek({ percent: 100 });
    }
  }, [prefersReduced]);

  return (
    <div aria-hidden="true" className={className}>
      <LottieSvg
        lottieRef={lottieRef}
        src={animationData}
        loop={prefersReduced ? false : loop}
        autoplay={!prefersReduced}
        subscriptions={{
          ready: () => {
            if (prefersReduced) {
              lottieRef.current?.seek({ percent: 100 });
            }
          },
        }}
        className="h-full w-full"
      />
    </div>
  );
}
