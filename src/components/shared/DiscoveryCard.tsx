import { useState, type ReactNode } from 'react';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

export interface DiscoveryCardProps {
  imageSrc: string;
  imageAlt?: string;
  label: string;
  onClick: () => void;
  className?: string;
}

/**
 * Reusable compact image-based discovery card (132px width on mobile, 4:3 image,
 * smooth fade-in and subtle press feedback, clean label below image).
 */
export function DiscoveryCard({
  imageSrc,
  imageAlt,
  label,
  onClick,
  className,
}: DiscoveryCardProps) {
  const [loaded, setLoaded] = useState(isFigmaExportActive());

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'service-card group flex w-[132px] shrink-0 snap-start flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] focus-visible:ring-offset-2 rounded-[14px] cursor-pointer sm:w-[144px]',
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-[var(--rahi-surface)] dark:bg-slate-800">
        <img
          src={imageSrc}
          alt={imageAlt ?? ''}
          draggable={false}
          loading={isFigmaExportActive() ? 'eager' : 'lazy'}
          onLoad={() => setLoaded(true)}
          className={cn(
            'h-full w-full object-cover transition-[transform,opacity] duration-300 ease-out group-hover:scale-[1.04]',
            loaded ? 'opacity-100' : 'opacity-0',
          )}
        />
      </div>
      <span className="mt-2 line-clamp-1 text-[14px] font-semibold leading-[18px] text-[var(--rahi-fg)]">
        {label}
      </span>
    </button>
  );
}

interface DiscoveryCarouselProps {
  title: string;
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Reusable horizontal swipe discovery section with peek of next card.
 */
export function DiscoveryCarousel({
  title,
  ariaLabel,
  children,
  className,
}: DiscoveryCarouselProps) {
  return (
    <section aria-label={ariaLabel ?? title} className={cn('space-y-2.5', className)}>
      <h2 className="text-[18px] leading-[24px] font-bold tracking-[-0.01em] text-[var(--rahi-fg)]">
        {title}
      </h2>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 no-scrollbar scroll-pl-4">
        {children}
      </div>
    </section>
  );
}
