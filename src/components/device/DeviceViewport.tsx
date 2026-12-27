import { forwardRef } from 'react';
import { IOSStatusBar } from './IOSStatusBar';
import { IOSHomeIndicator } from './IOSHomeIndicator';
import { DeviceSafeArea } from './DeviceSafeArea';
import { cn } from '@/utils/cn';

interface DeviceViewportProps {
  children: React.ReactNode;
  showStatusBar?: boolean;
  showHomeIndicator?: boolean;
  showDynamicIsland?: boolean;
  statusBarTone?: 'light' | 'dark';
  overlayChrome?: boolean;
  overlayHomeIndicator?: boolean;
  framedRadius?: boolean;
  expanded?: boolean;
  portalRef?: (el: HTMLDivElement | null) => void;
  className?: string;
}

/**
 * Exact 393 x 852px logical display area representing the Apple iPhone 16 screen
 * excluding external hardware frame and bezels.
 */
export const DeviceViewport = forwardRef<HTMLDivElement, DeviceViewportProps>(
  (
    {
      children,
      showStatusBar = true,
      showHomeIndicator = true,
      showDynamicIsland = true,
      statusBarTone = 'dark',
      overlayChrome = false,
      overlayHomeIndicator = false,
      framedRadius = true,
      expanded = false,
      portalRef,
      className,
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        data-simulated-device="true"
        data-expanded={expanded ? 'true' : 'false'}
        style={{
          width: 'var(--device-screen-width)',
          ...(expanded
            ? { minHeight: 'var(--device-screen-height)', height: 'auto' }
            : { height: 'var(--device-screen-height)' }),
          borderRadius: framedRadius ? 'var(--device-screen-radius)' : '0px',
          transform: 'translateZ(0)',
        }}
        className={cn(
          'relative flex flex-col bg-[var(--rahi-canvas)] text-[var(--rahi-fg)]',
          expanded ? 'overflow-x-clip' : 'overflow-hidden',
          className,
        )}
      >
        <DeviceSafeArea simulated>
          {showStatusBar && (
            <div className={cn(overlayChrome && 'absolute inset-x-0 top-0 z-40')}>
              <IOSStatusBar
                tone={statusBarTone}
                showDynamicIsland={showDynamicIsland}
                transparent={overlayChrome}
              />
            </div>
          )}

          <div
            className={cn(
              'relative flex flex-1 flex-col no-scrollbar',
              expanded ? 'overflow-visible' : 'overflow-y-auto overflow-x-hidden',
            )}
          >
            {children}
          </div>

          {showHomeIndicator && (
            <div
              className={cn(
                (overlayChrome || overlayHomeIndicator) &&
                  'absolute inset-x-0 bottom-0 z-40 pointer-events-none',
              )}
            >
              <IOSHomeIndicator
                tone={statusBarTone}
                transparent={overlayChrome || overlayHomeIndicator}
              />
            </div>
          )}
        </DeviceSafeArea>

        {portalRef && (
          <div
            ref={portalRef}
            className="pointer-events-none absolute inset-0 z-50 [&>*]:pointer-events-auto"
          />
        )}
      </div>
    );
  },
);

DeviceViewport.displayName = 'DeviceViewport';
