import { useRef } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion } from 'motion/react';
import { ArrowLeft, Bookmark, ChevronLeft, ChevronRight, Share2, X } from 'lucide-react';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

interface DetailImageGalleryProps {
  title: string;
  images: string[];
  activeIdx: number;
  onChangeIdx: (next: number) => void;
  galleryOpen: boolean;
  onGalleryOpenChange: (open: boolean) => void;
  isSaved: boolean;
  onBack: () => void;
  onShare: () => void;
  onToggleSave: () => void;
  reducedMotion: boolean;
  isPhoneFrame: boolean;
  portalContainer: HTMLElement | null;
}

export function DetailImageGallery({
  title,
  images,
  activeIdx,
  onChangeIdx,
  galleryOpen,
  onGalleryOpenChange,
  isSaved,
  onBack,
  onShare,
  onToggleSave,
  reducedMotion,
  isPhoneFrame,
  portalContainer,
}: DetailImageGalleryProps) {
  const swipeMoved = useRef(false);
  const safeIdx = ((activeIdx % images.length) + images.length) % images.length;

  return (
    <>
      {/* Edge-to-Edge Hero Gallery (No badges, no floating thumbnails) */}
      <div className="relative aspect-[4/3] max-h-[340px] w-full overflow-hidden bg-[#0F172A]">
        <motion.div
          animate={{ x: `-${safeIdx * 100}%` }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 340, damping: 34 }
          }
          drag={reducedMotion || images.length <= 1 ? false : 'x'}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onDragStart={() => {
            swipeMoved.current = false;
          }}
          onDrag={(_, info) => {
            if (Math.abs(info.offset.x) > 8) swipeMoved.current = true;
          }}
          onDragEnd={(_, info) => {
            if (info.offset.x < -38) {
              onChangeIdx((safeIdx + 1) % images.length);
            } else if (info.offset.x > 38) {
              onChangeIdx((safeIdx - 1 + images.length) % images.length);
            }
          }}
          className="flex h-full w-full cursor-pointer"
        >
          {images.map((imgSrc, idx) => (
            <button
              key={`${imgSrc}-${idx}`}
              type="button"
              aria-label={`Open full-screen photo ${idx + 1} of ${images.length}`}
              onClick={() => {
                if (!swipeMoved.current) onGalleryOpenChange(true);
              }}
              className="h-full w-full shrink-0 focus:outline-none cursor-pointer"
            >
              <img
                src={imgSrc}
                alt={`${title} photo ${idx + 1}`}
                draggable={false}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </motion.div>

        {/* Subtle Bottom Gradient for Pagination Dots */}
        {images.length > 1 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent"
          />
        )}

        {/* Top Bar: Aligned Circular 44px Controls (Back Left, Share & Save Right) */}
        <div
          className={cn(
            'pointer-events-none absolute inset-x-0 top-4 z-20 flex items-center justify-between px-4',
            !isPhoneFrame && 'safe-top',
          )}
        >
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/92 text-[#111827] shadow-[0_2px_10px_rgba(15,23,42,0.16)] backdrop-blur-sm hover:bg-white cursor-pointer"
          >
            <ArrowLeft size={20} strokeWidth={2} />
          </button>

          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={onShare}
              aria-label="Share listing"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/92 text-[#111827] shadow-[0_2px_10px_rgba(15,23,42,0.16)] backdrop-blur-sm hover:bg-white cursor-pointer"
            >
              <Share2 size={20} strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={onToggleSave}
              aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
              aria-pressed={isSaved}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/92 text-[#111827] shadow-[0_2px_10px_rgba(15,23,42,0.16)] backdrop-blur-sm hover:bg-white cursor-pointer"
            >
              <Bookmark
                size={20}
                strokeWidth={1.9}
                className={isSaved ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#111827]'}
              />
            </button>
          </div>
        </div>

        {/* Bottom Centered Carousel Pagination Indicators */}
        {images.length > 1 && (
          <div
            role="tablist"
            aria-label="Gallery images"
            className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#0F172A]/45 px-2.5 py-1.5 backdrop-blur-xs"
          >
            {images.map((_, idx) => {
              const active = idx === safeIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`View photo ${idx + 1} of ${images.length}`}
                  onClick={() => onChangeIdx(idx)}
                  className={cn(
                    'h-2 rounded-full transition-all cursor-pointer',
                    active ? 'w-4 bg-white' : 'w-2 bg-white/65 hover:bg-white',
                  )}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Screen Image Lightbox */}
      <DialogPrimitive.Root open={galleryOpen} modal={!isFigmaExportActive()} onOpenChange={onGalleryOpenChange}>
        <DialogPrimitive.Portal container={portalContainer ?? undefined}>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0F172A]/95" />
          <DialogPrimitive.Content
            onOpenAutoFocus={(e) => {
              if (isFigmaExportActive()) e.preventDefault();
            }}
            aria-label={`${title} full-screen gallery`}
            className="fixed inset-0 z-50 flex flex-col justify-between p-4 focus:outline-none"
          >
            <DialogPrimitive.Title className="sr-only">{title} photos</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Swipe or tap arrows to view all listing images.
            </DialogPrimitive.Description>

            <div className={cn('flex items-center justify-between', isPhoneFrame ? 'pt-10' : 'pt-2')}>
              <span className="text-[14px] font-medium text-white">
                {safeIdx + 1} / {images.length}
              </span>
              <DialogPrimitive.Close asChild>
                <button
                  type="button"
                  aria-label="Close full-screen gallery"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#111827] shadow-sm hover:bg-white cursor-pointer"
                >
                  <X size={20} strokeWidth={2} />
                </button>
              </DialogPrimitive.Close>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-hidden">
              <motion.div
                animate={{ x: `-${safeIdx * 100}%` }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 340, damping: 34 }
                }
                drag={reducedMotion || images.length <= 1 ? false : 'x'}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -38) {
                    onChangeIdx((safeIdx + 1) % images.length);
                  } else if (info.offset.x > 38) {
                    onChangeIdx((safeIdx - 1 + images.length) % images.length);
                  }
                }}
                className="flex h-full w-full items-center"
              >
                {images.map((imgSrc, idx) => (
                  <div
                    key={`fs-${imgSrc}-${idx}`}
                    className="flex h-full w-full shrink-0 items-center justify-center"
                  >
                    <img
                      src={imgSrc}
                      alt={`${title} full view ${idx + 1}`}
                      draggable={false}
                      className="max-h-[75vh] w-full object-contain"
                    />
                  </div>
                ))}
              </motion.div>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() => onChangeIdx((safeIdx - 1 + images.length) % images.length)}
                    className="absolute left-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#111827] shadow-sm hover:bg-white cursor-pointer"
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => onChangeIdx((safeIdx + 1) % images.length)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#111827] shadow-sm hover:bg-white cursor-pointer"
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 ? (
              <div className="flex items-center justify-center gap-2 pb-6">
                {images.map((_, idx) => (
                  <button
                    key={`fs-dot-${idx}`}
                    type="button"
                    aria-label={`Select photo ${idx + 1}`}
                    onClick={() => onChangeIdx(idx)}
                    className={cn(
                      'h-2 rounded-full transition-all cursor-pointer',
                      idx === safeIdx ? 'w-5 bg-white' : 'w-2 bg-white/50',
                    )}
                  />
                ))}
              </div>
            ) : (
              <div className="pb-6" />
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
