import { useState } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { cn } from '@/utils/cn';

export function ImageGallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const safeImages = images.length > 0 ? images : ['/assets/stays/hotel-deluxe-king.webp'];
  const current = safeImages[index] ?? safeImages[0]!;

  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--rahi-radius-card)] bg-[var(--rahi-surface)] border border-[var(--rahi-border)]">
        <img src={current} alt={`${title} — photo ${index + 1}`} className="h-full w-full object-cover" />
        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => setIndex((i) => (i === 0 ? safeImages.length - 1 : i - 1))}
              className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--rahi-canvas)]/90 text-[var(--rahi-fg)] shadow cursor-pointer"
            >
              <CaretLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setIndex((i) => (i + 1) % safeImages.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--rahi-canvas)]/90 text-[var(--rahi-fg)] shadow cursor-pointer"
            >
              <CaretRight className="h-5 w-5" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-[var(--rahi-radius-pill)] bg-slate-950/75 px-2.5 py-1 text-[14px] font-semibold text-white">
              {index + 1} / {safeImages.length}
            </span>
          </>
        )}
      </div>
      {safeImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {safeImages.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`View photo ${i + 1}`}
              className={cn(
                'h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer',
                i === index ? 'border-[var(--rahi-action-primary)]' : 'border-transparent opacity-75',
              )}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
