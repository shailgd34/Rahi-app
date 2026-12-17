import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';

interface HorizontalCarouselProps {
  children: React.ReactNode;
  ariaLabel: string;
  className?: string;
}

/**
 * Smooth draggable horizontal carousel for mouse/trackpad and touch devices.
 * Native OS momentum handles touch swipes cleanly; mouse dragging uses
 * velocity-based inertia with requestAnimationFrame deceleration and disables
 * CSS snapping mid-glide so horizontal dragging feels continuous and fluid.
 */
export function HorizontalCarousel({ children, ariaLabel, className }: HorizontalCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragState = useRef({
    active: false,
    startX: 0,
    scrollLeft: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
    rafId: 0,
    cleanupDrag: null as (() => void) | null,
  });
  const [scrollingFreely, setScrollingFreely] = useState(false);

  const stopInertia = () => {
    if (dragState.current.rafId) {
      window.cancelAnimationFrame(dragState.current.rafId);
      dragState.current.rafId = 0;
    }
  };

  useEffect(() => {
    return () => {
      stopInertia();
      dragState.current.cleanupDrag?.();
    };
  }, []);

  const startInertia = () => {
    const el = scrollerRef.current;
    if (!el) {
      setScrollingFreely(false);
      return;
    }

    let velocity = dragState.current.velocity;
    if (Math.abs(velocity) < 0.08) {
      setScrollingFreely(false);
      return;
    }

    let prevTime = performance.now();
    const step = (now: number) => {
      const dt = Math.min(32, Math.max(8, now - prevTime));
      prevTime = now;

      el.scrollLeft -= velocity * dt;
      velocity *= Math.pow(0.92, dt / 16);

      const maxScroll = el.scrollWidth - el.clientWidth;
      if (Math.abs(velocity) < 0.04 || el.scrollLeft <= 0 || el.scrollLeft >= maxScroll) {
        dragState.current.rafId = 0;
        setScrollingFreely(false);
        return;
      }
      dragState.current.rafId = window.requestAnimationFrame(step);
    };

    dragState.current.rafId = window.requestAnimationFrame(step);
  };

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || e.button !== 0) return;

    stopInertia();
    dragState.current.cleanupDrag?.();
    const now = performance.now();
    dragState.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      lastX: e.clientX,
      lastTime: now,
      velocity: 0,
      moved: false,
      rafId: 0,
      cleanupDrag: null,
    };
    setScrollingFreely(true);

    const onWindowMove = (moveEvent: MouseEvent) => {
      if (!dragState.current.active || !scrollerRef.current) return;
      const moveNow = performance.now();
      const dx = moveEvent.clientX - dragState.current.lastX;
      const dt = Math.max(4, moveNow - dragState.current.lastTime);
      const totalDelta = moveEvent.clientX - dragState.current.startX;

      if (Math.abs(totalDelta) > 5) {
        dragState.current.moved = true;
      }

      const instantVelocity = dx / dt;
      dragState.current.velocity = dragState.current.velocity * 0.4 + instantVelocity * 0.6;
      dragState.current.lastX = moveEvent.clientX;
      dragState.current.lastTime = moveNow;

      scrollerRef.current.scrollLeft = dragState.current.scrollLeft - totalDelta;
    };

    const cleanupListeners = () => {
      window.removeEventListener('mousemove', onWindowMove);
      window.removeEventListener('mouseup', onWindowUp);
      dragState.current.cleanupDrag = null;
    };

    const onWindowUp = () => {
      cleanupListeners();
      if (!dragState.current.active) return;

      dragState.current.active = false;
      // Clear stale velocity if pointer paused before release
      if (performance.now() - dragState.current.lastTime > 70) {
        dragState.current.velocity = 0;
      }
      startInertia();
      window.setTimeout(() => {
        dragState.current.moved = false;
      }, 0);
    };

    dragState.current.cleanupDrag = cleanupListeners;
    window.addEventListener('mousemove', onWindowMove);
    window.addEventListener('mouseup', onWindowUp);
  };

  const onClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragState.current.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <div
      ref={scrollerRef}
      role="region"
      aria-label={ariaLabel}
      onMouseDown={onMouseDown}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={onClickCapture}
      className={cn(
        '-mx-4 -mt-1.5 -mb-2.5 flex justify-start items-stretch gap-3 overflow-x-auto px-4 pt-1.5 pb-3 scroll-pl-4 touch-pan-x overscroll-x-contain no-scrollbar select-none after:block after:w-1 after:shrink-0 after:content-[""]',
        scrollingFreely ? 'cursor-grabbing snap-none' : 'cursor-grab snap-x snap-proximity',
        className,
      )}
    >
      {children}
    </div>
  );
}
