import { useEffect, useId, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface FieldInfoPopoverProps {
  label: string;
  content: string;
  align?: 'left' | 'right';
  accent?: 'food' | 'stay' | 'ride';
}

const POPOVER_ACCENT = {
  food: {
    activeIcon: 'text-[#1E3A8A] dark:text-blue-300',
    hoverIcon: 'hover:text-[#1E3A8A] dark:hover:text-blue-300',
    focus: 'focus-visible:outline-[#1E3A8A]',
    border: 'border-[#BFDBFE] dark:border-blue-800',
    title: 'text-[#1E3A8A] dark:text-blue-300',
    closeHover: 'hover:bg-[#EFF6FF] hover:text-[#1E3A8A]',
  },
  stay: {
    activeIcon: 'text-[#BE185D] dark:text-rose-300',
    hoverIcon: 'hover:text-[#BE185D] dark:hover:text-rose-300',
    focus: 'focus-visible:outline-[#BE185D]',
    border: 'border-[#FECDD3] dark:border-rose-800',
    title: 'text-[#BE185D] dark:text-rose-300',
    closeHover: 'hover:bg-[#FFF1F2] hover:text-[#BE185D]',
  },
  ride: {
    activeIcon: 'text-[#4C1D95] dark:text-violet-300',
    hoverIcon: 'hover:text-[#4C1D95] dark:hover:text-violet-300',
    focus: 'focus-visible:outline-[#4C1D95]',
    border: 'border-[#DDD6FE] dark:border-violet-800',
    title: 'text-[#4C1D95] dark:text-violet-300',
    closeHover: 'hover:bg-[#F5F3FF] hover:text-[#4C1D95]',
  },
} as const;

/**
 * Compact clickable information button with a short dismissible popover.
 * Maintains a >= 44px touch target without expanding vertical label spacing.
 */
export function FieldInfoPopover({
  label,
  content,
  align = 'left',
  accent = 'food',
}: FieldInfoPopoverProps) {
  const palette = POPOVER_ACCENT[accent];
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <span ref={containerRef} className="relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={cn(
          'inline-flex h-11 w-11 -my-3 -mx-2 items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-2',
          palette.focus,
          open ? palette.activeIcon : cn('text-[#64748B] dark:text-slate-400', palette.hoverIcon),
        )}
      >
        <Info size={16} strokeWidth={1.9} />
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={label}
          className={cn(
            'absolute top-full z-40 mt-2 w-[min(264px,calc(100vw-48px))] rounded-[12px] border bg-white p-3 text-left shadow-sm dark:bg-slate-900',
            palette.border,
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <p className={cn('text-[12.5px] font-bold', palette.title)}>{label}</p>
            <button
              type="button"
              aria-label={`Close ${label} info`}
              onClick={() => setOpen(false)}
              className={cn(
                'inline-flex h-7 w-7 -mt-1 -mr-1 shrink-0 items-center justify-center rounded-full text-[#64748B] cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800',
                palette.closeHover,
              )}
            >
              <X size={14} />
            </button>
          </div>
          <p className="mt-1 text-[12.5px] leading-[17px] text-[#334155] dark:text-slate-300">
            {content}
          </p>
        </div>
      )}
    </span>
  );
}
