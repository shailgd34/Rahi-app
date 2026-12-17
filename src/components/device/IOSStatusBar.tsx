import { DynamicIsland } from './DynamicIsland';
import { cn } from '@/utils/cn';

export interface IOSStatusBarProps {
  tone?: 'light' | 'dark';
  showDynamicIsland?: boolean;
  transparent?: boolean;
}

export function IOSStatusBar({
  tone = 'dark',
  showDynamicIsland = true,
  transparent = false,
}: IOSStatusBarProps) {
  const fgClass = tone === 'light' ? 'text-white' : 'text-[#0F172A]';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none relative z-40 flex h-[var(--device-safe-top)] w-full shrink-0 items-center justify-between px-7 pt-2 select-none',
        !transparent && (tone === 'light' ? 'bg-[var(--rahi-canvas)]' : 'bg-[var(--rahi-canvas)]'),
        fgClass,
      )}
    >
      {/* Time 9:41 */}
      <span className="w-[58px] text-[15px] font-semibold tracking-[-0.02em] tabular-nums">
        9:41
      </span>

      {/* Dynamic Island centered */}
      {showDynamicIsland ? (
        <div className="absolute left-1/2 top-[11px] -translate-x-1/2">
          <DynamicIsland />
        </div>
      ) : (
        <div className="w-[122px]" />
      )}

      {/* Cellular, Wi-Fi, Battery SVG indicators */}
      <div className="flex w-[72px] items-center justify-end gap-[6px]">
        {/* Cellular Signal Bars */}
        <svg width="17" height="12" viewBox="0 0 17 12" fill="none">
          <rect x="0.5" y="7.5" width="2.8" height="4" rx="0.9" fill="currentColor" />
          <rect x="4.8" y="5.5" width="2.8" height="6" rx="0.9" fill="currentColor" />
          <rect x="9.1" y="3" width="2.8" height="8.5" rx="0.9" fill="currentColor" />
          <rect x="13.4" y="0.5" width="2.8" height="11" rx="0.9" fill="currentColor" />
        </svg>

        {/* Wi-Fi Arc */}
        <svg width="15" height="12" viewBox="0 0 16 12" fill="none">
          <path
            d="M8 9.6C8.65 9.6 9.18 10.12 9.18 10.77C9.18 11.42 8.65 11.95 8 11.95C7.35 11.95 6.82 11.42 6.82 10.77C6.82 10.12 7.35 9.6 8 9.6Z"
            fill="currentColor"
          />
          <path
            d="M4.8 7.5C5.68 6.65 6.79 6.18 8 6.18C9.21 6.18 10.32 6.65 11.2 7.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M2.2 4.8C3.78 3.25 5.8 2.4 8 2.4C10.2 2.4 12.22 3.25 13.8 4.8"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>

        {/* Battery */}
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
          <rect
            x="0.75"
            y="1"
            width="21"
            height="10"
            rx="3"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <rect x="2.3" y="2.5" width="17.8" height="7" rx="1.6" fill="currentColor" />
          <path
            d="M23 4.2V7.8C23.8 7.5 24.3 6.8 24.3 6C24.3 5.2 23.8 4.5 23 4.2Z"
            fill="currentColor"
            fillOpacity="0.55"
          />
        </svg>
      </div>
    </div>
  );
}
