import { cn } from '@/utils/cn';

/**
 * Provides safe-area boundaries inside simulated iPhone 16 mode or real mobile browsers.
 * Simulated chrome pads are handled once by IOSStatusBar & IOSHomeIndicator so browser
 * env(safe-area-inset-*) never double-stacks inside simulated frames.
 */
export function DeviceSafeArea({
  children,
  className,
  simulated = false,
}: {
  children: React.ReactNode;
  className?: string;
  simulated?: boolean;
}) {
  return (
    <div
      data-simulated-device={simulated ? 'true' : 'false'}
      className={cn(
        'relative flex h-full w-full flex-col',
        !simulated && 'safe-top safe-bottom safe-x',
        className,
      )}
    >
      {children}
    </div>
  );
}
