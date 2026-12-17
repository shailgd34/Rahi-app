import { cn } from '@/utils/cn';

export function IOSHomeIndicator({
  tone = 'dark',
  transparent = false,
}: {
  tone?: 'light' | 'dark';
  transparent?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none flex h-[var(--device-safe-bottom)] w-full shrink-0 items-end justify-center pb-2 select-none',
        !transparent && 'bg-[var(--rahi-canvas)]',
      )}
    >
      <span
        className={cn(
          'h-[5px] w-[134px] rounded-full',
          tone === 'light' ? 'bg-white/85' : 'bg-[#0F172A]/80',
        )}
      />
    </div>
  );
}
